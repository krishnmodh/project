const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

const app = require('../src/app');
const { seedDatabase } = require('../src/seeds/seedData');
const { classifyIntentLevel, calculateIntentScoreFromActivities } = require('../src/modules/scoring/scoring.service');

let mongod;

async function loginAs(email, password = 'MarketPulse@123') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200);
  return res.body.data.token;
}

describe('MarketPulse Backend API & Business Rules', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('marketpulse_test'));
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await seedDatabase({ reset: true });
  });

  it('enforces intent score unit rules: weights, 100 cap, and exact category thresholds', () => {
    assert.equal(classifyIntentLevel(0), 'Low');
    assert.equal(classifyIntentLevel(39), 'Low');
    assert.equal(classifyIntentLevel(40), 'Medium');
    assert.equal(classifyIntentLevel(69), 'Medium');
    assert.equal(classifyIntentLevel(70), 'High');
    assert.equal(classifyIntentLevel(100), 'High');

    const capped = calculateIntentScoreFromActivities([
      { eventType: 'contact_form_submission' }, // 30
      { eventType: 'contact_form_submission' }, // 60
      { eventType: 'pricing_visit' }, // 80
      { eventType: 'pricing_visit' }, // 100
      { eventType: 'brochure_download' }, // 115 -> capped at 100
    ]);
    assert.equal(capped, 100);
  });

  it('handles registration, login, invalid credentials, and unauthenticated protection', async () => {
    const unauth = await request(app).get('/api/companies');
    assert.equal(unauth.status, 401);

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@marketpulse.io', password: 'WrongPassword' });
    assert.equal(badLogin.status, 401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'New Sales Rep',
      email: 'newrep@marketpulse.io',
      password: 'Password123!',
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.data.user.role, 'Sales Representative');
    assert.ok(reg.body.data.token);
  });

  it('enforces RBAC permissions on users and campaigns', async () => {
    const repToken = await loginAs('rep@marketpulse.io');
    const marketingToken = await loginAs('marketing@marketpulse.io');
    const adminToken = await loginAs('admin@marketpulse.io');

    // Sales Rep cannot list all users or create campaigns
    const repUsersRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${repToken}`);
    assert.equal(repUsersRes.status, 403);

    const repCampaignRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${repToken}`)
      .send({ name: 'Unauthorized Campaign' });
    assert.equal(repCampaignRes.status, 403);

    // Marketing Manager can create a campaign with autoPopulate
    const mktCampaignRes = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${marketingToken}`)
      .send({
        name: 'Q4 Jewellery Blitz',
        status: 'Active',
        autoPopulate: true,
        targetCriteria: {
          industries: ['Jewellery'],
          intentLevels: ['Medium', 'High'],
        },
      });
    assert.equal(mktCampaignRes.status, 201);
    assert.ok(mktCampaignRes.body.data.metrics.targetedAccountsCount >= 2);

    // Admin can list users
    const adminUsersRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminUsersRes.status, 200);
    assert.equal(adminUsersRes.body.data.items.length, 4);
  });

  it('supports Company, Contact, and Lead CRUD with search/filters', async () => {
    const repToken = await loginAs('rep@marketpulse.io');

    const createCompany = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${repToken}`)
      .send({
        name: 'Surya Gems Ltd',
        website: 'https://suryagems.example.com',
        industry: 'Jewellery',
        size: 'Small',
        location: 'Jaipur',
      });
    assert.equal(createCompany.status, 201);
    const companyId = createCompany.body.data.company._id;

    const createContact = await request(app)
      .post('/api/contacts')
      .set('Authorization', `Bearer ${repToken}`)
      .send({
        name: 'Ananya Jain',
        email: 'ananya@suryagems.example.com',
        jobTitle: 'Head of IT',
        company: companyId,
      });
    assert.equal(createContact.status, 201);
    const contactId = createContact.body.data.contact._id;

    const createLead = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${repToken}`)
      .send({
        title: 'Surya Gems ERP Evaluation',
        company: companyId,
        contact: contactId,
        estimatedValue: 40000,
      });
    assert.equal(createLead.status, 201);
    const leadId = createLead.body.data.lead._id;

    const updateLead = await request(app)
      .patch(`/api/leads/${leadId}`)
      .set('Authorization', `Bearer ${repToken}`)
      .send({ status: 'Proposal' });
    assert.equal(updateLead.status, 200);
    assert.equal(updateLead.body.data.lead.status, 'Proposal');

    const filterRes = await request(app)
      .get('/api/companies?industry=Jewellery&search=Surya')
      .set('Authorization', `Bearer ${repToken}`);
    assert.equal(filterRes.status, 200);
    assert.equal(filterRes.body.data.items.length, 1);
  });

  it('tracks website activities idempotently, calculates intent score, and alerts on High Intent', async () => {
    const repToken = await loginAs('rep@marketpulse.io');

    // Create a fresh company starting at 0 intent
    const compRes = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${repToken}`)
      .send({
        name: 'Emerald Craft Co',
        industry: 'Jewellery',
        size: 'Medium',
        location: 'Kochi',
      });
    const companyId = compRes.body.data.company._id;

    // 1. Pricing visit (+20 -> 20 Low)
    const ev1 = await request(app).post('/api/activities').send({
      eventId: 'evt-unique-001',
      eventType: 'pricing_visit',
      visitorId: 'vis-emerald-1',
      companyId,
    });
    assert.equal(ev1.status, 201);
    assert.equal(ev1.body.data.scoring.newScore, 20);
    assert.equal(ev1.body.data.scoring.newLevel, 'Low');

    // 2. Duplicate submission of evt-unique-001 must NOT double count
    const ev1Dup = await request(app).post('/api/activities').send({
      eventId: 'evt-unique-001',
      eventType: 'pricing_visit',
      visitorId: 'vis-emerald-1',
      companyId,
    });
    assert.equal(ev1Dup.status, 200);
    assert.equal(ev1Dup.body.data.duplicate, true);

    // 3. Brochure (+15 -> 35 Low) + Product (+10 -> 45 Medium)
    await request(app).post('/api/activities').send({
      eventId: 'evt-unique-002',
      eventType: 'brochure_download',
      visitorId: 'vis-emerald-1',
      companyId,
    });
    const ev3 = await request(app).post('/api/activities').send({
      eventId: 'evt-unique-003',
      eventType: 'product_visit',
      visitorId: 'vis-emerald-1',
      companyId,
    });
    assert.equal(ev3.body.data.scoring.newScore, 45);
    assert.equal(ev3.body.data.scoring.newLevel, 'Medium');
    assert.equal(ev3.body.data.scoring.crossedHighIntent, false);

    // 4. Contact form (+30 -> 75 High!) -> Triggers High Intent Notification
    const ev4 = await request(app).post('/api/activities').send({
      eventId: 'evt-unique-004',
      eventType: 'contact_form_submission',
      visitorId: 'vis-emerald-1',
      companyId,
    });
    assert.equal(ev4.body.data.scoring.newScore, 75);
    assert.equal(ev4.body.data.scoring.newLevel, 'High');
    assert.equal(ev4.body.data.scoring.crossedHighIntent, true);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${repToken}`);
    assert.equal(notifRes.status, 200);
    const emeraldAlert = notifRes.body.data.items.find((n) =>
      n.title.includes('Emerald Craft Co')
    );
    assert.ok(emeraldAlert);
    assert.equal(emeraldAlert.type, 'HIGH_INTENT');

    // Mark notification as read
    const readRes = await request(app)
      .patch(`/api/notifications/${emeraldAlert._id}`)
      .set('Authorization', `Bearer ${repToken}`)
      .send({ isRead: true });
    assert.equal(readRes.status, 200);
    assert.equal(readRes.body.data.notification.isRead, true);
  });

  it('manages tasks and reconciles analytics dashboard metrics', async () => {
    const managerToken = await loginAs('manager@marketpulse.io');

    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        title: 'Verify Q4 pipeline forecast',
        priority: 'High',
      });
    assert.equal(taskRes.status, 201);
    const taskId = taskRes.body.data.task._id;

    const completeRes = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: 'Completed' });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.task.status, 'Completed');

    const dashRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.data.totals.companies, 6);
    assert.equal(dashRes.body.data.totals.contacts, 6);
    assert.equal(dashRes.body.data.totals.leads, 5);
    assert.equal(dashRes.body.data.totals.completedTasks, 2);
  });
});
