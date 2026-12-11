# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

MarketPulse is a full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** B2B SaaS platform built with a **Modular Monolithic Architecture**. It centralizes company accounts, contacts, and sales leads, ingests visitor engagement from a demonstration business website, computes buying intent scores (0–100), delivers real-time high-intent alerts via Socket.IO, manages follow-up tasks and targeted marketing campaigns, and surfaces live analytics.

---

## Project Structure

```text
MarketPulse/
├── backend/                 # Express.js REST API, Mongoose models, RBAC, Intent Scoring, Socket.IO
│   ├── src/
│   │   ├── config/          # Environment, MongoDB (Atlas/local/in-memory), Socket.IO
│   │   ├── constants/       # Domain enums, roles, activity weights, thresholds
│   │   ├── middleware/      # JWT auth, RBAC authorize, Zod validation, error handler
│   │   ├── modules/         # auth, users, companies, contacts, leads, activities, scoring, campaigns, tasks, notifications, analytics, ai
│   │   ├── seeds/           # Sample data seeder (demo users, companies, activities, campaigns, tasks)
│   │   ├── app.js
│   │   └── server.js
│   └── tests/               # Node test + Supertest + MongoMemoryServer integration tests
├── frontend/                # React + Vite + Tailwind CSS SaaS application (13 pages)
├── demo-website/            # AurumERP Demonstration Business Website emitting tracked events
├── docs/                    # Architecture & Design Decisions
├── docker-compose.yml       # Optional local MongoDB 7 container
└── package.json             # Monorepo convenience scripts
```

---

## Prerequisites

- **Node.js** >= 20
- **npm** >= 10
- **MongoDB**: Local MongoDB, Docker (`docker compose up -d`), MongoDB Atlas URI, **or** run out-of-the-box with the pre-configured embedded database (`USE_IN_MEMORY_DB=true` in `backend/.env`).

---

## Local Setup & Run Commands

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure environment variables
- `backend/.env` is pre-configured for instant local startup using an embedded MongoDB instance (`USE_IN_MEMORY_DB=true`), auto-seeding realistic B2B data on boot.
- To connect to a persistent MongoDB instance or MongoDB Atlas, update `backend/.env`:
  ```env
  MONGODB_URI=mongodb://localhost:27017/marketpulse
  USE_IN_MEMORY_DB=false
  ```
  Then seed the database once:
  ```bash
  npm run seed
  ```

### 3. Run the three apps (in separate terminals)
```bash
# Terminal 1 — Backend API & Socket.IO (http://localhost:5000)
npm run dev:backend

# Terminal 2 — MarketPulse React App (http://localhost:5173)
npm run dev:frontend

# Terminal 3 — Demonstration Business Website (http://localhost:5174)
npm run dev:demo
```

---

## Demo Credentials

All seeded demo accounts use password **`MarketPulse@123`**:

| Role | Email | Capabilities |
|---|---|---|
| **Admin** | `admin@marketpulse.io` | Full platform & user management access |
| **Sales Manager** | `manager@marketpulse.io` | Sales oversight, CRM, lead reassignment, team view |
| **Sales Representative** | `rep@marketpulse.io` | Assigned companies, contacts, leads, tasks, alerts |
| **Marketing Manager** | `marketing@marketpulse.io` | Campaigns, target audience selection, analytics |

---

## Running Tests & Production Builds

```bash
# Backend API & Business Rules Test Suite
npm run test:backend

# Build Frontend & Demo Website
npm run build:frontend
npm run build:demo
```

---

## Core API Overview

| Module | Endpoint | Purpose |
|---|---|---|
| Health | `GET /api/health` | Service health & AI status |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | JWT authentication & profile |
| Users | `GET/POST /api/users`, `PATCH/DELETE /api/users/:id` | Admin user & role management |
| Companies | `GET/POST /api/companies`, `GET/PATCH/DELETE /api/companies/:id` | Account CRUD, search, filters, timeline |
| Contacts | `GET/POST /api/contacts`, `PATCH/DELETE /api/contacts/:id` | Company contact directory |
| Leads | `GET/POST /api/leads`, `PATCH /api/leads/:id`, `POST /api/leads/:id/notes` | Sales pipeline & notes |
| Activities | `POST /api/activities`, `GET /api/activities` | Idempotent website tracking & intent scoring |
| Campaigns | `GET/POST /api/campaigns`, `POST /api/campaigns/preview-audience`, `GET/PATCH/DELETE /api/campaigns/:id` | Target audience selection & metrics |
| Tasks | `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id` | Follow-up task management |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id`, `PATCH /api/notifications/read-all` | High-intent & task alerts |
| Analytics | `GET /api/analytics/dashboard` | Real-time dashboard aggregates |
| Optional AI | `POST /api/ai/company-summary/:id`, `POST /api/ai/nl-search` | Gemini LLM or rule-based fallback |

---

## Deployment Mapping

- **Frontend (`frontend/`) & Demo Website (`demo-website/`)**: Deploy as separate Vite static sites on **Vercel** with `VITE_API_BASE_URL` and `VITE_SOCKET_URL` pointing to the backend URL.
- **Backend (`backend/`)**: Deploy as a Node Web Service on **Render** (`npm start`) with `MONGODB_URI` pointing to **MongoDB Atlas**, a strong `JWT_SECRET`, and `CLIENT_ORIGIN` set to the deployed Vercel URLs.
