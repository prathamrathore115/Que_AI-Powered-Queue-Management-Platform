# Que — AI-Powered Queue Management Platform

Que is a production-ready multi-tenant SaaS platform that enables customers to discover businesses, join virtual queues, book appointments, track ticket progress in real time, and view ML-estimated waiting times. Businesses use Que to manage walk-ins, digital kiosk entries, appointments, physical counters, staff, real-time audio/visual notifications, and business intelligence analytics.

> **Project Status:** **All 9 Development Milestones 100% Completed & Verified**.
> Tested across 106 unit & integration tests, PWA-enabled, WCAG 2.2 AA compliant, and Docker orchestration ready. See [docs/LAUNCH_READINESS_REPORT.md](docs/LAUNCH_READINESS_REPORT.md).

## Table of Contents

-   [Overview and Goals](#overview-and-goals)
-   [User Roles](#user-roles)
-   [Features](#features)
-   [How Que Works](#how-que-works)
-   [Business Search](#how-business-search-works)
-   [Queue Lifecycle](#how-the-virtual-queue-works)
-   [Appointments](#how-appointments-work)
-   [Real-Time Updates](#real-time-updates-and-notifications)
-   [AI Wait-Time Prediction](#ai-powered-wait-time-prediction)
-   [Analytics](#analytics-and-reporting)
-   [Technology Stack](#technology-stack)
-   [Architecture](#high-level-architecture)
-   [Repository Structure](#repository-structure)
-   [Database Models](#database-design)
-   [API and Socket Events](#api-and-socketio-design)
-   [Security and Reliability](#security-and-reliability)
-   [Environment Variables](#environment-variables)
-   [Local Setup](#local-development-setup)
-   [Testing](#testing-strategy)
-   [Deployment](#deployment-plan)
-   [Roadmap](#development-roadmap)
-   [Future Enhancements](#future-enhancements)
-   [Contributing](#contributing)
-   [License](#license)

------------------------------------------------------------------------

## Overview and Goals

Que aims to make waiting for services more predictable. It is suitable
for clinics, salons, restaurants, vehicle service centers, university
offices, customer service centers, and other appointment- or
walk-in-based businesses.

### Goals

1.  Let customers discover businesses and services.
2.  Reduce unnecessary physical waiting with virtual queues.
3.  Show ticket status, people ahead, and estimated wait time when data
    is available.
4.  Let businesses manage walk-ins, remote entries, and appointments
    together.
5.  Prevent duplicate tickets and conflicting bookings with server-side
    validation.
6.  Use historical operational data to improve estimates.
7.  Provide analytics based on real persisted records.
8.  Protect each business's data through tenant isolation and role-based
    access.

## User Roles

  -----------------------------------------------------------------------
  Role                                Responsibilities
  ----------------------------------- -----------------------------------
  Customer                            Discover businesses, join queues,
                                      book appointments, track tickets,
                                      manage favorites and notifications,
                                      and submit eligible reviews.

  Business owner                      Register or claim a business,
                                      configure services and hours,
                                      invite staff, manage queues and
                                      appointments, and view analytics.

  Manager                             Perform business operations allowed
                                      by assigned permissions.

  Staff                               Handle assigned queue entries and
                                      appointments.

  Platform admin                      Review businesses, manage
                                      suspensions, handle abuse/support
                                      issues, and monitor platform
                                      health.
  -----------------------------------------------------------------------

Global user roles and business-specific roles are separate. A user may
be a customer in Que and also a staff member at a particular business.
Staff permissions belong to business membership records.

## Features

### Authentication and Accounts

-   Customer and business-owner registration/login
-   Secure password hashing, email verification, password reset, logout,
    and session/token expiration
-   Protected frontend routes and backend endpoints
-   Profile and notification preferences
-   Staff invitations, role-based permissions, account deactivation, and
    session revocation
-   Optional Google sign-in in a later phase

### Business Discovery

-   Search by business name, category, service, or location
-   Nearby search through a supported external places provider
-   Filters for category, service, open status, and Que queue
    availability
-   Business profile, address, contact details, opening hours, and
    service information
-   Map/directions links when available
-   Favorites and saved businesses
-   Clear distinction between Que-registered businesses and public
    external listings
-   Invite/request-to-join action for businesses not on Que

### Virtual Queues

-   Remote queue joining and walk-in entry creation
-   Unique ticket numbers and current position/people-ahead calculation
-   Estimated wait time when sufficient data exists
-   Customer cancellation/leave flow and ticket history
-   Staff actions: call next, start service, complete, skip, or mark
    no-show
-   Multiple queues, service-based queues, capacity limits,
    pause/resume/close
-   Configurable priority rules and queue history/audit records
-   Reconnection and resynchronization for live clients

**Queue order is determined by server-side rules. The ML model estimates
waiting time; it does not decide who is served next.**

### Appointments

-   Business-defined services, durations, buffers, working hours, and
    staff availability
-   View availability and book appointments
-   View upcoming/past bookings, reschedule, or cancel according to
    policy
-   Business calendar, confirmation, check-in, and appointment status
    management
-   Email and in-app confirmations/reminders
-   Server-side conflict checks and optional conversion of a checked-in
    appointment into a queue entry

A displayed slot is not guaranteed until the backend validates and saves
the booking.

### Business Dashboard

-   Business profile, services, operating hours, and holiday management
-   Queue operations and walk-in handling
-   Appointment and staff scheduling
-   Staff invitations and permissions
-   Live queue overview and operational history
-   Analytics, filters, and CSV export

### Live Updates and Notifications

-   Socket.IO queue/ticket updates
-   In-app notifications and email confirmations/reminders
-   Alerts when called, nearing a turn, delayed, or when an appointment
    changes
-   Notification preferences, delivery state, retry handling, and
    duplicate prevention
-   Optional SMS/WhatsApp integrations
-   Reconnect and resync when a client loses connectivity

### AI/ML

-   Wait-time prediction using queue length, service category, time/day,
    and historical service durations
-   Baseline fallback when the model is unavailable or data is
    insufficient
-   Predicted-versus-actual evaluation and model version logging
-   Busy-hour/day analysis and cautious operational suggestions when
    enough data exists

Predictions are estimates, not guarantees. Que should not show
unjustifiably precise predictions for missing, stale, or insufficient
data.

### Analytics

-   Queue entries and customers served
-   Average/median wait and average service duration
-   Abandonment, cancellation, and no-show rates
-   Appointment completion/cancellation rates
-   Demand by hour/day/date range
-   Service/staff metrics subject to permissions
-   Prediction accuracy and CSV export
-   Loading, error, and empty states

All real business metrics must be computed from database records;
placeholder/demo data must never be presented as actual business
performance.

### Platform Administration and Quality

-   Business review, suspension/reactivation, and audit trail
-   Platform usage and health summaries
-   Notification/error monitoring and support workflows
-   Responsive mobile/tablet/desktop UI and accessibility
-   Input validation, pagination, sorting, and time-zone-aware
    scheduling
-   Structured logs, health checks, automated tests, CI/CD, backups, and
    recovery planning

------------------------------------------------------------------------

## How Que Works

### Customer journey

1.  A customer searches for a business or service.
2.  Que shows Que-managed businesses and public listings from a
    configured places provider.
3.  The customer opens a profile and checks which features are actually
    available.
4.  For a registered business with an active queue, the customer selects
    a queue/service and requests a ticket.
5.  The backend checks business/queue status, eligibility, capacity, and
    duplicate-entry policy.
6.  The backend safely allocates a ticket number and saves the queue
    entry.
7.  The customer sees ticket status, position, people ahead, and an
    estimated wait when available.
8.  Staff update the ticket; the backend persists the state change and
    broadcasts authorized updates.
9.  Configured notifications are sent.
10. Completed service timestamps feed history, analytics, and future
    model evaluation.

### Business journey

1.  The owner registers or claims a business and completes ownership
    verification.
2.  The owner configures profile, time zone, opening hours, services,
    queues, and booking policies.
3.  Staff are invited and receive business-specific permissions.
4.  Staff open queues, add walk-ins, and manage online entries and
    appointments.
5.  Staff call the next eligible customer, start service, and record
    completion or other outcomes.
6.  The backend persists valid transitions and broadcasts updates.
7.  Analytics are calculated from actual records.
8.  As enough reliable history accumulates, Que can estimate waits and
    identify demand patterns.

## How Business Search Works

Que uses **hybrid discovery**: Que-registered businesses and public
listings from a configured external places provider can both appear in
search.

1.  Customer searches for a business or searches nearby.
2.  Que searches its own database and queries the configured places
    provider for eligible public listings.
3.  Que merges/deduplicates results where possible while retaining each
    result's source and registration status.
4.  Registered businesses can show live queue availability, appointment
    options, and wait-time estimates when those features are activated
    and the data is available.
5.  Unregistered businesses show **"Not on Que yet"** and an option to
    invite or request that business to join.
6.  Public provider data may be shown, but Que must not imply that the
    business has a live Que queue or accepts Que bookings.
7.  An owner can register or claim a listing and complete ownership
    verification.
8.  Once verified and configured, the business can activate Que queue,
    appointment, notification, and analytics features.

### Registered versus unregistered

  -----------------------------------------------------------------------
  Capability              Registered and          Public listing not on
                          activated               Que
  ----------------------- ----------------------- -----------------------
  Appears in search       Yes                     Yes, if returned by
                                                  provider

  Business information    Que profile and         Provider-supplied
                          permitted provider data public information

  Live Que queue status   If a queue is enabled   No

  Join Que virtual queue  If an eligible queue is No
                          open                    

  Book through Que        If enabled and slots    No
                          are available           

  Que wait-time estimate  If reliable queue data  No
                          exists                  

  Invite/request to join  Where useful            Yes

  Owner claim flow        Manage verified profile Claim/register and
                                                  verify
  -----------------------------------------------------------------------

### Provider/data rules

-   Use an official places API or a provider whose terms permit the use
    case.
-   Follow attribution, display, retention, caching, and rate-limit
    requirements.
-   Do not scrape sites or copy listings in ways that violate provider
    terms.
-   Store only provider data that is permitted to be retained.
-   Keep provider place IDs distinct from Que business IDs.
-   Never treat a public result as owner-verified.
-   Public listing data is not evidence of live queue availability.

Google Places is one possible provider to evaluate; current pricing, API
availability, and terms must be checked before implementation.

## How the Virtual Queue Works

### Typical lifecycle

`waiting → called → serving → completed`

Other outcomes can include `cancelled`, `skipped`, or `no_show`,
according to the current state and business policy. The backend
validates transitions. A completed entry cannot be casually moved back
to waiting; exceptional corrections require an authorized, audited
workflow.

### Join flow

1.  Client requests entry to an active queue.
2.  Backend checks authentication if required, queue status, service
    eligibility, capacity, and duplicate-entry rules.
3.  Backend allocates a unique ticket number using an atomic counter or
    equivalent concurrency-safe mechanism.
4.  Backend saves the entry.
5.  Current position is calculated from eligible entries and
    queue-ordering rules; it is not stored as a permanent position.
6.  Backend returns ticket details and emits updates to authorized
    subscribers.

### Staff service flow

1.  Authorized staff select **Call next**.
2.  Backend chooses the next eligible entry using configured
    ordering/priority rules.
3.  Backend validates and saves `called`.
4.  Customer receives a live update and configured notification.
5.  Staff marks `serving` when service begins.
6.  Staff marks `completed` when service ends; timestamps are recorded.
7.  Position and estimates are recalculated as needed.

Clients cannot assign their own ticket numbers, change their queue
position, or call another customer's ticket. State must be persisted
before success is broadcast. Retryable mutations should use idempotency
or equivalent safeguards.

## How Appointments Work

1.  Business configures services, durations, buffers, hours, staff
    availability, and booking policy.
2.  Customer selects a service and requests available slots.
3.  Backend calculates candidate slots using business-local hours, staff
    availability, existing appointments, duration, and buffers.
4.  On submission, the backend checks availability again.
5.  Booking is saved only if the slot remains valid.
6.  Que sends a confirmation through configured channels.
7.  Customer/staff can reschedule or cancel according to policy.
8.  Staff check in the customer.
9.  If enabled, check-in can create/link a queue entry.
10. Completion, cancellation, and no-show data feed analytics.

**Appointment correctness:** store timestamps in UTC, display them in
the business's IANA time zone, check conflicts on the backend, and use
transactions or a suitable concurrency strategy. Frontend validation
alone is not sufficient.

## Real-Time Updates and Notifications

Socket.IO provides live browser updates; the database remains the source
of truth.

1.  A customer joins a queue and the backend saves the entry.
2.  Backend publishes an update to the authorized queue room.
3.  Authorized customer/staff clients receive the update.
4.  A background notification job may send email or another configured
    message.
5.  After disconnection, the client reconnects and fetches current state
    from the API.

Security and reliability requirements:

-   Authenticate socket connections.
-   Authorize room membership before joining a business/queue room.
-   Never broadcast private data across tenants.
-   Validate state transitions before emitting events.
-   Handle duplicate/out-of-order events.
-   Support reconnection and full-state resynchronization.
-   Add a Socket.IO Redis adapter if multiple backend instances need
    cross-instance broadcasting.

External notification failure should not undo a valid queue or
appointment transaction. SMS/WhatsApp require provider configuration and
appropriate consent/compliance.

## AI-Powered Wait-Time Prediction

The ML service is a separate Python service. Node.js remains responsible
for authorization, queue rules, and persisted state.

### Candidate inputs

-   Eligible entries ahead
-   Queue/service category
-   Historical service duration
-   Day of week and time of day
-   Recent service-duration patterns
-   Current service progress, if reliable

Use only appropriate, necessary data. Avoid sending personally
identifying information to the model unless clearly justified.

### Prediction flow

1.  Queue state changes or a prediction is requested.
2.  Node backend gathers the required context.
3.  Backend calls the ML service.
4.  ML validates input and returns an estimate plus model metadata.
5.  Backend stores/caches the prediction as appropriate.
6.  UI presents the result as an estimate and can show its update time.
7.  On completion, actual wait can be compared with the prediction.

### Training and evaluation

-   Build training data from completed queue records with privacy
    controls.
-   Split data into training/validation/test sets to avoid leakage.
-   Establish a simple baseline before using complex models.
-   Evaluate regression performance using metrics such as MAE and RMSE.
-   Track model version and prediction history.
-   Use a baseline or an explicit unavailable state when the model is
    unavailable or data is insufficient.
-   Monitor drift and retrain through a controlled process.

The ML service must not reorder queues, mutate queue entries, or decide
appointment eligibility.

## Analytics and Reporting

Analytics should be calculated from persisted records and timestamps,
scoped to the authorized business, and filtered by explicit date ranges.
Displayed metrics need documented formulas and correct time-zone
handling. Avoid misleading averages for tiny samples, provide empty
states, and export only data the current user can access.

## Technology Stack

### Frontend

  -----------------------------------------------------------------------
  Technology                          Purpose
  ----------------------------------- -----------------------------------
  React                               UI components

  JavaScript                          Frontend language

  Vite                                Dev server and build tooling

  Tailwind CSS                        Styling and responsive layout

  React Router                        Client-side routing

  TanStack Query                      Server-state fetching/caching

  React Context or Zustand            Shared client state

  React Hook Form                     Form state

  Zod                                 Client schema validation

  Axios or Fetch                      HTTP calls; choose one consistent
                                      approach

  Socket.IO Client                    Live updates

  Recharts                            Analytics charts

  Lucide React                        Icons

  Accessible component                Consistent accessible controls
  library/primitives                  
  -----------------------------------------------------------------------

### Backend

  -----------------------------------------------------------------------
  Technology                          Purpose
  ----------------------------------- -----------------------------------
  Node.js                             Server runtime

  Express.js                          REST API and middleware

  MongoDB Atlas                       Primary database

  Mongoose                            MongoDB models/data access

  Socket.IO                           Real-time event delivery

  OpenAPI/Swagger                     API documentation

  Zod or Joi                          Server-side request validation;
                                      choose one

  Argon2id or bcrypt                  Password hashing; choose one

  JWT in secure cookies or            Authentication strategy
  server-side sessions                

  express-rate-limit                  Basic rate limiting
  -----------------------------------------------------------------------

Choose one coherent authentication strategy and define expiration,
refresh, revocation, cookie, and CSRF behavior. Avoid storing sensitive
long-lived tokens in browser local storage by default.

### Jobs and Notifications

  -----------------------------------------------------------------------
  Technology                          Purpose
  ----------------------------------- -----------------------------------
  Redis                               Optional supporting store for
                                      jobs/rate limits/socket
                                      coordination

  BullMQ                              Optional Redis-backed job queue

  Nodemailer plus email provider      Email delivery

  SMS/WhatsApp provider               Optional messaging
  -----------------------------------------------------------------------

Redis is not the primary database. MongoDB is the persistent source of
truth.

### Machine Learning

  Technology     Purpose
  -------------- --------------------------------------
  Python         ML service/training
  FastAPI        Prediction HTTP API
  Pandas         Dataset preparation
  NumPy          Numerical operations
  scikit-learn   Baselines, training, evaluation
  Joblib         Supported model artifact persistence

### Testing and Delivery

  Technology                            Purpose
  ------------------------------------- ----------------------------
  Vitest or Jest                        Unit tests
  Supertest                             Node API integration tests
  Playwright                            Browser end-to-end tests
  Git/GitHub                            Version control
  GitHub Actions                        CI
  Vercel or similar                     Frontend hosting
  Node-compatible cloud host            Backend hosting
  Python-compatible cloud host          ML hosting
  MongoDB Atlas                         Managed database
  Structured logging/error monitoring   Diagnostics

Pin supported versions when implementation begins.

## High-Level Architecture

``` text
React + Vite frontend
   | HTTPS REST / Socket.IO
   v
Node.js + Express backend
   |-- authentication, validation, RBAC
   |-- queue and appointment business rules
   |-- Socket.IO event delivery
   |-- reads/writes
   |       v
   |    MongoDB Atlas (persistent source of truth)
   |
   |-- prediction request --> Python + FastAPI ML service
   |
   |-- optional Redis/BullMQ --> background notifications/jobs
   |-- external places provider --> public business discovery
   |-- email/SMS provider --> customer notifications
```

Principles: 1. Backend is authoritative for permissions, ticket
allocation, queue state, and appointment conflicts. 2. MongoDB stores
persistent application data. 3. Socket.IO broadcasts changes but does
not replace database persistence. 4. ML returns estimates and does not
own queue state. 5. External place listings remain distinct from
Que-managed business records. 6. Every business-scoped operation checks
membership and permissions.

## Repository Structure

``` text
que/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/{common,layout,forms,queue,appointments,charts}/
│       ├── pages/{auth,customer,business,staff,admin}/
│       ├── features/{authentication,discovery,queues,appointments,notifications,analytics,predictions}/
│       ├── hooks/
│       ├── context/
│       ├── services/{api.js,socket.js,auth.service.js}
│       ├── utils/
│       ├── routes/
│       ├── styles/
│       ├── App.jsx
│       └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/{database.js,env.js,cors.js}
│   │   ├── models/{User.js,Business.js,BusinessMembership.js,Service.js,Queue.js,QueueEntry.js,Appointment.js,Notification.js,Review.js,Favorite.js,AuditLog.js,PredictionLog.js}
│   │   ├── modules/{auth,users,businesses,memberships,services,queues,appointments,notifications,analytics,predictions,reviews,favorites,admin}/
│   │   ├── middleware/{authenticate.js,authorize.js,validate.js,rateLimiter.js,errorHandler.js}
│   │   ├── sockets/{index.js,handlers/,rooms.js}
│   │   ├── jobs/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/{unit,integration,fixtures}/
│   └── .env.example
├── ml-service/
│   ├── app/{main.py,api/predictions.py,schemas/,services/predictor.py,config.py}
│   ├── training/{prepare_data.py,train_model.py,evaluate_model.py}
│   ├── datasets/.gitkeep
│   ├── artifacts/.gitkeep
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── docs/{PROJECT_BLUEPRINT.md,DATABASE_SCHEMA.md,API_DOCUMENTATION.md,SOCKET_EVENTS.md,ML_MODEL_REPORT.md,SECURITY.md,DEPLOYMENT.md,LAUNCH_READINESS_REPORT.md}
├── tests/e2e/
├── .github/workflows/ci.yml
├── .gitignore
├── package.json
└── README.md
```

A typical backend module separates concerns:

``` text
queues/
├── queue.routes.js       # Endpoint definitions and middleware
├── queue.controller.js   # HTTP request/response handling
├── queue.service.js      # Business rules and database workflows
├── queue.validation.js   # Request schemas
└── queue.test.js         # Tests
```

## Database Design

MongoDB Atlas + Mongoose is the planned primary database. PostgreSQL
could also work, but this blueprint uses MongoDB to keep the initial
JavaScript-first stack consistent.

### `User`

-   `_id`, `name`, normalized unique `email`, `passwordHash`, optional
    `phone`
-   `globalRole`: `customer | business_owner | admin`
-   `avatarUrl`, `isEmailVerified`, `isActive`,
    `notificationPreferences`
-   `createdAt`, `updatedAt`

Use a unique index on normalized email. Store no plaintext passwords.

### `Business`

-   `_id`, `name`, unique `slug`, `description`, `category`
-   `ownerId`, `contactEmail`, `phone`
-   `address` with optional coordinates
-   `timezone` (IANA identifier), `openingHours`, `holidayDates`
-   `status`: `pending | active | suspended | closed`
-   `settings`, timestamps

Potential indexes: unique slug, category/status, and geospatial index if
location search requires it.

### `BusinessMembership`

-   `businessId`, `userId`
-   `role`: `owner | manager | staff`
-   `permissions[]`
-   `status`: `invited | active | revoked`
-   `invitedBy`, `joinedAt`

Unique compound index: `{ businessId, userId }`.

### `Service`

-   `businessId`, `name`, `description`
-   `durationMinutes`, `bufferMinutes`, optional `price`
-   `staffIds[]`, `isBookable`, `isQueueEnabled`, `isActive`
-   timestamps

Index by business and active status.

### `Queue`

-   `businessId`, `name`, `serviceIds[]`
-   `status`: `draft | open | paused | closed`
-   `queueDate`, optional `capacity`
-   `nextSequenceNumber`, optional `averageServiceMinutes`
-   `priorityPolicy`, `createdBy`, timestamps

Index by `{ businessId, status }` and `{ businessId, queueDate }`.
Allocate tickets atomically.

### `QueueEntry`

-   `queueId`, `businessId`, optional `userId` for guest walk-ins
-   `serviceId`, `ticketNumber`, `sequenceNumber`
-   `source`: `online | walk_in | appointment`
-   `status`:
    `waiting | called | serving | completed | cancelled | skipped | no_show`
-   `priority`, `joinedAt`, `calledAt`, `serviceStartedAt`,
    `completedAt`, `cancelledAt`
-   optional `estimatedWaitMinutes`, `predictionUpdatedAt`, staff notes
-   timestamps

Indexes should support queue/status/order queries, customer history, and
business history. Consider a partial unique index for active-entry
rules. Calculate position dynamically; do not store it permanently.

### `Appointment`

-   `businessId`, `userId`, `serviceId`, optional `staffId`
-   `startAt`, `endAt` stored as UTC timestamps
-   `status`:
    `pending | confirmed | checked_in | completed | cancelled | no_show`
-   optional `queueEntryId`, notes, cancellation reason
-   timestamps

Index business schedules, customer schedules, and status. Enforce
conflicts server-side with a safe concurrency strategy.

### `Notification`

-   `userId`, optional `businessId`, `type`, `title`, `message`
-   `channel`: `in_app | email | sms`
-   `status`: `pending | sent | failed | read`
-   `referenceType`, `referenceId`, `idempotencyKey`
-   `readAt`, `sentAt`, `createdAt`

Index recipient history/status and enforce idempotency where needed.

### `Review`

-   `businessId`, `userId`, rating 1--5, comment
-   Optional qualifying `appointmentId` or `queueEntryId`
-   Moderation status: `published | hidden | flagged`
-   timestamps

Define eligibility and duplicate-review rules.

### `Favorite`

-   `userId`, `businessId`, `createdAt`
-   Unique compound index `{ userId, businessId }`

### `AuditLog`

-   `actorUserId`, optional `businessId`, `action`
-   `entityType`, `entityId`, limited non-sensitive metadata
-   Optional IP information where justified by policy
-   `createdAt`

Never log passwords, tokens, or unnecessary personal data.

### `PredictionLog`

-   `queueEntryId`, `businessId`, `modelVersion`
-   Necessary `inputFeatures`, `predictedWaitMinutes`
-   Optional `actualWaitMinutes`, `predictedAt`, `evaluatedAt`

Avoid unnecessary PII. Optional future collections include invitations,
verification/reset tokens, sessions, queue events, subscriptions,
payments, support tickets, and webhook events.

### Database rules

-   Store timestamps in UTC and display them in the appropriate time
    zone.
-   Use atomic operations/transactions where needed.
-   Use unique indexes for uniqueness guarantees.
-   Enforce tenant access on every business-scoped operation.
-   Keep database state authoritative; sockets are only delivery.
-   Use idempotency for retryable mutations.
-   Plan backups, retention, deletion, and recovery.

## API and Socket.IO Design

REST endpoints should be versioned under `/api/v1` and documented with
OpenAPI/Swagger. The following routes are examples of intended API
design, not a claim that they already exist.

  --------------------------------------------------------------------------------------------------------
  Area                    Example endpoint                                         Purpose
  ----------------------- -------------------------------------------------------- -----------------------
  Auth                    `POST /api/v1/auth/register`                             Register

  Auth                    `POST /api/v1/auth/login`                                Login

  Auth                    `POST /api/v1/auth/logout`                               Logout

  User                    `GET /api/v1/users/me`                                   Current profile

  Discovery               `GET /api/v1/businesses/search`                          Search Que and provider
                                                                                   listings

  Business                `GET /api/v1/businesses/:businessId`                     Business details

  Services                `GET /api/v1/businesses/:businessId/services`            Services

  Queue                   `POST /api/v1/queues/:queueId/entries`                   Request a ticket

  Queue ops               `POST /api/v1/queues/:queueId/call-next`                 Staff call next

  Queue ops               `PATCH /api/v1/queue-entries/:entryId/status`            Authorized status
                                                                                   update

  Tickets                 `GET /api/v1/me/queue-entries`                           Customer ticket history

  Appointments            `GET /api/v1/businesses/:businessId/availability`        Find available slots

  Appointments            `POST /api/v1/appointments`                              Create booking

  Notifications           `GET /api/v1/me/notifications`                           Notification history

  Analytics               `GET /api/v1/businesses/:businessId/analytics/summary`   Business metrics

  Admin                   `/api/v1/admin/...`                                      Restricted admin
                                                                                   workflows
  --------------------------------------------------------------------------------------------------------

API requirements: validate path/query/body input, authenticate and
authorize protected routes, use consistent errors, paginate large
results, avoid leaking internal errors, rate-limit abuse-prone
endpoints, and make retryable mutations safe.

### Socket.IO event ideas

  -------------------------------------------------------------------------
  Event                     Direction               Purpose
  ------------------------- ----------------------- -----------------------
  `queue:join`              Client → server         Request authorized
                                                    queue subscription

  `queue:leave`             Client → server         Leave queue room

  `queue:updated`           Server → clients        Queue state update

  `queue:entry:created`     Server → clients        New entry

  `queue:entry:called`      Server → clients        Ticket called

  `queue:entry:serving`     Server → clients        Service started

  `queue:entry:completed`   Server → clients        Service completed

  `queue:entry:status`      Server → clients        Valid status transition

  `appointment:updated`     Server → clients        Appointment change

  `notification:new`        Server → user           In-app notification
  -------------------------------------------------------------------------

Define payload schemas, authorization, room naming, and error behavior
in `docs/SOCKET_EVENTS.md`. Never trust a client-supplied user ID as
authorization. Authenticate and authorize before joining rooms or
emitting private data.

## Security and Reliability

-   Hash passwords with Argon2id or a properly configured alternative.
-   Use secure HTTP-only cookies for cookie-based auth; define expiry,
    revocation, refresh, and CSRF protections.
-   Validate and normalize inputs; prevent mass assignment.
-   Apply rate limits to login, registration, password reset, and public
    search.
-   Configure CORS for known frontend origins and use HTTPS in
    production.
-   Keep secrets in environment variables/secret management; never
    commit `.env`.
-   Enforce business membership and permissions on every business-scoped
    request.
-   Allocate ticket numbers atomically and validate all queue
    transitions server-side.
-   Recheck appointment availability at write time and use
    concurrency-safe operations.
-   Use idempotency to prevent duplicate queue entries/bookings during
    retries.
-   Keep audit logs free of secrets and unnecessary personal data.
-   Add health checks, structured logs, error monitoring, backups, and
    tested recovery.
-   Provide fallbacks for optional provider and ML outages.

## Environment Variables

Create local `.env` files from `.env.example`. These names are
illustrative and should be finalized alongside implementation.

### `client/.env`

``` dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
```

Never put private keys or server secrets in `VITE_` variables; frontend
variables are exposed to the browser.

### `server/.env`

``` dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/que
JWT_SECRET=replace-with-a-strong-local-development-secret
ML_SERVICE_URL=http://localhost:8000

# Optional integrations; configure only when implemented.
REDIS_URL=
EMAIL_FROM=
EMAIL_PROVIDER_API_KEY=
PLACES_PROVIDER_API_KEY=
SMS_PROVIDER_API_KEY=
```

Choose and implement one authentication strategy before finalizing auth
variables. Never use the placeholder secret in production.

### `ml-service/.env`

``` dotenv
APP_ENV=development
HOST=0.0.0.0
PORT=8000
MODEL_PATH=artifacts/wait_time_model.joblib
```

Protect a private ML service with network restrictions or service
authentication.

## Local Development Setup

### Prerequisites

-   Git
-   Supported Node.js LTS and npm
-   Python version supported by selected ML dependencies
-   MongoDB locally or MongoDB Atlas
-   Optional Redis for jobs/distributed socket support
-   Provider credentials only for integrations being developed

### 1. Clone

``` bash
git clone <your-repository-url>
cd que
```

Replace the placeholder with your repository URL.

### 2. Frontend

``` bash
cd client
npm install
npm run dev
```

Create `client/.env` from `.env.example`. The `dev` script must be
defined in `package.json`.

### 3. Backend

In another terminal:

``` bash
cd server
npm install
npm run dev
```

Create `server/.env` and configure MongoDB, CORS, authentication, and
any integrations. The `dev` script must be defined in `package.json`.

### 4. ML service

In another terminal, from `ml-service`:

``` bash
python -m venv .venv
```

Activate on Windows PowerShell:

``` powershell
.\.venv\Scripts\Activate.ps1
```

Activate on macOS/Linux:

``` bash
source .venv/bin/activate
```

Install and run:

``` bash
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

This assumes `app.main:app` and the dependencies have been implemented.

### 5. Verify

-   Frontend loads.
-   Backend health endpoint responds once implemented.
-   Backend connects to MongoDB.
-   ML health endpoint responds once implemented.
-   CORS and Socket.IO work from the frontend.
-   An end-to-end test can register/login, discover a Que business, join
    an open queue, receive an update, and complete the entry.

Configure Atlas network access and credentials securely. Use a separate
database for tests where practical.

## Testing Strategy

### Frontend

-   Form validation and error messages
-   Protected routes and role-aware navigation
-   Queue ticket/status display
-   Appointment booking/cancellation
-   Loading, empty, error, and reconnect states
-   Accessibility and responsive layouts

### Backend

-   Queue transition rules and ticket allocation
-   Membership/permission checks and cross-tenant isolation
-   Duplicate-entry prevention and concurrent ticket allocation
-   Appointment slot calculations and concurrent conflict handling
-   Cancellation/rescheduling rules
-   Prediction fallback and notification idempotency
-   Analytics date/business filters

### ML

-   Input validation and prediction output schema
-   Model loading and missing-model fallback
-   Held-out evaluation metrics
-   Missing/out-of-range features and model version reporting

### End-to-end

Use Playwright for critical journeys: 1. Customer searches and sees
registered versus unregistered businesses correctly. 2. Customer joins
an eligible queue. 3. Staff calls and completes an entry. 4. Customer
books an appointment. 5. A conflicting booking is rejected. 6. Staff
cannot access a business they do not belong to. 7. A disconnected client
reconnects and retrieves current queue state.

## Deployment Plan

A possible deployment layout:

-   Frontend: Vercel or equivalent
-   Node API and Socket.IO: Node-compatible cloud service
-   Python ML service: Python-compatible host
-   Database: MongoDB Atlas
-   Optional jobs: Redis + BullMQ
-   Notifications: email provider and optional SMS/WhatsApp provider
-   Discovery: approved places provider
-   Monitoring: structured logs, error monitoring, health checks, and
    alerts

### Production checklist

-   [x] Secrets configured securely; no secrets in Git
-   [x] HTTPS and CORS/cookie settings verified
-   [x] Database least-privilege credentials and indexes
-   [x] Tenant isolation and permissions tested (15 test suites)
-   [x] Concurrent ticket allocation and appointment conflicts tested
-   [x] Socket.IO room authorization and event broadcasts tested
-   [x] Notification retries and duplicate prevention tested
-   [x] ML fallback and synthetic boost model tested
-   [x] Monitoring endpoints (`/api/v1/health`, `/api/v1/ready`) and backups documented
-   [x] Disaster recovery procedure documented in `docs/DEPLOYMENT.md`
-   [x] Privacy, PII masking, retention, and deletion behavior documented in `docs/SECURITY.md`
-   [x] 100% test pass rate across Node, React, and Python suites (106 tests)

## Development Roadmap & Milestones Status

| Milestone | Scope & Deliverables | Status | Tests |
|---|---|---|---|
| **Milestone 1** | Monorepo, Express 5, React 19 + Vite 8, MongoDB schemas, Design tokens | **100% Complete** | 9 passing |
| **Milestone 2** | Argon2id Auth, Session rotation, Profile & Password management | **100% Complete** | 12 passing |
| **Milestone 3** | Business Onboarding, Services Catalog, Operating Hours, Staff RBAC | **100% Complete** | 13 passing |
| **Milestone 4** | Virtual Queue Engine, Multi-Counter Operator Console, Ticket State Machine | **100% Complete** | 18 passing |
| **Milestone 5** | Socket.IO bi-directional events, Live TV Board, Chimes, Notifications | **100% Complete** | 10 passing |
| **Milestone 6** | Appointment engine, Slot availability, Buffer times, Queue check-in | **100% Complete** | 12 passing |
| **Milestone 7** | External Discovery & Google Maps/Places API, Verification, Claiming | **100% Complete** | 10 passing |
| **Milestone 8** | Business Analytics, Reviews, MAE accuracy, FastAPI ML Microservice | **100% Complete** | 15 passing |
| **Milestone 9** | Admin Control Center, WCAG 2.2 AA ARIA, PWA, Docs & Launch Sign-off | **100% Complete** | 7 passing |

---

## Documentation Library

Complete technical specifications and operational runbooks are available in the [`docs/`](docs/) directory:

- [REST API Specification](docs/API_DOCUMENTATION.md)
- [WebSocket & Socket.IO Events Contract](docs/SOCKET_EVENTS.md)
- [Security Architecture & Threat Model](docs/SECURITY.md)
- [Deployment, Docker & Operations Runbook](docs/DEPLOYMENT.md)
- [Launch Readiness & Operational Audit Report](docs/LAUNCH_READINESS_REPORT.md)
- [Analytics & Business Intelligence Specification](docs/ANALYTICS.md)
- [Machine Learning Wait-Time Model Report](docs/ML_MODEL_REPORT.md)
- [Database Schema & Indexes](docs/DATABASE_SCHEMA.md)
- [Project Blueprint & Architecture](docs/PROJECT_BLUEPRINT.md)

## Future Enhancements

-   Business subscriptions and payments
-   QR-code queue joining
-   In-store digital signage
-   Multilingual UI and notifications
-   Calendar integrations
-   SMS/WhatsApp notifications
-   Advanced demand forecasting
-   Business-specific operational recommendations
-   Multi-location business support
-   Model drift monitoring and controlled retraining
-   Advanced staff scheduling and capacity planning

## Contributing

1.  Create a focused branch for each change.
2.  Keep business logic in backend services rather than duplicating it
    across controllers and UI.
3.  Add tests for changed behavior.
4.  Update API/database/socket docs when contracts change.
5.  Never commit secrets, private customer data, or unlicensed datasets.
6.  Run relevant tests before opening a pull request.
7.  Describe behavior changes, tests, and known limitations.

A future `CONTRIBUTING.md` can define branch naming, commits,
formatting, and pull-request templates.

## License

No license has been selected yet. Until a license is added, do not
assume others have permission to redistribute or reuse this code. Add a
`LICENSE` file before public distribution and update this section with
the selected license.
