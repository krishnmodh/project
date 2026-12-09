# MarketPulse — Implementation Plan

**Project:** MarketPulse – AI-Powered B2B Sales & Marketing Intelligence Platform  
**Architecture:** Modular Monolithic Architecture  
**Technology stack:** MERN (MongoDB, Express.js, React.js, Node.js)  
**Plan basis:** `MarketPulse design.md` (High-Level Design)

---

## 1. Implementation Goal

Build the MarketPulse platform in small, testable increments. The first release should deliver the core B2B workflow:

1. Users sign in according to their assigned roles.
2. Teams manage companies, contacts, and leads.
3. The demonstration business website sends visitor activity events.
4. The backend records activity and updates company intent scores.
5. High-intent companies generate notifications for sales representatives.
6. Marketing managers manage campaigns and target companies.
7. Managers review sales and marketing information in the analytics dashboard.

Keep the backend as one deployable application, but separate its business modules. AI/LLM features are optional and should not block the core release.

## 2. Recommended Implementation Order

| Phase | Workstream | Main outcome |
|---|---|---|
| 1 | Project setup and architecture | React frontend and Express backend run locally and connect to MongoDB. |
| 2 | Database and backend foundation | Mongoose models, shared middleware, validation, and error handling are ready. |
| 3 | Authentication and RBAC | Users can sign in and access only authorized functions. |
| 4 | Company, contact, and lead management | Core CRM workflows work end to end. |
| 5 | Website activity tracking | The demo website can send valid activity events to the API. |
| 6 | Intent scoring | Company scores and Low/Medium/High intent levels update correctly. |
| 7 | Tasks and notifications | Sales follow-ups are tracked and high-intent alerts are delivered. |
| 8 | Campaign management and analytics | Marketing campaigns and dashboard metrics are available. |
| 9 | Integration, testing, and hardening | Complete workflows are tested and defects are resolved. |
| 10 | Deployment and documentation | The application is deployed and its setup is documented. |

---

## 3. Phase-by-Phase Plan

### Phase 1 — Project Setup and Architecture

**Tasks**

- Create the GitHub repository and establish a clean project structure.
- Create separate `frontend` and `backend` directories.
- Set up the React application and its development scripts.
- Set up the Node.js and Express.js backend.
- Configure environment variables for the backend and frontend.
- Connect the backend to a development MongoDB database.
- Configure CORS so the frontend can call the backend.
- Add a basic health-check endpoint, such as `GET /api/health`.
- Add a README with prerequisites and local run commands.

**Suggested initial structure**

```text
MarketPulse/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── routes/
│       ├── services/
│       ├── context/
│       └── utils/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── companies/
│   │   │   ├── contacts/
│   │   │   ├── leads/
│   │   │   ├── activities/
│   │   │   ├── scoring/
│   │   │   ├── campaigns/
│   │   │   ├── tasks/
│   │   │   ├── notifications/
│   │   │   └── analytics/
│   │   ├── app.js
│   │   └── server.js
│   └── .env.example
├── docs/
│   └── MarketPulse design.md
└── README.md
```

A module can contain its route, controller, service, and Mongoose model. Keep shared middleware and configuration outside individual feature modules.

**Deliverable / exit criteria**

- Frontend starts successfully.
- Backend starts successfully.
- Backend connects to MongoDB.
- Frontend can call the health-check endpoint.
- No secrets are committed to GitHub.

### Phase 2 — Database and Backend Foundation

**Tasks**

- Configure Mongoose and centralize the database connection.
- Create the initial models: `User`, `Company`, `Contact`, `Lead`, `Activity`, `Campaign`, `CampaignAccount`, `Task`, and `Notification`.
- Define required fields, references, timestamps, and basic indexes.
- Add request validation for create and update operations.
- Add centralized error-handling middleware.
- Use a consistent API response and HTTP status-code convention.
- Add pagination, filtering, and sorting helpers for list endpoints where needed.

