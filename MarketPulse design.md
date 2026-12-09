# MarketPulse — High-Level Design (HLD)

**Project:** MarketPulse – AI-Powered B2B Sales & Marketing Intelligence
Platform  
**Project category:** Full-Stack Web Development  
**Project type:** B2B SaaS Application  
**Architecture style:** Modular Monolithic Architecture  
**Technology stack:** MERN (MongoDB, Express.js, React.js, Node.js)  
**Document type:** High-Level Design (HLD)

------------------------------------------------------------------------

## Document Purpose

This document describes the high-level architecture of MarketPulse. It
explains the system layers, major components, component interactions,
user roles, data movement, database organization, deployment view,
security approach, and key workflows.

This is an HLD document. It focuses on **what the major parts of the
system are and how they interact**, rather than detailed classes,
methods, or implementation-level code.

------------------------------------------------------------------------

# 1. Project Overview

MarketPulse is a B2B sales and marketing intelligence platform designed
to help businesses identify potential customer companies, understand
 their interests, track engagement, calculate buying intent scores, and
prioritize sales opportunities.

The platform provides a centralized workspace for sales and marketing
teams to:

- Maintain information about potential customer companies.
- Manage contacts and sales leads.
- Track customer activities and interactions.
- Identify companies showing interest in products or services.
- Calculate buying intent scores.
- Prioritize high-potential companies.
- Manage marketing campaigns.
- Monitor sales and marketing performance through analytics.
- Manage follow-up tasks and notifications.

The project is inspired by the core concepts of account-based marketing
(ABM) and go-to-market (GTM) platforms. It is an educational
implementation and is not intended to replicate a complete commercial
platform.

## 1.1 Problem Statement

Businesses may approach many potential customers without knowing which
companies are genuinely interested in their products. This can result in
wasted sales effort, inefficient marketing campaigns, and missed
opportunities.

MarketPulse addresses this problem by centralizing company, contact,
lead, activity, campaign, and performance information in one platform.

## 1.2 Project Objectives

1. Develop a centralized company and account management system.
2. Implement secure authentication and role-based authorization.
3. Build contact and lead management.
4. Record activities from a demonstration business website.
5. Calculate buying intent scores from recorded activities.
6. Support marketing campaign management and audience selection.
7. Provide analytics dashboards.
8. Implement task management and notifications.
9. Provide a responsive user interface.
10. Allow optional AI-powered capabilities as a future extension.

------------------------------------------------------------------------

# 2. System Architecture

MarketPulse uses a **Modular Monolithic Architecture**. The backend is
organized into logical business modules, while the initial application
can be deployed as one backend service.

The architecture contains five logical layers:

1. **Presentation Layer** — React user interface.
2. **Application/API Layer** — Node.js and Express.js REST API.
3. **Security Layer** — JWT authentication, role-based authorization,
   and request validation.
4. **Business Logic Layer** — independent logical services for CRM,
   tracking, scoring, campaigns, analytics, tasks, and notifications.
5. **Data Layer** — MongoDB persistence.

External and supporting components include the demonstration business
website, Socket.IO, and optional AI/LLM integration.

## 2.1 High-Level Architecture Diagram

```mermaid
flowchart TB
    U["Users<br/>Admin · Sales Manager<br/>Sales Representative · Marketing Manager"]

    subgraph PL["Presentation Layer"]
        FE["React.js Web Application<br/>Dashboard · Companies · Contacts<br/>Leads · Campaigns · Tasks · Notifications"]
    end

    subgraph AL["Application and Security Layer"]
        API["Node.js + Express.js<br/>REST API"]
        SEC["Security Middleware<br/>JWT · RBAC · Request Validation"]
    end

    subgraph BL["Business Logic Layer"]
        AUTH["Authentication and User Service"]
        CRM["CRM Service<br/>Companies · Contacts · Leads"]
        TRACK["Activity Tracking Service"]
        SCORE["Intent Scoring Service"]
        CAMP["Campaign Service"]
        OPS["Task and Notification Service"]
        ANALYTICS["Analytics Service"]
    end

    subgraph DL["Data Layer"]
        DB[("MongoDB Database<br/>Users · Companies · Contacts · Leads<br/>Activities · Campaigns · CampaignAccounts<br/>Tasks · Notifications")]
    end

    DEMO["Demonstration Business Website"]
    SOCKET["Socket.IO Notification Channel"]
    AI["Optional AI / LLM Integration"]

    U --> FE
    FE <-->|HTTPS / JSON REST| API
    API --> SEC
    SEC --> AUTH
    SEC --> CRM
    SEC --> TRACK
    SEC --> SCORE
    SEC --> CAMP
    SEC --> OPS
    SEC --> ANALYTICS

    AUTH <--> DB
    CRM <--> DB
    TRACK <--> DB
    SCORE <--> DB
    CAMP <--> DB
    OPS <--> DB
    ANALYTICS <--> DB

    DEMO -->|Website activity events| TRACK
    TRACK -->|New activity| SCORE
    SCORE -->|High-intent event| OPS
    OPS -->|Publish notification| SOCKET
    SOCKET -->|Real-time alert| FE
    ANALYTICS -->|Dashboard data| FE

    CRM -.->|Account context| AI
    TRACK -.->|Activity context| AI
    AI -.->|Optional summaries and recommendations| FE
```

