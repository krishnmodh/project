# MarketPulse — Architecture & Implementation Decisions

This document resolves the eight open design decisions listed in Section 8 of `MarketPulse_Implementation_Plan.md` and Section 7 of `MarketPulse_Overview.md` so all modules share one consistent contract.

## 1. Company Identification for Website Activities
- **Decision:** Use an explicit `companyId` (or optional `companyDomain` lookup against `Company.website`) in demo website tracking payloads, alongside a required `visitorId` (persisted in browser `localStorage`).
- **Prototype Rationale:** Anonymous IP-to-company reverse lookup requires external commercial enrichment APIs. For the educational prototype, the demonstration business website provides a "Simulate Visitor Company" selector so evaluators can deterministically associate activity events with any company in MarketPulse, while still supporting anonymous `visitorId`-only events (stored with `company: null` without scoring).

## 2. Visitor Identity & Privacy
- **Decision:** Store an opaque client-generated UUID `visitorId` (e.g., `vis_<uuid>`) and optional `sessionId`. No sensitive personal data is tracked unless a visitor explicitly submits the Contact Form (`contact_form_submission`).

## 3. Intent Score Semantics & Repeated Visits
- **Decision:**
  - **Scoring Formula:** Authoritative backend recalculation from all valid, deduplicated `Activity` documents associated with the company, capped at `100`.
  - **Activity Weights:**
    - `homepage_visit`: `+5`
    - `product_visit`: `+10`
    - `pricing_visit`: `+20`
    - `brochure_download`: `+15`
    - `contact_form_submission`: `+30`
    - `repeated_visit`: `+10`
  - **Repeated Visits Rule:** A `repeated_visit` event explicitly awards `+10`. Additionally, if a known company/visitor sends a standard visit event (`homepage_visit`, `product_visit`, `pricing_visit`) and the company already has a prior visit recorded on a previous calendar day (or > 30 minutes ago in a new session), the backend can accept explicit `repeated_visit` events from the demo site's session tracker without double-counting the same `eventId`.
  - **Score Lifecycle:** No automatic time decay in v1; scores remain deterministic and auditable from the `Activities` collection.
  - **Intent Thresholds:** `0–39` = `Low`, `40–69` = `Medium`, `70–100` = `High`.
  - **Idempotency:** Every event accepts an `eventId` (unique sparse index in MongoDB). Resubmitting the same `eventId` returns `200 OK` with `duplicate: true` and does not recalculate or increment the score again.

## 4. Lead & Contact Rules
- **Decision:** A `Lead` MUST reference a `Company` (`company` required), while `contact` is optional so sales reps can create account-level leads before identifying an individual decision-maker.
- **Lead Status Pipeline:** `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`. All statuses are valid transitions except moving backward out of `Converted` unless reopened by a Sales Manager or Admin.

## 5. Role Permission Matrix (Backend Enforced)
| Capability | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|---|---|---|---|
| User Management (`/api/users`) | Full CRUD | Read (team list) | Self profile only | Self profile only |
| Companies CRUD | Full CRUD | Create, Read, Update | Create, Read, Update (assigned/all) | Read (for targeting) |
| Contacts CRUD | Full CRUD | Create, Read, Update | Create, Read, Update | Read |
| Leads CRUD | Full CRUD | Full CRUD + Reassign | Create, Read, Update (assigned/own) | Read |
| Campaigns & Target Accounts | Full CRUD | Read | Read | Full CRUD |
| Tasks CRUD | Full CRUD | Full CRUD | Create, Read, Update (assigned/own) | Create, Read, Update (own) |
| Notifications | Own + System | Own | Own | Own |
| Analytics Dashboard | Full | Full | Sales-scoped + Overview | Marketing-scoped + Overview |

## 6. Campaign Performance Metrics
- **Decision:** Campaign metrics are computed exclusively from stored `CampaignAccounts` and `Companies`/`Leads` data:
  - `targetedAccountsCount`: count of `CampaignAccount` records linked to the campaign.
  - `highIntentAccountsCount`: targeted accounts currently at `intentLevel === 'High'`.
  - `averageIntentScore`: mean `intentScore` across targeted accounts.
  - `convertedLeadsCount`: `Lead` records with `status === 'Converted'` belonging to targeted accounts.
  - `engagedAccountsCount`: targeted accounts with at least one `Activity` recorded after `Campaign.createdAt`.

## 7. Notification Rules
- **Decision:**
  - High-intent alerts are triggered when a company's intent score transitions across the threshold (`previousScore < 70 && newScore >= 70`), preventing alert spam on every subsequent click while the company remains High Intent.
  - Recipients: The company's `owner` (Sales Representative) if assigned; otherwise all active `Sales Manager` and `Sales Representative` users (or fallback to active Admins).
  - Task assignment/update notifications are sent to the task `assignee` when assigned by another user or marked `Overdue`/`Completed`.
  - Notifications are persisted in MongoDB and pushed in real time via Socket.IO user rooms (`user:<userId>`).

## 8. Optional AI / LLM Integration
- **Decision:** Implemented as an optional `ai` module (`POST /api/ai/company-summary/:id`, `POST /api/ai/campaign-copy`, `POST /api/ai/nl-search`).
  - When `OPENAI_API_KEY` or `GEMINI_API_KEY` is configured, it calls the LLM API with sanitized account/activity context.
  - When no external LLM key is configured, it falls back cleanly to a deterministic rule-based summary/filter builder (never blocking or crashing core MarketPulse functionality) and clearly marks `mode: "rule-based-fallback"`.