**Initial collection responsibilities**

| Collection | Initial fields / purpose |
|---|---|
| Users | Name, email, password hash, role, profile, active status. |
| Companies | Name, website, industry, size, location, account owner, intent score, status. |
| Contacts | Name, email, phone, job title, company reference. |
| Leads | Company reference, contact reference, source, owner, status, priority, notes. |
| Activities | Event type, timestamp, visitor identifier, company reference when known. |
| Campaigns | Name, description, status, target criteria, owner. |
| CampaignAccounts | Campaign reference and target company reference. |
| Tasks | Title, description, assignee, due date, status, related company or lead. |
| Notifications | Recipient, type, message, related record, read status, timestamp. |

Treat these as an initial model outline. Confirm exact required fields and validation rules during implementation.

**Deliverable / exit criteria**

- Mongoose connects reliably.
- Models can create and retrieve test records.
- Invalid input is rejected with useful error responses.
- Database credentials are stored in environment variables.

### Phase 3 — Authentication and Role-Based Access Control

**Tasks**

- Implement user registration and login.
- Hash passwords with bcrypt; never store plain-text passwords.
- Issue and verify JWTs.
- Implement authentication middleware for protected API routes.
- Implement role authorization for Admin, Sales Manager, Sales Representative, and Marketing Manager.
- Build Login, Register, Profile, and User Management pages as required by role.
- Add protected frontend routes and role-aware navigation.
- Enforce authorization on the backend even when frontend pages or buttons are hidden.

**Suggested initial API endpoints**

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user, subject to the chosen registration policy. |
| POST | `/api/auth/login` | Authenticate a user. |
| GET | `/api/users` | List users for authorized roles. |
| GET | `/api/users/:id` | Retrieve an authorized user profile. |
| PATCH | `/api/users/:id` | Update permitted user fields. |

**Deliverable / exit criteria**

- Valid login works and invalid login fails safely.
- Passwords are hashed.
- Protected endpoints reject unauthenticated requests.
- Role-restricted endpoints reject unauthorized roles.
- Frontend navigation reflects the signed-in user's role.

### Phase 4 — Company, Contact, and Lead Management (CRM)

Implement the CRM before building scoring and campaigns, because those features depend on company and lead data.

**Company tasks**

- Build create, list, details, update, and delete/archive operations.
- Add search by company name.
- Add filters for industry, location, size, and status.
- Add sorting and pagination.
- Display company details, associated contacts, leads, activities, and intent score.

**Contact tasks**

- Create, view, update, and delete contacts.
- Associate each contact with a company.
- Display contacts from the company details page.

**Lead tasks**

- Create leads and associate them with a company and, where applicable, a contact.
- Assign leads to sales representatives.
- Support statuses: New, Contacted, Qualified, Proposal, Negotiation, Converted, and Lost.
- Record notes and follow-up information.

**Suggested initial API endpoints**

| Method | Endpoint | Purpose |
|---|---|---|
| GET / POST | `/api/companies` | List companies / create a company. |
| GET / PATCH / DELETE | `/api/companies/:id` | Retrieve / update / delete or archive a company. |
| GET / POST | `/api/contacts` | List contacts / create a contact. |
| GET / PATCH / DELETE | `/api/contacts/:id` | Retrieve / update / delete a contact. |
| GET / POST | `/api/leads` | List leads / create a lead. |
| GET / PATCH / DELETE | `/api/leads/:id` | Retrieve / update / delete a lead. |

**Frontend pages**

- Companies list and company details.
- Contacts list and contact form.
- Leads list and lead details/form.

**Deliverable / exit criteria**

- Users can complete company, contact, and lead CRUD workflows.
- Contacts and leads are associated with the correct company.
- Lead assignment and status updates work.
- Search, filtering, sorting, and pagination return correct results.
- Role restrictions are tested for all CRM operations.

### Phase 5 — Demonstration Website and Activity Tracking

**Tasks**