## 2.2 Architecture Description

| Layer | Main Technology | Responsibility |
|---|---|---|
| Presentation | React.js, JavaScript, Tailwind CSS | Displays pages, forms, tables, dashboards, and notifications. |
| Application/API | Node.js, Express.js | Receives requests, exposes REST endpoints, and routes requests to business functionality. |
| Security | JWT, bcrypt, middleware | Authenticates users, enforces role permissions, and validates requests. |
| Business Logic | Node.js services | Implements CRM, activity tracking, intent scoring, campaigns, analytics, tasks, and notifications. |
| Data | MongoDB, Mongoose | Stores and retrieves application records. |
| Real-time Integration | Socket.IO | Delivers real-time notifications. |
| Optional AI Integration | LLM API | Generates account summaries, recommendations, and natural-language search support. |

------------------------------------------------------------------------

# 3. UML Component Design

The UML Component Diagram represents the major software components and
their dependencies. It is the primary UML view for this high-level
design.

## 3.1 UML Component Diagram — PlantUML

The following PlantUML source can be rendered using a
PlantUML-compatible editor.

```plantuml
@startuml
title MarketPulse - UML Component Diagram (HLD)
left to right direction
skinparam componentStyle uml2
skinparam packageStyle rectangle
skinparam shadowing false

actor Admin
actor "Sales Manager" as SalesManager
actor "Sales Representative" as SalesRep
actor "Marketing Manager" as MarketingManager

package "Presentation Layer" {
  component "React Web Application" as Web
}

package "Application and Security Layer" {
  component "Express REST API" as API
  component "Security Middleware\nJWT + RBAC + Validation" as Security
}

package "Business Logic Layer" {
  component "Authentication and User Service" as Auth
  component "CRM Service\nCompanies / Contacts / Leads" as CRM
  component "Activity Tracking Service" as Tracking
  component "Intent Scoring Service" as Scoring
  component "Campaign Service" as Campaign
  component "Task and Notification Service" as Operations
  component "Analytics Service" as Analytics
}

database "MongoDB\nUsers, Companies, Contacts, Leads,\nActivities, Campaigns, CampaignAccounts,\nTasks, Notifications" as DB

component "Demonstration Business Website" as DemoWebsite
component "Socket.IO Notification Channel" as Socket
component "Optional AI / LLM Integration" as AI

Admin --> Web
SalesManager --> Web
SalesRep --> Web
MarketingManager --> Web

Web --> API : HTTPS / JSON REST
API --> Security

Security --> Auth
Security --> CRM
Security --> Tracking
Security --> Scoring
Security --> Campaign
Security --> Operations
Security --> Analytics

Auth --> DB
CRM --> DB
Tracking --> DB
Scoring --> DB
Campaign --> DB
Operations --> DB
Analytics --> DB

DemoWebsite --> Tracking : Activity events
Tracking --> Scoring : New activity
Scoring --> Operations : High-intent event
Operations --> Socket : Publish alert
Socket --> Web : Real-time notification
Analytics --> Web : Dashboard data

CRM ..> AI : Account context (optional)
Tracking ..> AI : Activity context (optional)
AI ..> Web : Summaries and recommendations

@enduml
```

## 3.2 Component Responsibilities

