const bcrypt = require('bcryptjs');
const User = require('../modules/users/user.model');
const Company = require('../modules/companies/company.model');
const Contact = require('../modules/contacts/contact.model');
const Lead = require('../modules/leads/lead.model');
const Activity = require('../modules/activities/activity.model');
const Campaign = require('../modules/campaigns/campaign.model');
const CampaignAccount = require('../modules/campaigns/campaignAccount.model');
const Task = require('../modules/tasks/task.model');
const Notification = require('../modules/notifications/notification.model');
const { recalculateCompanyIntent } = require('../modules/scoring/scoring.service');
const { ROLES, ACTIVITY_WEIGHTS } = require('../constants/domain');

async function seedIfEmpty() {
  const count = await User.countDocuments();
  if (count > 0) return false;
  await seedDatabase({ reset: false });
  return true;
}

async function seedDatabase({ reset = true } = {}) {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Company.deleteMany({}),
      Contact.deleteMany({}),
      Lead.deleteMany({}),
      Activity.deleteMany({}),
      Campaign.deleteMany({}),
      CampaignAccount.deleteMany({}),
      Task.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  }

  const passwordHash = await bcrypt.hash('MarketPulse@123', 10);

  const [admin, salesManager, salesRep, marketingManager] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'admin@marketpulse.io',
      passwordHash,
      role: ROLES.ADMIN,
      jobTitle: 'Platform Administrator',
      department: 'Operations',
      phone: '+91-98250-11001',
    },
    {
      name: 'Neha Kapoor',
      email: 'manager@marketpulse.io',
      passwordHash,
      role: ROLES.SALES_MANAGER,
      jobTitle: 'VP of Sales',
      department: 'Sales',
      phone: '+91-98250-11002',
    },
    {
      name: 'Rohan Desai',
      email: 'rep@marketpulse.io',
      passwordHash,
      role: ROLES.SALES_REP,
      jobTitle: 'Senior Account Executive',
      department: 'Sales',
      phone: '+91-98250-11003',
    },
    {
      name: 'Meera Iyer',
      email: 'marketing@marketpulse.io',
      passwordHash,
      role: ROLES.MARKETING_MANAGER,
      jobTitle: 'Demand Generation Lead',
      department: 'Marketing',
      phone: '+91-98250-11004',
    },
  ]);

  const companies = await Company.create([
    {
      name: 'ABC Jewellery',
      website: 'https://abcjewellery.example.com',
      domain: 'abcjewellery.example.com',
      industry: 'Jewellery',
      size: 'Medium',
      location: 'Ahmedabad',
      description: 'Multi-showroom gold & diamond retail chain evaluating ERP modernization.',
      owner: salesRep._id,
      status: 'Prospect',
    },
    {
      name: 'Zaveri Heritage Jewels',
      website: 'https://zaveriheritage.example.com',
      domain: 'zaveriheritage.example.com',
      industry: 'Jewellery',
      size: 'Enterprise',
      location: 'Mumbai',
      description: 'National luxury jewellery manufacturer and retail group.',
      owner: salesRep._id,
      status: 'Active',
    },
    {
      name: 'Kaveri Precision Systems',
      website: 'https://kaveriprecision.example.com',
      domain: 'kaveriprecision.example.com',
      industry: 'Manufacturing',
      size: 'Medium',
      location: 'Pune',
      description: 'Precision CNC components supplier looking for inventory automation.',
      owner: salesManager._id,
      status: 'Prospect',
    },
    {
      name: 'NovaMed Diagnostics',
      website: 'https://novamed.example.com',
      domain: 'novamed.example.com',
      industry: 'Healthcare',
      size: 'Small',
      location: 'Bengaluru',
      description: 'Regional diagnostic lab network scaling procurement workflows.',
      owner: salesRep._id,
      status: 'Customer',
    },
    {
      name: 'Crown Diamond Exports',
      website: 'https://crowndiamonds.example.com',
      domain: 'crowndiamonds.example.com',
      industry: 'Jewellery',
      size: 'Enterprise',
      location: 'Surat',
      description: 'Diamond cutting and B2B export house.',
      owner: salesRep._id,
      status: 'Prospect',
    },
    {
      name: 'Apex Freight & Logistics',
      website: 'https://apexfreight.example.com',
      domain: 'apexfreight.example.com',
      industry: 'Logistics',
      size: 'Startup',
      location: 'Delhi',
      description: 'Cold-chain B2B fleet operator.',
      owner: salesManager._id,
      status: 'Prospect',
    },
  ]);

  const [abc, zaveri, kaveri, novamed, crown] = companies;

  const contacts = await Contact.create([
    {
      name: 'Rahul Sharma',
      email: 'rahul.sharma@abcjewellery.example.com',
      phone: '+91-98980-44110',
      jobTitle: 'CEO',
      company: abc._id,
      isPrimary: true,
      createdBy: salesRep._id,
    },
    {
      name: 'Amit Verma',
      email: 'amit.verma@abcjewellery.example.com',
      phone: '+91-98980-44111',
      jobTitle: 'Marketing Manager',
      company: abc._id,
      createdBy: salesRep._id,
    },
    {
      name: 'Priya Patel',
      email: 'priya.patel@abcjewellery.example.com',
      phone: '+91-98980-44112',
      jobTitle: 'IT Manager',
      company: abc._id,
      createdBy: salesRep._id,
    },
    {
      name: 'Siddharth Zaveri',
      email: 'siddharth@zaveriheritage.example.com',
      phone: '+91-98200-55220',
      jobTitle: 'Director of Operations',
      company: zaveri._id,
      isPrimary: true,
      createdBy: salesRep._id,
    },
    {
      name: 'Kavita Kulkarni',
      email: 'kavita@kaveriprecision.example.com',
      phone: '+91-97650-66330',
      jobTitle: 'VP Supply Chain',
      company: kaveri._id,
      isPrimary: true,
      createdBy: salesManager._id,
    },
    {
      name: 'Dr. Vikram Rao',
      email: 'vikram@novamed.example.com',
      phone: '+91-99000-77440',
      jobTitle: 'Managing Director',
      company: novamed._id,
      isPrimary: true,
      createdBy: salesRep._id,
    },
  ]);

  const leads = await Lead.create([
    {
      title: 'ABC Jewellery — Multi-Store ERP Suite',
      company: abc._id,
      contact: contacts[0]._id,
      source: 'Pricing Page & Contact Form',
      owner: salesRep._id,
      status: 'Qualified',
      priority: 'High',
      estimatedValue: 48000,
      notes: 'Requested POS + hallmarking inventory demo for 6 Gujarat branches.',
      noteHistory: [
        {
          text: 'Requested POS + hallmarking inventory demo for 6 Gujarat branches.',
          author: salesRep._id,
        },
      ],
    },
    {
      title: 'Zaveri Heritage — Enterprise Rollout',
      company: zaveri._id,
      contact: contacts[3]._id,
      source: 'Outbound Campaign',
      owner: salesRep._id,
      status: 'Proposal',
      priority: 'Critical',
      estimatedValue: 125000,
      notes: 'Proposal shared with finance committee.',
      noteHistory: [{ text: 'Proposal shared with finance committee.', author: salesRep._id }],
    },
    {
      title: 'Kaveri Precision — Warehouse Module',
      company: kaveri._id,
      contact: contacts[4]._id,
      source: 'Brochure Download',
      owner: salesManager._id,
      status: 'Contacted',
      priority: 'Medium',
      estimatedValue: 32000,
      notes: 'Introductory call scheduled.',
    },
    {
      title: 'NovaMed — Annual Expansion License',
      company: novamed._id,
      contact: contacts[5]._id,
      source: 'Customer Referral',
      owner: salesRep._id,
      status: 'Converted',
      priority: 'Medium',
      estimatedValue: 26000,
      notes: 'Signed 2-year renewal and expansion.',
    },
    {
      title: 'Crown Diamond — Export Compliance ERP',
      company: crown._id,
      source: 'Website Visit',
      owner: salesRep._id,
      status: 'New',
      priority: 'Low',
      estimatedValue: 55000,
      notes: 'Early research phase.',
    },
  ]);

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);

  // Seed activities: ABC Jewellery reaches exact 80/100 (5 + 10 + 20 + 15 + 30 = 80)
  await Activity.create([
    {
      eventId: 'seed-abc-1',
      eventType: 'homepage_visit',
      visitorId: 'vis-abc-01',
      company: abc._id,
      pageUrl: 'https://aurumerp.demo/',
      pageTitle: 'AurumERP Home',
      pointsAwarded: ACTIVITY_WEIGHTS.homepage_visit,
      occurredAt: minsAgo(180),
    },
    {
      eventId: 'seed-abc-2',
      eventType: 'product_visit',
      visitorId: 'vis-abc-01',
      company: abc._id,
      pageUrl: 'https://aurumerp.demo/product',
      pageTitle: 'Jewellery ERP Features',
      pointsAwarded: ACTIVITY_WEIGHTS.product_visit,
      occurredAt: minsAgo(150),
    },
    {
      eventId: 'seed-abc-3',
      eventType: 'pricing_visit',
      visitorId: 'vis-abc-01',
      company: abc._id,
      pageUrl: 'https://aurumerp.demo/pricing',
      pageTitle: 'Enterprise Pricing Plans',
      pointsAwarded: ACTIVITY_WEIGHTS.pricing_visit,
      occurredAt: minsAgo(120),
    },
    {
      eventId: 'seed-abc-4',
      eventType: 'brochure_download',
      visitorId: 'vis-abc-01',
      company: abc._id,
      pageUrl: 'https://aurumerp.demo/product',
      pageTitle: '2026 Jewellery ERP Brochure PDF',
      pointsAwarded: ACTIVITY_WEIGHTS.brochure_download,
      occurredAt: minsAgo(90),
    },
    {
      eventId: 'seed-abc-5',
      eventType: 'contact_form_submission',
      visitorId: 'vis-abc-01',
      company: abc._id,
      pageUrl: 'https://aurumerp.demo/contact',
      pageTitle: 'Book Live Demo',
      metadata: { email: 'rahul.sharma@abcjewellery.example.com' },
      pointsAwarded: ACTIVITY_WEIGHTS.contact_form_submission,
      occurredAt: minsAgo(45),
    },
    // Zaveri Heritage: 5 + 10 + 20 + 10 = 45 (Medium)
    {
      eventId: 'seed-zav-1',
      eventType: 'homepage_visit',
      visitorId: 'vis-zav-01',
      company: zaveri._id,
      pageUrl: 'https://aurumerp.demo/',
      pageTitle: 'AurumERP Home',
      pointsAwarded: ACTIVITY_WEIGHTS.homepage_visit,
      occurredAt: minsAgo(220),
    },
    {
      eventId: 'seed-zav-2',
      eventType: 'product_visit',
      visitorId: 'vis-zav-01',
      company: zaveri._id,
      pageUrl: 'https://aurumerp.demo/product',
      pageTitle: 'Jewellery ERP Features',
      pointsAwarded: ACTIVITY_WEIGHTS.product_visit,
      occurredAt: minsAgo(200),
    },
    {
      eventId: 'seed-zav-3',
      eventType: 'pricing_visit',
      visitorId: 'vis-zav-01',
      company: zaveri._id,
      pageUrl: 'https://aurumerp.demo/pricing',
      pageTitle: 'Enterprise Pricing Plans',
      pointsAwarded: ACTIVITY_WEIGHTS.pricing_visit,
      occurredAt: minsAgo(140),
    },
    {
      eventId: 'seed-zav-4',
      eventType: 'repeated_visit',
      visitorId: 'vis-zav-01',
      company: zaveri._id,
      pageUrl: 'https://aurumerp.demo/pricing',
      pageTitle: 'Returning Session',
      pointsAwarded: ACTIVITY_WEIGHTS.repeated_visit,
      occurredAt: minsAgo(60),
    },
    // Kaveri Precision: 5 + 10 + 15 = 30 (Low)
    {
      eventId: 'seed-kav-1',
      eventType: 'homepage_visit',
      visitorId: 'vis-kav-01',
      company: kaveri._id,
      pageUrl: 'https://aurumerp.demo/',
      pageTitle: 'AurumERP Home',
      pointsAwarded: ACTIVITY_WEIGHTS.homepage_visit,
      occurredAt: minsAgo(300),
    },
    {
      eventId: 'seed-kav-2',
      eventType: 'product_visit',
      visitorId: 'vis-kav-01',
      company: kaveri._id,
      pageUrl: 'https://aurumerp.demo/product',
      pageTitle: 'ERP Modules',
      pointsAwarded: ACTIVITY_WEIGHTS.product_visit,
      occurredAt: minsAgo(280),
    },
    {
      eventId: 'seed-kav-3',
      eventType: 'brochure_download',
      visitorId: 'vis-kav-01',
      company: kaveri._id,
      pageUrl: 'https://aurumerp.demo/product',
      pageTitle: 'Manufacturing ERP Spec Sheet',
      pointsAwarded: ACTIVITY_WEIGHTS.brochure_download,
      occurredAt: minsAgo(240),
    },
  ]);

  // Recalculate scores authoritatively (this also creates High Intent notification for ABC Jewellery)
  for (const company of companies) {
    await recalculateCompanyIntent(company._id);
  }

  const campaign = await Campaign.create({
    name: 'Jewellery ERP Promotion',
    description:
      'Targeted ABM outreach for medium and high-intent jewellery retailers evaluating multi-branch inventory & billing ERP.',
    status: 'Active',
    targetCriteria: {
      industries: ['Jewellery'],
      sizes: ['Medium', 'Enterprise'],
      intentLevels: ['Medium', 'High'],
      minIntentScore: 40,
    },
    owner: marketingManager._id,
    startDate: new Date(now - 7 * 24 * 60 * 60 * 1000),
  });

  await CampaignAccount.create([
    { campaign: campaign._id, company: abc._id, status: 'Engaged', addedBy: marketingManager._id },
    { campaign: campaign._id, company: zaveri._id, status: 'Contacted', addedBy: marketingManager._id },
  ]);

  await Task.create([
    {
      title: 'Conduct live ERP pricing walkthrough for ABC Jewellery',
      description: 'Prepare multi-showroom hallmarking & gold rate ledger demo for Rahul Sharma.',
      assignee: salesRep._id,
      assignedBy: salesManager._id,
      dueDate: new Date(now + 24 * 60 * 60 * 1000),
      status: 'Pending',
      priority: 'High',
      company: abc._id,
      lead: leads[0]._id,
    },
    {
      title: 'Follow up with Zaveri Heritage finance committee',
      description: 'Confirm annual seat count and SLA terms.',
      assignee: salesRep._id,
      assignedBy: salesRep._id,
      dueDate: new Date(now + 48 * 60 * 60 * 1000),
      status: 'In Progress',
      priority: 'High',
      company: zaveri._id,
      lead: leads[1]._id,
    },
    {
      title: 'Send onboarding checklist to NovaMed Diagnostics',
      description: 'Share implementation schedule and kickoff invite.',
      assignee: salesRep._id,
      assignedBy: salesManager._id,
      dueDate: new Date(now - 24 * 60 * 60 * 1000),
      status: 'Completed',
      priority: 'Medium',
      company: novamed._id,
      lead: leads[3]._id,
      completedAt: minsAgo(360),
    },
  ]);

  return { admin, salesManager, salesRep, marketingManager, companies };
}

module.exports = {
  seedIfEmpty,
  seedDatabase,
};