- Create or configure the demonstration business website.
- Add tracking calls for the activities specified in the HLD: homepage visit, product page visit, pricing page visit, brochure download, contact form submission, and repeated visits.
- Send activity events to `POST /api/activities`.
- Validate event type and required event data on the backend.
- Store the event timestamp and visitor identifier.
- Associate an event with a company/account when that association is available.
- Add event IDs or another idempotency approach so retries do not duplicate the same event.
- Provide a way to inspect a company's activity timeline.

**Important design decision to resolve**

The HLD does not define how an anonymous website visitor is matched to a company. Decide and document the matching approach before treating company-level scoring as production-ready. For an initial prototype, allow an explicit company/account identifier in controlled test events; do not assume that an anonymous visitor can always be identified as a company.

**Deliverable / exit criteria**

- Each specified activity can be sent to the tracking API.
- Valid events are persisted and invalid events are rejected.
- Duplicate event submissions do not increase scores more than once.
- Activities can be viewed for the relevant company when a valid association exists.

### Phase 6 — Buying Intent Scoring

Implement the scoring engine as a backend service. Do not calculate authoritative intent scores only in the frontend.

**Initial rules from the HLD**

| Activity | Example score |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated visits | +10 |

**Intent categories**

| Score | Level |
|---:|---|
| 0–39 | Low |
| 40–69 | Medium |
| 70–100 | High |

**Tasks**

- Map each supported activity type to its score value.
- Calculate a company's score from valid, non-duplicate activity events.
- Cap the score at 100 as specified by the HLD.
- Derive Low, Medium, or High intent from the score range.
- Persist the updated score and intent category on the company record, or use a clearly defined equivalent model.
- Recalculate or update the score whenever a new valid activity is recorded.
- Test each boundary value: 0, 39, 40, 69, 70, and 100.

**Deliverable / exit criteria**

- Each activity contributes the configured number of points.
- Scores never exceed 100.
- Intent categories are correct at every threshold.
- Duplicate events are not counted twice.
- The same test activity set produces a predictable score.

**Decision to document:** The HLD does not specify score decay, a time window, or whether repeated visits are counted per session, per day, or per visitor. Keep the initial rule simple and document the selected interpretation before implementation.

### Phase 7 — Tasks and Real-Time Notifications

**Task management tasks**

- Create tasks and assign them to users.
- Set due dates and status.
- Associate tasks with a company or lead where relevant.
- Display assigned, pending, and completed tasks.
- Allow authorized users to update task status.

**Notification tasks**

- Create a notification when a company reaches High intent, according to the configured scoring rule.
- Notify the assigned sales representative or the configured recipient.
- Create notifications for relevant task updates where required.
- Store notifications in MongoDB so they remain available after a user reconnects.
- Use Socket.IO to push new notifications to connected users.
- Display notifications in the React application and support read/unread state.

**Suggested initial API endpoints**

| Method | Endpoint | Purpose |
|---|---|---|
| GET / POST | `/api/tasks` | List tasks / create a task. |
| PATCH | `/api/tasks/:id` | Update task details or status. |
| GET | `/api/notifications` | Retrieve the signed-in user's notifications. |
| PATCH | `/api/notifications/:id` | Mark a notification as read. |

**Deliverable / exit criteria**

- Tasks can be assigned and updated.
- A high-intent event creates a persisted notification.
- A connected authorized user receives the real-time alert.
- A user can still retrieve the notification after reconnecting.
- Users cannot read another user's private notifications unless their role permits it.

### Phase 8 — Campaign Management and Analytics

**Campaign tasks**

- Create and update campaigns.
- Store campaign status and owner.
- Select target companies using industry, company size, and intent level/score.
- Store campaign-to-company relationships in `CampaignAccounts`.
- Display campaign details and associated companies.

**Analytics tasks**

- Build a dashboard for total companies and contacts.
- Display leads by status.
- Display high-intent companies.
- Display recent website activities.
- Display campaign performance using the metrics that are actually captured.
- Display pending and completed tasks.
- Provide sales and marketing summary metrics.