| Component | Responsibility |
|---|---|
| React Web Application | Provides the user interface for all application modules. |
| Express REST API | Exposes REST endpoints and routes frontend requests. |
| Security Middleware | Checks authentication, role permissions, and request validity. |
| Authentication and User Service | Handles registration, login, user profiles, and user administration. |
| CRM Service | Manages companies, contacts, leads, and their relationships. |
| Activity Tracking Service | Receives and records website activity events. |
| Intent Scoring Service | Calculates and updates company buying intent scores. |
| Campaign Service | Creates campaigns and selects target companies. |
| Task and Notification Service | Manages follow-up tasks and notifications. |
| Analytics Service | Aggregates information for dashboards and reports. |
| MongoDB | Stores persistent application data. |
| Socket.IO | Delivers real-time notifications to connected users. |
| Optional AI/LLM Integration | Provides summaries and recommendations when enabled. |

------------------------------------------------------------------------

# 4. User Roles and Access Control

MarketPulse supports four primary user roles.

| Role | Main Responsibilities |
|---|---|
| Admin | Manage users, roles, access, and platform-wide data. |
| Sales Manager | View sales performance, manage sales representatives, and monitor leads. |
| Sales Representative | Manage assigned companies, contacts, leads, activities, and follow-up tasks. |
| Marketing Manager | Manage campaigns, target audiences, and marketing performance. |

Role permissions must be enforced by backend middleware. Hiding a page
or button in the frontend is not sufficient authorization.

------------------------------------------------------------------------

# 5. Core Functional Modules

## 5.1 Authentication and User Management

- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control.
- User profile and account management.

## 5.2 Company and Account Management

- Create, view, update, and delete company records.
- Store company name, website, industry, size, location, and account owner.
- View company engagement and intent score.
- Associate contacts and leads with companies.

## 5.3 Contact Management

- Store contact name, email, phone, job title, and company.
- Link contacts to their respective companies.
- Track contact activities and communication history.

## 5.4 Lead Management

- Create and assign leads.
- Track lead source, owner, status, and priority.
- Maintain lead status through the sales pipeline.
- Record notes and follow-up activities.

Suggested lead statuses:

`New` → `Contacted` → `Qualified` → `Proposal` → `Negotiation` → `Converted` / `Lost`

## 5.5 Website Activity Tracking

A demonstration business website sends activity events to the backend
tracking endpoint. Example activities include:

- Homepage visit.
- Product page visit.
- Pricing page visit.
- Brochure download.
- Contact form submission.
- Repeated website visits.

Each event should contain an event type, timestamp, visitor identifier,
and company or account association when available.

## 5.6 Buying Intent Scoring

The Intent Scoring Service calculates a score from recorded activities.
The score helps sales teams identify companies showing stronger buying
interest.

Example activity weights:

| Activity | Example Score |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated visits | +10 |

A suggested score range is 0–100. The score should be capped at 100.

Suggested intent categories:

| Score Range | Intent Level |
|---:|---|
| 0–39 | Low |
| 40–69 | Medium |
| 70–100 | High |

These weights and thresholds are initial project rules and can be tuned
after testing.

## 5.7 Campaign Management

- Create and update marketing campaigns.
- Select target companies based on industry, company size, and intent.
- Track campaign status and associated accounts.
- View basic campaign performance.

## 5.8 Tasks and Notifications

- Create follow-up tasks for sales representatives.
- Assign tasks to users.
- Set due dates and task status.
- Generate notifications for high-intent companies and task updates.
- Use Socket.IO for real-time notification delivery.

## 5.9 Analytics Dashboard

The dashboard can display:

- Total companies and contacts.
- Total leads by status.
- High-intent companies.
- Recent website activities.
- Campaign performance.
- Pending and completed tasks.
- Sales and marketing summary metrics.

------------------------------------------------------------------------

# 6. Database Design Overview

MongoDB is used as the primary database. Mongoose models can represent
the following collections.

| Collection | Purpose |
|---|---|
| Users | User accounts, roles, and profile information. |
| Companies | Business accounts and company-level information. |
| Contacts | People associated with companies. |
| Leads | Sales opportunities and their current status. |
| Activities | Website visits and other engagement events. |
| Campaigns | Marketing campaign details. |
| CampaignAccounts | Association between campaigns and target companies. |
| Tasks | Assigned follow-up activities and due dates. |
| Notifications | User notifications and read status. |

## 6.1 Main Relationships

- One company can have many contacts.
- One company can have many leads.
- One company can have many activities.
- One campaign can target many companies.
- One user can own or manage many leads and tasks.
- One user can receive many notifications.

Use MongoDB ObjectId references for relationships where appropriate.

