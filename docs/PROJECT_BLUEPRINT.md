# Que — Project Blueprint & Technical Architecture

## 1. System Architecture Overview

Que is a multi-tenant, cloud-native queue management and appointment booking platform.

```
                      ┌────────────────────────────────────────┐
                      │              Client (SPA)              │
                      │    React 19 + Vite + Tailwind CSS      │
                      │   TanStack Query + Framer Motion       │
                      └───────────────┬────────────────────────┘
                                      │ REST / WebSocket
                                      ▼
                      ┌────────────────────────────────────────┐
                      │              API Gateway               │
                      │       Express 5 + Socket.IO            │
                      │    JWT Auth + RBAC + Tenant Filter     │
                      └───────┬──────────────┬───────────┬─────┘
                              │              │           │
              ┌───────────────┘              │           └──────────────┐
              ▼                              ▼                          ▼
   ┌──────────────────────┐      ┌──────────────────────┐    ┌──────────────────────┐
   │     MongoDB Atlas    │      │    FastAPI Service   │    │  In-Process / BullMQ │
   │ Persistent Data Store│      │ ML Wait-Time Predict │    │  Notifications & Jobs│
   └──────────────────────┘      └──────────────────────┘    └──────────────────────┘
```

## 2. Monorepo Organization

```
que-platform/
├── client/                     # Vite + React 19 Frontend
│   ├── public/                 # Static assets, favicon, icons
│   └── src/
│       ├── assets/             # Images, svg illustrations
│       ├── components/
│       │   ├── layout/         # App shells, Navbar, Sidebar
│       │   └── ui/             # 18 reusable design system components
│       ├── hooks/              # useTheme, useSocket, useAuth
│       ├── lib/                # api.js (Axios), utils.js (cn)
│       ├── pages/
│       │   └── gallery/        # Component Gallery (/dev/gallery)
│       ├── stores/             # Zustand stores
│       ├── styles/             # Global CSS & Tailwind configuration
│       ├── App.jsx             # React Router shell & providers
│       └── main.jsx            # React root mount
├── server/                     # Express 5 REST API & Socket.IO
│   ├── src/
│   │   ├── config/             # database.js, env.js
│   │   ├── middleware/         # common.js (auth, errors, rate limiting)
│   │   ├── models/             # Mongoose schemas (M2+)
│   │   ├── modules/            # Domain modules (auth, queues, etc.)
│   │   ├── utils/              # logger.js, errors.js
│   │   ├── app.js              # Express app definition
│   │   └── index.js            # HTTP & Socket.IO server startup
│   ├── tests/                  # Vitest unit & integration tests
│   └── eslint.config.js        # ESLint 9 configuration
├── shared/                     # Cross-tier Zod schemas & constants
│   ├── index.js
│   ├── package.json
│   └── schemas.js
├── ml-service/                 # Python 3.11 + FastAPI prediction microservice
├── docs/                       # Project documentation deliverables
└── tests/                      # Playwright E2E test suite
```

## 3. Milestones Roadmap (PRD Section 24)

- **M1: Foundation** (Active)
  - Monorepo tooling, lint, test harnesses, CI pipeline
  - Server: Express 5, env validation, MongoDB connection, structured logging, error envelopes
  - Client: Design tokens (HSL CSS variables), 18 UI components, theme system, Component Gallery (`/dev/gallery`)
  - Shared: Zod validation schemas
- **M2: Auth, Accounts, App Shell**
  - Registration, login, logout, refresh rotation, email verification, password reset
  - Session guards, dev mailbox, landing page, app shells
- **M3: Business Setup**
  - Onboarding wizard, business profile, hours, services, staff invites, RBAC permissions
- **M4: Core Queue Engine**
  - Concurrency-safe atomic ticket allocation, state machine (`waiting` → `called` → `serving` → `completed`), Queue Console, public tracker
- **M5: Real-Time & Notifications**
  - Socket.IO rooms, live ticket status broadcast, email/SMS job dispatcher, reconnect resilience
- **M6: Appointments**
  - Slot calculation, temporary slot holds, booking conflict resolution, calendar view, check-in to queue
- **M7: Business Discovery**
  - Mock places provider adapter, hybrid search, category filters, interactive map
- **M8: Analytics & AI Wait-Time Prediction**
  - Real-record operational metrics, CSV export, baseline wait estimator, FastAPI ML model
- **M9: Admin, Polish & Launch Readiness**
  - Platform administration, accessibility audits (WCAG 2.2 AA), performance budgets, final launch checklist
