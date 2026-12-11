# MarketPulse — Project Overview and Module-wise Guide

> **Project:** MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform  
> **Architecture:** Modular Monolithic Architecture  
> **Technology stack:** MERN — MongoDB, Express.js, React.js, Node.js  
> **Project type:** B2B SaaS application

**Related documentation:**
- [High-Level Design](./MarketPulse%20design.md)
- [Implementation Plan](./MarketPulse_Implementation_Plan.md)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack and Architecture](#2-technology-stack-and-architecture)
3. [User Roles](#3-user-roles)
4. [Module-wise Explanation](#4-module-wise-explanation)
   - [Module 1 — Authentication and User Management](#module-1--authentication-and-user-management)
   - [Module 2 — Company and Account Management](#module-2--company-and-account-management)
   - [Module 3 — Contact Management](#module-3--contact-management)
   - [Module 4 — Lead Management](#module-4--lead-management)
   - [Module 5 — Website Activity and Visitor Tracking](#module-5--website-activity-and-visitor-tracking)
   - [Module 6 — Buying Intent Scoring Engine](#module-6--buying-intent-scoring-engine)
   - [Module 7 — Campaign Management](#module-7--campaign-management)
   - [Module 8 — Task and Notification Management](#module-8--task-and-notification-management)
   - [Module 9 — Analytics Dashboard](#module-9--analytics-dashboard)
5. [End-to-End System Workflow](#5-end-to-end-system-workflow)
6. [Module Dependencies and Development Order](#6-module-dependencies-and-development-order)
7. [Important Design Decisions](#7-important-design-decisions)
8. [Project Summary](#8-project-summary)

---

# 1. Project Overview

## 1.1 What is MarketPulse?

MarketPulse is a web-based B2B sales and marketing intelligence platform. It helps businesses identify potential customer companies, understand their interests, track their activities, and prioritize sales opportunities.

For example, consider a company that sells ERP software to jewellery businesses. It may have many potential customers but may not know:

- Which businesses are interested in its ERP software.
- Which businesses are visiting its website.
- Which potential customers the sales team should contact first.
- Which companies should receive targeted marketing campaigns.

MarketPulse addresses these problems by bringing company, contact, lead, activity, campaign, and performance information into one platform.

## 1.2 Main Objectives

1. Maintain a centralized database of potential customer companies.
2. Manage contacts and sales leads.
3. Track visitor activities on a demonstration business website.
4. Calculate buying intent scores from recorded activities.
5. Prioritize high-potential companies.
6. Manage marketing campaigns and target audiences.
7. Provide sales and marketing analytics.
8. Manage follow-up tasks and notifications.
9. Provide a responsive user interface.
10. Allow optional AI-powered capabilities as a future extension.

## 1.3 Core Business Idea

The central idea is to turn website engagement into actionable sales information:

**Company Management → Activity Tracking → Intent Scoring → Sales Notification → Follow-up / Campaign → Analytics**

---

# 2. Technology Stack and Architecture

## 2.1 Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | Builds the user interface. |
| Styling | Tailwind CSS | Provides responsive styling. |
| Backend runtime | Node.js | Runs server-side JavaScript. |
| API framework | Express.js | Exposes REST APIs and routes requests. |
| Database | MongoDB | Stores application data. |
| ODM | Mongoose | Defines models and interacts with MongoDB. |
| Authentication | JWT | Supports authenticated requests. |
| Password security | bcrypt | Hashes passwords before storage. |
| Real-time communication | Socket.IO | Delivers live notifications. |
| Optional AI integration | LLM API | Can provide summaries and recommendations. |

## 2.2 Architecture Layers

MarketPulse uses a **Modular Monolithic Architecture**. The backend is divided into logical business modules, but the initial application can run as one deployable backend service.

| Layer | Responsibility |
|---|---|
| Presentation | React pages, forms, tables, dashboards, and navigation. |
| Application/API | Express REST endpoints and request routing. |
| Security | JWT authentication, role-based authorization, and request validation. |
| Business logic | CRM, activity tracking, intent scoring, campaigns, tasks, notifications, and analytics. |
| Data | MongoDB persistence through Mongoose. |

Supporting components include a demonstration business website, Socket.IO, and optional AI/LLM integration.

---

# 3. User Roles

MarketPulse has four primary user roles.

| Role | Main responsibilities |
|---|---|
| **Admin** | Manages users, roles, access, and platform-wide data. |
| **Sales Manager** | Manages sales representatives, monitors leads, and reviews sales performance. |
| **Sales Representative** | Manages assigned companies, contacts, leads, activities, and follow-up tasks. |
| **Marketing Manager** | Creates campaigns, selects target audiences, and monitors marketing performance. |

> **Security note:** Role permissions must be enforced by backend middleware. Hiding a page or button in the frontend is not sufficient authorization.

---

# 4. Module-wise Explanation

## Module 1 — Authentication and User Management

**Purpose:** Securely manage users and control access to the platform.

### Main features

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Role-Based Access Control (RBAC).
- User profile management.
- Admin user management.
- Protected frontend routes and backend APIs.

### Example

An Admin creates an account for a Sales Representative. The representative logs in and can access permitted sales functions, but cannot perform Admin-only operations.

**Main database collection:** `Users`

### Example API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register a user, subject to the registration policy. |
| `POST` | `/api/auth/login` | Authenticate a user. |
| `GET` | `/api/users` | List users for authorized roles. |

---

## Module 2 — Company and Account Management

**Purpose:** Maintain a centralized database of potential customer companies.

A company represents a potential business customer.

### Main features

- Add, view, update, and delete or archive company records.
- Search companies by name.
- Filter by industry, location, company size, and status.
- Sort company records, including by intent score.
- Paginate company listings.
- View company details, associated contacts, leads, activities, and intent score.

### Example company record

| Field | Example |
|---|---|
| Company name | ABC Jewellery |
| Industry | Jewellery |
| Location | Ahmedabad |
| Company size | Medium |
| Status | Prospect |
| Example intent score | 80/100 |

*The example score is illustrative, not actual project data.*

**Main database collection:** `Companies`

### Example API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/companies` | List companies. |
| `POST` | `/api/companies` | Create a company. |
| `GET` | `/api/companies/:id` | Retrieve company details. |
| `PATCH` | `/api/companies/:id` | Update a company. |
| `DELETE` | `/api/companies/:id` | Delete or archive a company. |

---

## Module 3 — Contact Management

**Purpose:** Store information about people working in potential customer companies.

One company can have multiple contacts.

### Example

ABC Jewellery may have these contacts:

| Contact | Designation |
|---|---|
| Rahul Sharma | CEO |
| Amit Verma | Marketing Manager |
| Priya Patel | IT Manager |

### Main features

- Add, view, update, and delete contacts.
- Associate each contact with a company.
- Search contacts.
- Store name, email, phone, job title, and company reference.
- View contacts from the associated company record.

**Main database collection:** `Contacts`

**Main relationship:** One company can have many contacts.

---

## Module 4 — Lead Management

**Purpose:** Manage sales opportunities and track their progress.

A contact represents a person. A lead represents a potential sales opportunity.

### Main features

- Create leads.
- Associate leads with companies and, where applicable, contacts.
- Assign leads to Sales Representatives.
- Update lead status and priority.
- Add notes and schedule follow-ups.
- Track lead progress and conversion.

### Lead pipeline

`New` → `Contacted` → `Qualified` → `Proposal` → `Negotiation` → `Converted` / `Lost`

**Main database collection:** `Leads`

**Main relationship:** A lead can be associated with a company and, where applicable, a contact.

---

## Module 5 — Website Activity and Visitor Tracking

**Purpose:** Track how potential customers interact with the demonstration business website.

The project includes a separate demonstration website for a fictional ERP software business.

### Demonstration website pages

- Homepage.
- Product page.
- Pricing page.
- About page.
- Contact page.
- Brochure download option.

### Activities to track

| Website activity | Example score |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated visit | +10 |

### Activity processing flow

1. A visitor opens a tracked page or performs an action.
2. The website sends an event to the MarketPulse tracking API.
3. The backend validates the event.
4. The activity is stored in MongoDB.
5. The Intent Scoring Service processes the activity.
6. The related company score is updated when a company association is available.

**Main database collection:** `Activities`  
**Example API:** `POST /api/activities`

An activity record should include an event type, timestamp, visitor identifier, and company/account association when available.

> **Important design decision:** The HLD does not define how anonymous website visitors are matched to companies. For an educational prototype, use an explicit company identifier in controlled demonstration events rather than assuming anonymous visitor identification is available.

---

## Module 6 — Buying Intent Scoring Engine

**Purpose:** Calculate how interested a company is in the product or service.

The scoring engine processes website activities and updates the company's intent score.

### Initial scoring rules

| Activity | Points |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visits | +10 |

### Intent classification

| Score range | Intent level |
|---:|---|
| 0–39 | Low |
| 40–69 | Medium |
| 70–100 | High |

The score is capped at 100.

### Calculation example

ABC Jewellery performs these activities:

| Activity | Points |
|---|---:|
| Homepage visit | 5 |
| Product page visit | 10 |
| Pricing page visit | 20 |
| Brochure download | 15 |
| Contact form submission | 30 |
| **Total** | **80** |

The resulting intent level is **High Intent**.

### Backend responsibilities

- Map supported events to score values.
- Calculate the score from valid activities.
- Cap the score at 100.
- Classify the score as Low, Medium, or High.
- Update the company record.
- Prevent duplicate activity processing.

**Main database collections:** `Activities`, `Companies`

> The authoritative scoring logic must run on the backend, not exclusively in the frontend.

---

## Module 7 — Campaign Management

**Purpose:** Help the marketing team create campaigns and select suitable target companies.

### Main features

- Create and update campaigns.
- Define target audiences.
- Select companies based on industry and company size.
- Filter target companies by intent score or level.
- Track campaign status.
- Associate campaigns with target companies.

### Example

A Marketing Manager creates a campaign named **Jewellery ERP Promotion** and selects jewellery companies with medium or high intent.

**Main database collections:** `Campaigns`, `CampaignAccounts`

> The HLD does not define exact campaign performance metrics or how campaign engagement is captured. Those details must be finalized before creating performance charts.

---

## Module 8 — Task and Notification Management

**Purpose:** Help Sales Representatives manage follow-ups and receive alerts.

### Task management features

- Create tasks.
- Assign tasks to users.
- Set due dates.
- Update task status.
- Associate tasks with companies or leads.
- View pending and completed tasks.

### Notification features

- Generate alerts for high-intent companies.
- Notify the assigned Sales Representative or configured recipient.
- Generate relevant task-update notifications.
- Store notifications in MongoDB.
- Deliver real-time notifications using Socket.IO.
- Support read and unread status.

### Example workflow

1. ABC Jewellery receives an intent score of 80.
2. The Intent Scoring Service identifies High Intent.
3. The Task and Notification Service creates a notification.
4. Socket.IO delivers the alert to a connected Sales Representative.
5. The React application displays the notification.
6. The representative follows up with the company.

**Main database collections:** `Tasks`, `Notifications`

### Example API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/tasks` | List tasks. |
| `POST` | `/api/tasks` | Create a task. |
| `GET` | `/api/notifications` | Retrieve notifications for the signed-in user. |
| `PATCH` | `/api/notifications/:id` | Mark a notification as read. |

---

## Module 9 — Analytics Dashboard

**Purpose:** Give managers an overall view of sales and marketing performance.

### Dashboard information

- Total companies.
- Total contacts.
- Leads by status.
- High-intent companies.
- Recent website activities.
- Campaign performance.
- Pending tasks.
- Completed tasks.
- Sales and marketing summary metrics.

### Illustrative dashboard metrics

*The following numbers are examples only, not actual project data.*

| Metric | Example |
|---|---:|
| Companies | 250 |
| Contacts | 680 |
| Total leads | 120 |
| High-intent companies | 45 |

**Main component:** Analytics Service  
**Example API:** `GET /api/analytics/dashboard`

The Analytics Service aggregates information from other modules. Dashboard figures must be calculated from actual stored application data.

---

# 5. End-to-End System Workflow

The main MarketPulse workflow is:

1. Admin creates users and assigns roles.
2. Sales team adds companies and contacts.
3. Sales Representatives create and manage leads.
4. The demonstration website captures visitor activities.
5. Activity Tracking Service stores website events.
6. Intent Scoring Engine calculates company scores.
7. High-intent companies generate notifications.
8. Sales Representatives create follow-up tasks and contact prospects.
9. Marketing Managers create campaigns targeting relevant accounts.
10. Analytics Dashboard presents business information.

```mermaid
flowchart TD
    A[Admin creates users and roles] --> B[Sales team adds companies and contacts]
    B --> C[Sales representatives manage leads]
    C --> D[Visitor interacts with demo website]
    D --> E[Activity Tracking Service stores event]
    E --> F[Intent Scoring Engine updates company score]
    F --> G{Intent score >= 70?}
    G -->|Yes| H[Create high-intent notification]
    G -->|No| I[Continue monitoring activities]
    H --> J[Sales representative follows up]
    B --> K[Marketing manager creates campaign]
    F --> K
    J --> L[Analytics dashboard]
    K --> L
    I --> L
```

---

# 6. Module Dependencies and Development Order

The modules should be developed in the following order to respect their dependencies.

| Order | Module / workstream | Reason |
|---:|---|---|
| 1 | Project setup and backend foundation | Establishes the application structure and database connection. |
| 2 | Database models and validation | Provides data structures for all modules. |
| 3 | Authentication and RBAC | Secures the application before exposing business data. |
| 4 | Company Management | Establishes the main account records. |
| 5 | Contact Management | Contacts depend on company records. |
| 6 | Lead Management | Leads depend on company and contact records. |
| 7 | Activity Tracking | Records website engagement for associated companies. |
| 8 | Intent Scoring | Depends on valid activity events and company associations. |
| 9 | Tasks and Notifications | Uses follow-ups and high-intent events. |
| 10 | Campaign Management | Uses company and intent data for audience selection. |
| 11 | Analytics Dashboard | Aggregates data from other modules. |
| 12 | Integration, testing, and deployment | Verifies the complete application. |
| 13 | Optional AI features | Added after the core platform works. |

---

# 7. Important Design Decisions

The HLD describes the overall system, but some implementation rules still need to be decided:

1. **Company identification:** How will website visitors be associated with a company/account?
2. **Repeated visits:** How will repeated website visits be counted?
3. **Score lifecycle:** Will intent scores expire or decrease over time?
4. **Role permissions:** What exact operations can each role perform?
5. **Campaign metrics:** Which events and metrics define campaign performance?
6. **Notification rules:** Which users receive high-intent alerts, and should repeated threshold crossings create another alert?
7. **AI integration:** Which provider, if any, will be used, and what data may be sent to it?

Record these decisions in the repository so all modules follow the same rules.

---

# 8. Project Summary

MarketPulse combines nine functional modules:

1. Authentication and User Management.
2. Company and Account Management.
3. Contact Management.
4. Lead Management.
5. Website Activity and Visitor Tracking.
6. Buying Intent Scoring Engine.
7. Campaign Management.
8. Task and Notification Management.
9. Analytics Dashboard.

The central business workflow is:

**Company Management → Website Activity Tracking → Intent Scoring → Sales Notification → Follow-up and Campaigns → Analytics**

The core application should work without optional AI services.

**MarketPulse — Build. Analyze. Prioritize. Convert.**