------------------------------------------------------------------------

# 7. Key Data Flow — Website Activity to Sales Alert

The following flow explains how website engagement can create a sales
notification.

```mermaid
flowchart TD
    A[Visitor opens demo business website] --> B[Website records activity]
    B --> C[Send event to tracking API]
    C --> D[Validate and store activity]
    D --> E[Intent Scoring Service]
    E --> F[Update company intent score]
    F --> G{Intent score >= 70?}
    G -->|Yes| H[Create high-intent notification]
    G -->|No| I[Keep monitoring activities]
    H --> J[Notify assigned sales representative]
    J --> K[Display alert in MarketPulse]
```

Processing should avoid counting the same event more than once. Event
IDs or another idempotency mechanism can be used for duplicate handling.

------------------------------------------------------------------------

# 8. Main Application Workflow

1. Admin creates users and assigns roles.
2. Companies and contacts are added to the platform.
3. Sales representatives create and manage leads.
4. The demo website records visitor activity.
5. The tracking service stores activity events.
6. The scoring service updates company intent scores.
7. High-intent companies generate notifications.
8. Sales representatives follow up using tasks and lead management.
9. Marketing managers create campaigns for relevant accounts.
10. Managers monitor results through analytics dashboards.

------------------------------------------------------------------------

# 9. Backend API Overview

The Express.js backend exposes REST endpoints. Example endpoint groups:

| Module | Example Endpoint | Purpose |
|---|---|---|
| Authentication | `POST /api/auth/register` | Register a user. |
| Authentication | `POST /api/auth/login` | Authenticate a user. |
| Users | `GET /api/users` | List users, subject to role permissions. |
| Companies | `GET /api/companies` | Retrieve companies. |
| Companies | `POST /api/companies` | Create a company. |
| Contacts | `GET /api/contacts` | Retrieve contacts. |
| Leads | `GET /api/leads` | Retrieve leads. |
| Activities | `POST /api/activities` | Record a website activity. |
| Campaigns | `GET /api/campaigns` | Retrieve campaigns. |
| Tasks | `GET /api/tasks` | Retrieve assigned tasks. |
| Notifications | `GET /api/notifications` | Retrieve notifications. |
| Analytics | `GET /api/analytics/dashboard` | Retrieve dashboard analytics. |

Additional endpoints may be introduced for filtering, pagination,
campaign-account associations, task updates, and other operations.

------------------------------------------------------------------------

# 10. Frontend Architecture

The frontend is developed using React.js. It provides role-aware
navigation and reusable UI components.

## 10.1 Main Application Pages

| Page | Purpose |
|---|---|
| Login | User authentication. |
| Register | New user registration. |
| Dashboard | Business overview and key metrics. |
| Companies | Company listing and management. |
| Company Details | Company information and activity timeline. |
| Contacts | Contact management. |
| Leads | Lead management and status tracking. |
| Campaigns | Campaign management. |
| Campaign Details | Campaign information and performance. |
| Tasks | Follow-up task management. |
| Notifications | User notifications. |
| User Management | Admin user management. |
| Profile | User profile management. |

## 10.2 Frontend Design Requirements

- Use reusable React components.
- Use React Router for navigation.
- Integrate the frontend with backend APIs.
- Validate forms and display meaningful errors.
- Implement loading, success, and failure states.
- Protect frontend routes based on authentication and role.
- Use backend authorization as the actual security boundary.
- Support responsive layouts.
- Implement server-side pagination for large datasets where appropriate.

------------------------------------------------------------------------

# 11. Deployment Architecture

The initial deployment can use a three-tier arrangement.

```mermaid
flowchart TB
    USER["User Browser"]

    subgraph HOSTING["Application Hosting"]
        FRONT["Frontend Hosting<br/>Vercel<br/>React.js Application"]
        BACK["Backend Hosting<br/>Render<br/>Node.js + Express.js"]
    end

    DB[("Database Hosting<br/>MongoDB Atlas")]

    USER --> FRONT
    FRONT -->|"HTTPS REST API"| BACK
    BACK <-->|"Database connection"| DB
```

### Deployment Technology Mapping

| Component | Proposed Technology |
|---|---|
| Frontend hosting | Vercel |
| Backend hosting | Render |
| Database hosting | MongoDB Atlas |
| Source code management | Git and GitHub |
| API testing | Postman |

Deployment providers are proposed options and may be changed based on
project requirements.

------------------------------------------------------------------------