**Suggested initial API endpoints**

| Method | Endpoint | Purpose |
|---|---|---|
| GET / POST | `/api/campaigns` | List campaigns / create a campaign. |
| GET / PATCH / DELETE | `/api/campaigns/:id` | Retrieve / update / delete a campaign. |
| GET | `/api/analytics/dashboard` | Retrieve dashboard aggregates. |

**Important design decision to resolve**

The HLD mentions campaign performance but does not define exact performance measures or how campaign engagement is captured. Before building performance charts, choose the metrics and implement the event/data collection needed to calculate them. Do not display invented campaign results.

**Deliverable / exit criteria**

- Campaigns can be created and updated.
- Target-company selection applies the configured filters.
- Campaign-account associations are persisted.
- Dashboard totals reconcile with the underlying records.
- Analytics endpoints enforce role-based access.

### Phase 9 — Frontend Integration, Testing, and Hardening

**Frontend integration tasks**

- Connect every page to the corresponding backend endpoint.
- Use reusable components for forms, tables, filters, status indicators, and dialogs.
- Add loading, empty, success, and error states.
- Validate forms in the UI while retaining backend validation.
- Implement responsive layouts.
- Use protected routes and role-aware navigation.

**Testing checklist**

- Registration with valid and invalid information.
- Login with correct and incorrect credentials.
- Unauthorized API access.
- Role-based access for every major module.
- Company creation, modification, deletion/archive, searching, and filtering.
- Contact and lead management and relationships.
- Lead assignment and status transitions.
- Activity recording and invalid event handling.
- Duplicate activity event handling.
- Intent score weights, cap, and category boundaries.
- High-intent notification creation and delivery.
- Task creation, assignment, and completion.
- Campaign creation and audience filtering.
- Dashboard totals and analytics.
- Frontend validation, API failures, and loading states.

Use Postman for API testing. Add automated tests for business rules, especially authorization, intent scoring, and duplicate event handling.

**Deliverable / exit criteria**

- Critical user journeys pass from frontend through database and back.
- No known high-severity authorization defect remains.
- Intent scoring and notification tests pass.
- API errors are handled consistently.
- The application works at common desktop and mobile viewport sizes.

### Phase 10 — Deployment and Documentation

**Proposed deployment mapping from the HLD**

| Component | Proposed host |
|---|---|
| React frontend | Vercel |
| Express backend | Render |
| MongoDB database | MongoDB Atlas |
| Source control | GitHub |

**Tasks**

- Create production environment variables for frontend and backend.
- Configure the production MongoDB connection and database access controls.
- Configure allowed frontend origins in backend CORS settings.
- Deploy the backend and verify the health endpoint.
- Deploy the frontend and configure its API base URL.
- Verify login, CRM, activity tracking, scoring, notifications, campaigns, and analytics in the deployed environment.
- Confirm secrets and credentials are not present in Git history or client-side bundles.
- Document local setup, environment variables, test commands, API overview, and deployment steps.

**Deliverable / exit criteria**

- The frontend and backend are reachable in their production environments.
- The backend connects to the production database.
- The main end-to-end workflow works after deployment.
- Setup and usage instructions are available in the repository README.

---

## 4. Suggested Development Sequence by Dependencies

Use this dependency order to avoid building features before their required data and services exist:

```mermaid
flowchart TD
    A[Project setup] --> B[MongoDB connection and models]
    B --> C[Authentication and RBAC]
    C --> D[Companies, Contacts and Leads]
    D --> E[Website Activity Tracking]
    E --> F[Intent Scoring]
    F --> G[Tasks and Notifications]
    D --> H[Campaign Management]
    F --> H
    D --> I[Analytics Dashboard]
    E --> I
    F --> I
    G --> I
    H --> I
    I --> J[Integration Testing]
    J --> K[Deployment]
```