# 12. Security Design

Security controls are applied at the backend and database boundaries.

| Security Area | Proposed Approach |
|---|---|
| Authentication | JWT-based authentication. |
| Password Storage | bcrypt password hashing. |
| Authorization | Role-Based Access Control (RBAC). |
| API Protection | Protected Express routes and middleware. |
| Input Validation | Backend validation of incoming data. |
| Database Security | MongoDB credentials and access controls. |
| Secret Management | Environment variables; do not commit secrets to GitHub. |
| Error Handling | Centralized error handling and appropriate HTTP status codes. |
| Data Access | Users can access only resources permitted by their roles. |

**Important:** Frontend route protection improves user experience, but
backend authorization must enforce permissions independently.

------------------------------------------------------------------------

# 13. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Avoid unnecessary API requests and optimize frequently used database queries. |
| Scalability | Keep business modules separated so the application can be extended. |
| Security | Protect APIs and enforce role-based authorization. |
| Reliability | Handle invalid requests, missing records, and database errors. |
| Usability | Provide consistent navigation and responsive layouts. |
| Maintainability | Use reusable components and separated backend responsibilities. |
| Data Integrity | Validate records, use references appropriately, and prevent duplicate activity processing. |

------------------------------------------------------------------------

# 14. Optional Advanced Features

These features are extensions and are not required for the initial core
application.

| Feature | Description |
|---|---|
| AI-Powered Account Summary | Generate summaries of company activity using an LLM. |
| AI Sales Assistant | Recommend companies that sales representatives should contact. |
| Natural-Language Search | Convert user questions into company search filters. |
| Advanced Intent Scoring | Consider activity frequency, recency, company size, and interaction history. |
| AI Campaign Generator | Generate campaign descriptions and marketing content. |

The core MarketPulse application should continue to function when
optional AI services are not configured.

------------------------------------------------------------------------

# 15. Development Milestones

| Milestone | Main Work |
|---|---|
| 1. Requirement Analysis and UI Planning | Understand requirements, plan workflows, create wireframes, and design the database. |
| 2. Frontend Development | Set up React, navigation, layouts, dashboard UI, and management pages. |
| 3. Backend Development | Set up Express, MongoDB, Mongoose schemas, REST APIs, and CRUD operations. |
| 4. Authentication and Authorization | Implement registration, login, JWT, password hashing, protected routes, and role-based access. |
| 5. Core Business Functionality | Implement contacts, leads, activity tracking, intent scoring, and campaigns. |
| 6. Advanced Functionality | Implement analytics, tasks, and notifications using Socket.IO. |
| 7. Testing and Deployment | Test APIs and frontend, fix defects, publish the repository, and deploy the application. |

------------------------------------------------------------------------

# 16. Testing Strategy

The system should be tested across the following areas:

1. Registration with valid and invalid information.
2. Login with correct and incorrect credentials.
3. Unauthorized API access.
4. Role-based access permissions.
5. Company creation, modification, and deletion.
6. Contact and lead management.
7. Activity recording.
8. Intent score calculation and duplicate event handling.
9. Campaign creation and audience filtering.
10. Dashboard analytics.
11. Task creation and completion.
12. Notification generation and delivery.

Postman should be used to test backend APIs. The frontend should also be
checked for failed API requests, validation errors, and loading states.

------------------------------------------------------------------------

# 17. Expected End-to-End System Flow

The overall MarketPulse workflow is:

1. An administrator creates user accounts and manages access.
2. Potential customer companies are added to the platform.
3. Contacts are associated with companies.
4. Sales representatives manage leads and interactions.
5. The demonstration website records visitor activities.
6. The backend calculates company buying intent scores.
7. High-intent companies are identified and prioritized.
8. Marketing managers create campaigns targeting relevant companies.
9. Sales representatives receive notifications and manage follow-ups.
10. Managers monitor sales and marketing performance through analytics dashboards.

------------------------------------------------------------------------

# 18. Conclusion

MarketPulse follows a modular monolithic architecture using the MERN
stack. It combines company management, contact management, lead
tracking, website activity monitoring, buying intent scoring, campaign
management, analytics, tasks, and notifications into one centralized
platform.

The architecture separates presentation, API handling, security,
business logic, and data persistence. This provides a maintainable
foundation for the initial educational implementation while allowing
optional AI-powered capabilities to be added later.

**MarketPulse — Build. Analyze. Prioritize. Convert.**