Campaign management can be developed after the company module exists. Analytics should be completed after the underlying modules provide reliable data.

## 5. MVP Scope vs Later Enhancements

### Must-have for the first working release

- Authentication and backend RBAC.
- Company, contact, and lead management.
- Demonstration website activity tracking.
- Intent scoring with the initial configured weights and thresholds.
- Task management and high-intent notifications.
- Basic campaign management and target-company association.
- Core analytics dashboard.
- Testing and deployment.

### Add after the core release

- AI-powered company/account summaries.
- AI sales recommendations.
- Natural-language search.
- AI campaign content generation.
- Advanced intent scoring using activity recency, frequency, company size, and interaction history.

The HLD explicitly treats AI/LLM capabilities as optional extensions. The application should work when no AI service is configured.

## 6. Suggested Team Workstream Split

For a team project, parallelize only work that has clear module boundaries and agreed API/model contracts.

| Workstream | Responsibilities | Depends on |
|---|---|---|
| Frontend | React layouts, routing, forms, tables, dashboard, role-aware navigation. | Page list, API contracts, roles. |
| Backend foundation | Express setup, middleware, database connection, shared validation and errors. | Architecture and model agreement. |
| CRM | Company, contact, and lead models, APIs, and business rules. | Backend foundation and RBAC. |
| Tracking and scoring | Activity endpoint, event validation, deduplication, score calculation. | Company model and backend foundation. |
| Campaigns and analytics | Campaigns, campaign-account associations, dashboard aggregates. | Company, lead, activity, and scoring data. |
| Integration and QA | End-to-end tests, Postman collection, defect tracking, deployment checks. | Working feature branches and agreed contracts. |

Assign one person to review API contracts, database changes, and integration across branches so modules remain compatible.

## 7. Definition of Done for Each Feature

A feature is complete only when:

- Its data model and validation rules are defined.
- Its backend service and API endpoint work.
- Authentication and role permissions are enforced on the backend.
- Its frontend workflow is connected to the API.
- Loading, empty, success, and error states are handled.
- Relevant tests pass.
- The feature is documented and merged into the main branch.

## 8. Decisions to Finalize Before or During Implementation

The HLD intentionally stays at a high level. The following details need agreement before the related feature is considered complete:

1. **Company identification:** How will website visitors be associated with a company/account?
2. **Visitor identity and consent:** What visitor identifier will be stored, and what privacy/consent rules apply to the demo website?
3. **Intent score semantics:** How are repeated visits counted? Is there a time window or score decay? Are scores recalculated from all events or incrementally?
4. **Lead and contact rules:** Can a lead exist without a contact? Which fields are mandatory? What status transitions are allowed?
5. **Role permission matrix:** Which exact operations can each of the four roles perform?
6. **Campaign measurements:** Which events and metrics define campaign performance?
7. **Notification rules:** Which roles receive high-intent alerts, and should repeated threshold crossings create a new alert?
8. **AI provider and data handling:** Which provider, if any, will be used, and what data may be sent to it?

Record each decision in the repository so the team implements one consistent interpretation.

## 9. Final Release Checklist

- [ ] Frontend and backend run locally using documented commands.
- [ ] MongoDB connection and all required models are working.
- [ ] JWT authentication and backend RBAC are tested.
- [ ] Company, contact, and lead workflows are complete.
- [ ] Demonstration website activity events are recorded.
- [ ] Duplicate activity events are handled safely.
- [ ] Intent score weights, cap, and thresholds are tested.
- [ ] High-intent notifications are persisted and delivered in real time.
- [ ] Tasks can be created, assigned, and completed.
- [ ] Campaigns and target-company associations work.
- [ ] Dashboard figures are based on stored application data.
- [ ] Critical API and end-to-end tests pass.
- [ ] No credentials or secrets are committed.
- [ ] Frontend, backend, and database deployment are verified.
- [ ] README and project documentation are updated.

---

**MarketPulse — Build. Analyze. Prioritize. Convert.**