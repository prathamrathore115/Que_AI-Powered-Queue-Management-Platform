# Que — Product Requirements Document (PRD)

**Version:** 1.0
**Product:** Que — AI-Powered Queue Management Platform
**Audience:** Any AI coding/design tool or human team that will build Que end to end.
**Scope of this document:** Planning only. It contains no code. It specifies what to build, how it should look and feel, how it should behave, and how to verify it is done.

---

## 0. How to Use This Document (Instructions for the Building AI)

1. Read the whole document before writing anything. Sections reference each other.
2. Build in the order given in **Section 24 (Build Plan)**. Each milestone has a "Definition of Done". Do not start a milestone until the previous one passes its checks.
3. Every requirement has an ID (e.g., `Q-12`). Reference IDs in commit messages, tests and the final report.
4. Where this document says **MUST**, it is mandatory. **SHOULD** is strongly recommended. **MAY** is optional.
5. **Decisions already made** are listed in Section 5. Do not re-open them; where the original README offered "A or B", this PRD picks one.
6. The product must **work out of the box** after `install → seed → run` with no paid third-party keys. Every external integration (places provider, email, SMS) has a built-in **local/mock adapter** (Section 21). Real providers are optional upgrades via environment variables.
7. **No fake data presented as real.** Seed data exists only to demo the UI and must be visibly flagged as demo (Section 21.3). Analytics must always be computed from stored records.
8. **UI quality is a first-class requirement**, not polish. Section 8 (Motion) and Section 10 (Screens) are as binding as the backend rules.
9. If something is ambiguous, choose the simplest option consistent with the principles in Section 3, document the choice in `docs/ASSUMPTIONS.md`, and continue.

---

## 1. Product Summary

Que helps people stop physically waiting. Customers discover businesses, join a **virtual queue** or **book an appointment**, watch live progress, and get an **estimated wait time**. Businesses run walk-ins, online queue entries, appointments, staff, notifications and analytics from one dashboard.

**Target businesses:** clinics, salons/barbers, restaurants, vehicle service centers, university/government offices, customer-service centers, and similar walk-in or appointment-based places.

**One-line pitch:** "Know your turn before you arrive."

### 1.1 Goals

| ID | Goal |
|----|------|
| G1 | Customers can discover businesses and services quickly. |
| G2 | Customers can join a virtual queue remotely and track it live. |
| G3 | Customers see people-ahead and an honest wait estimate only when data supports it. |
| G4 | Businesses manage walk-ins, remote entries and appointments in one place. |
| G5 | The server prevents duplicate tickets and double-booked slots. |
| G6 | Historical data improves wait-time estimates over time. |
| G7 | Analytics are always derived from real persisted records. |
| G8 | Each business's data is isolated from every other business (multi-tenancy) with role-based access. |

### 1.2 Non-Goals (for v1)

Payments/subscriptions, SMS/WhatsApp as default channels (optional adapters only), multi-location chains, calendar sync, multilingual UI (but the UI must be i18n-ready), native mobile apps (the web app must be fully responsive and installable as a PWA).

### 1.3 Success Metrics

| Metric | Target |
|--------|--------|
| Join-queue flow (from business page to ticket shown) | ≤ 3 taps/clicks, < 10 seconds typical |
| Live update latency (staff action → customer screen) | < 1 second on a healthy connection |
| Lighthouse (desktop/mobile) | Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95 |
| Duplicate tickets / double bookings under concurrency tests | 0 |
| Prediction MAE vs. baseline (once enough data) | Better than baseline; else baseline is used |

---

## 2. Users, Roles and Permissions

### 2.1 Roles

Global roles live on the user. Business roles live on a membership record. They are independent: one person can be a customer on Que and staff at a business.

| Role | Scope | Purpose |
|------|-------|---------|
| Customer | Global | Discover, join queues, book, track, favorite, review. |
| Business Owner | Global tag + membership `owner` | Creates/claims a business, configures everything, invites staff. |
| Manager | Membership `manager` | Operates the business within granted permissions. |
| Staff | Membership `staff` | Handles assigned queue entries and appointments. |
| Platform Admin | Global | Reviews/suspends businesses, handles abuse, monitors health. |
| Guest (unauthenticated) | None | Browse/search; may view a public ticket page via secure link if enabled. |

### 2.2 Permission Matrix (business-scoped)

Legend: ✔ allowed · ✖ not allowed · ◐ allowed only if explicitly granted in the membership's `permissions` list.

| Capability | Owner | Manager | Staff |
|-----------|:-----:|:-------:|:-----:|
| Edit business profile, hours, holidays | ✔ | ◐ | ✖ |
| Manage services | ✔ | ✔ | ✖ |
| Create/open/pause/close queues | ✔ | ✔ | ◐ |
| Add walk-in entries | ✔ | ✔ | ✔ |
| Call next / start / complete / skip / no-show | ✔ | ✔ | ✔ (own assigned or all, per setting) |
| Manage appointments | ✔ | ✔ | ✔ (own) |
| Invite/revoke staff, set permissions | ✔ | ◐ | ✖ |
| View analytics | ✔ | ✔ | ◐ (own stats only) |
| Export CSV | ✔ | ◐ | ✖ |
| Deactivate business / transfer ownership | ✔ | ✖ | ✖ |

Permission keys (stored on membership): `profile.edit`, `services.manage`, `queues.manage`, `queues.operate`, `appointments.manage`, `staff.manage`, `analytics.view`, `analytics.export`.

### 2.3 Rules

- Every business-scoped API call and socket event MUST verify an active membership and the specific permission.
- A revoked/deactivated member loses access immediately, including live socket rooms.
- Platform admins can read any business for moderation but cannot operate queues.

---

## 3. Product Principles

1. **Server is the source of truth.** The UI is optimistic only for harmless actions; money-equivalent actions (ticket allocation, booking) wait for server confirmation.
2. **Honest estimates.** Never show a precise-looking prediction when data is missing, stale or insufficient. Show a range, a baseline label, or "Estimate unavailable".
3. **Clear distinction** between Que-registered businesses and public listings. Never imply a public listing has a live queue.
4. **Queue order is rule-based.** Machine learning only estimates waiting time; it never reorders or serves anyone.
5. **Calm, delightful, fast.** Motion explains change; it never delays the user.
6. **Accessible by default.** Keyboard, screen reader, reduced motion, contrast.
7. **Privacy-minimal.** Collect only what is needed; keep PII out of logs and the ML service.

---

## 4. Scope and Phasing

| Phase | Name | Outcome |
|-------|------|---------|
| 1 | Foundation | Monorepo, env validation, DB, error handling, CI. |
| 2 | Auth & Business Setup | Accounts, roles, onboarding, services, hours, staff invites. |
| 3 | Core Queue | Queues, tickets, lifecycle, customer ticket page, staff console. |
| 4 | Real-Time | Sockets, notifications (in-app + email), reconnect/resync. |
| 5 | Appointments | Availability, booking, reschedule/cancel, check-in. |
| 6 | Discovery | Hybrid search, map, favorites, claim/invite flows. |
| 7 | Analytics & ML | Metrics, CSV export, baseline + ML prediction service. |
| 8 | Launch Readiness | Accessibility, e2e, security, performance, deployment. |

The **MVP** is Phases 1–4 plus a functional subset of 6 (search of Que businesses + mock public listings). The full product is all eight phases. The building AI SHOULD deliver all phases unless told otherwise.

---

## 5. Technical Decisions (Fixed)

These resolve the "choose one" items in the original README.

### 5.1 Frontend

| Concern | Decision |
|---------|----------|
| Framework | React (JavaScript) with Vite |
| Styling | Tailwind CSS with CSS-variable design tokens |
| Component primitives | Accessible headless primitives (Radix UI) wrapped in Que's own styled components (shadcn-style) |
| Animation | Framer Motion for component/page/layout animation; CSS for micro-transitions; Lottie or inline animated SVG for hero/empty-state illustrations |
| Routing | React Router (data router, route-level code splitting) |
| Server state | TanStack Query |
| Client state | Zustand (auth session snapshot, UI prefs, socket connection state) |
| Forms | React Hook Form + Zod |
| HTTP | Axios (single instance with interceptors) |
| Real-time | Socket.IO client |
| Charts | Recharts |
| Icons | Lucide React |
| Toasts | A single toast system (Sonner-style) |
| Dates | date-fns + date-fns-tz (IANA time zones) |
| Maps | Leaflet with OpenStreetMap tiles (no key required) behind a map-adapter abstraction |
| PWA | Installable manifest + service worker for app shell caching (no offline queue-joining) |

### 5.2 Backend

| Concern | Decision |
|---------|----------|
| Runtime/API | Node.js (LTS) + Express |
| Database | MongoDB (Atlas in production; local or in-memory for dev/tests) via Mongoose |
| Validation | Zod (shared schemas where practical) |
| Password hashing | Argon2id |
| Auth | Short-lived access JWT + rotating refresh token, both in **HTTP-only, Secure, SameSite cookies**; CSRF double-submit token header for state-changing requests; server-side refresh-token records enabling revocation |
| Real-time | Socket.IO with cookie/JWT handshake auth and room authorization |
| Jobs | BullMQ + Redis when `REDIS_URL` is set; otherwise an in-process job runner with the same interface (so everything works without Redis) |
| Email | Nodemailer; default transport writes to console + an in-app "dev mailbox" page in development |
| Docs | OpenAPI served at a docs route |
| Rate limiting | express-rate-limit (Redis store when available) |
| Logging | Structured JSON logs with request IDs |

### 5.3 ML Service

Python + FastAPI + pandas/NumPy/scikit-learn + Joblib. Separate deployable service. Node always owns authorization and state.

### 5.4 Quality & Delivery

Vitest (unit, client and server), Supertest (API), Playwright (e2e), GitHub Actions CI, ESLint + Prettier, Husky pre-commit (lint + unit).

### 5.5 Repository Layout

A monorepo with four top-level areas: `client/` (React app), `server/` (Express API, modules per domain: auth, users, businesses, memberships, services, queues, appointments, notifications, analytics, predictions, reviews, favorites, admin), `ml-service/` (FastAPI app, training scripts, tests), and `docs/` plus `tests/e2e/`. Each backend module separates routes, controller, service (business rules), validation and tests. Business rules live only in the service layer.

---

## 6. System Architecture (Narrative)

- The browser talks to the Node API over HTTPS (REST under `/api/v1`) and over a Socket.IO connection.
- The Node API reads/writes MongoDB, which is the single source of truth.
- On queue state changes, the API persists first, then emits events to authorized rooms, then enqueues notification jobs.
- For wait-time estimates, the API gathers non-PII context and calls the ML service; on timeout/error/insufficient data it uses the baseline estimator.
- Discovery uses a **places-provider adapter** (Mock by default; real provider optional). Provider listings are never stored as Que businesses.
- Notification delivery failure never rolls back a queue or appointment transaction.

---

## 8. Motion and Animation Specification

Motion communicates state changes, guides attention and adds delight. It MUST never block input.

### 8.1 Principles

1. Fast: most transitions 150–300 ms; page/section 300–450 ms; celebratory moments up to 1.2 s.
2. Natural easing: ease-out for entrances, ease-in for exits, spring physics (gentle) for layout shifts and drags.
3. Purposeful: every animation answers "what changed?".
4. Respect `prefers-reduced-motion`: replace movement with fades or instant changes; disable parallax, confetti and looping animations. Provide an in-app "Reduce motion" toggle that overrides.
5. Performance: animate transform and opacity only; avoid layout-thrashing; target 60 fps; no animation may cause CLS.

### 8.2 Global Motion Patterns

| Pattern | Behavior |
|---------|----------|
| Page transitions | Route change cross-fades with a 12-px upward slide-in; shared elements (business card → business page hero image/title) use shared-layout transitions |
| List/stagger | Lists and grids animate in with 40–60 ms staggering, capped at the first ~10 items |
| Cards | Hover on desktop: lift 2–4 px with shadow growth; press: scale 0.98 |
| Buttons | Primary button has subtle gradient shift and glow on hover; loading state swaps label for the animated dot-line |
| Modals/sheets | Modal scales from 0.96 and fades; bottom sheets slide up with spring and support drag-to-dismiss |
| Toasts | Slide in from the top/bottom edge, auto-dismiss with a progress sliver, swipe to dismiss |
| Skeletons | Soft shimmer; skeleton shapes mirror real content to avoid layout shift |
| Number changes | Counters (people ahead, ETA, stats) use rolling/odometer or tween animations |
| Tab/segmented switches | Active indicator slides with spring |
| Form validation | Field gently shakes once on error; inline message fades down; success check draws in |
| Scroll | Sections reveal on scroll once (landing page); sticky nav gains blur/shadow after scroll |
| Theme toggle | Smooth cross-fade of colors (≤ 250 ms), icon morph sun↔moon |

### 8.3 Signature Moments

1. **Dot-line queue animation** (hero + ticket page): a horizontal row of dots, the user's dot highlighted in brand color. When people-ahead decreases, the line advances smoothly and dots ahead slide out left; the user's dot moves closer to the "service point" icon.
2. **Ticket reveal**: after joining, the ticket card flips/scales in, the ticket number counts up with a soft haptic-style bounce, and a subtle confetti-free shimmer sweeps over the card.
3. **"You're next" / "It's your turn"**: card border pulses in accent color, a ripple radiates from the ticket number, the page title and favicon badge update, a short optional sound plays only if the user enabled sound, and (on supporting devices) vibration. A celebratory but quick animation (≤ 1.2 s) plays once per state change; reduced-motion users get a static highlighted banner.
4. **Live ETA**: when the estimate changes, the number tweens and a small up/down chip (e.g., "−3 min") appears briefly.
5. **Staff Call Next**: the next card lifts from the waiting list and flies (shared-layout) into the "Now calling" slot; the list closes the gap with a spring.
6. **Status transitions** in lists: status pill morphs color; the row briefly highlights.
7. **Landing hero**: animated gradient mesh background (slow, low-contrast), floating mock UI cards with parallax tilt on pointer move (desktop only), dot-line animation looping.
8. **Analytics**: charts animate in on first view (draw line, grow bars) once; subsequent filter changes tween.
9. **Empty states**: gentle idle loops (floating, blinking), paused when off-screen or reduced-motion.
10. **Reconnecting**: a slim banner slides from the top with the dot-line pulsing; on success it turns green and retracts.

### 8.4 Sound and Haptics

Off by default. Opt-in setting "Alert me with sound/vibration when called". Never autoplay otherwise.

---

## 9. Information Architecture and Routes

### 9.1 Public

| Route | Screen |
|-------|--------|
| `/` | Landing page |
| `/search` | Discovery (list + map) |
| `/b/:slug` | Business public profile |
| `/t/:ticketToken` | Optional public ticket tracker (secure random token, view-only) |
| `/login`, `/register`, `/forgot-password`, `/reset-password/:token`, `/verify-email/:token` | Auth |
| `/invite/:token` | Staff invitation acceptance |
| `/about`, `/privacy`, `/terms`, `/help` | Static/support |
| `*` | Animated 404 |

### 9.2 Customer (authenticated)

| Route | Screen |
|-------|--------|
| `/app` | Customer home (active ticket, upcoming appointment, favorites, nearby) |
| `/app/tickets` | My tickets (active + history) |
| `/app/tickets/:entryId` | Live ticket detail |
| `/app/bookings` | My appointments |
| `/app/bookings/:id` | Appointment detail (reschedule/cancel) |
| `/app/b/:slug/join` | Join-queue flow |
| `/app/b/:slug/book` | Booking flow |
| `/app/favorites` | Saved businesses |
| `/app/notifications` | Notification center |
| `/app/profile` | Profile & preferences |
| `/app/reviews/new/:referenceId` | Review flow |

### 9.3 Business Dashboard (authenticated, membership required)

| Route | Screen |
|-------|--------|
| `/biz` | Business selector (if member of multiple) |
| `/biz/onboarding` | Register/claim wizard |
| `/biz/:businessId` | Overview (live KPIs) |
| `/biz/:businessId/queues` | Queues list |
| `/biz/:businessId/queues/:queueId` | **Queue Console** (core operating screen) |
| `/biz/:businessId/appointments` | Calendar + list |
| `/biz/:businessId/services` | Services |
| `/biz/:businessId/staff` | Staff & invitations |
| `/biz/:businessId/analytics` | Analytics |
| `/biz/:businessId/reviews` | Reviews & responses |
| `/biz/:businessId/settings` | Profile, hours, holidays, booking policy, notification templates |
| `/biz/:businessId/audit` | Audit log (owner/manager) |

### 9.4 Platform Admin

| Route | Screen |
|-------|--------|
| `/admin` | Platform health & usage |
| `/admin/businesses` | Review/approve/suspend/reactivate |
| `/admin/reports` | Abuse/support items (reviews flagged, user reports) |
| `/admin/audit` | Platform audit trail |
| `/admin/users` | User lookup, deactivate |

### 9.5 Route Guards

- Unauthenticated access to protected routes redirects to login with a return path.
- Role/membership mismatches show an animated "No access" screen, never a blank page.
- Guards are UX only; the server enforces the same rules.

---

## 10. Screen Specifications

For every screen: it MUST implement loading (skeleton), empty, error (with retry) and success states, be responsive, and be keyboard accessible. Copy tone: friendly, concise, never blaming.

### 10.1 Landing Page (`/`)

**Purpose:** Explain Que and convert visitors.
**Sections (top to bottom):**
1. Sticky glass navbar: logo (dot-line mark), links (Features, How it works, For Businesses), Search, Login, "Get started" CTA, theme toggle.
2. Hero: headline ("Skip the wait. Keep your place."), subtext, a large search bar (service/business + location, with "Use my location"), two CTAs ("Find a business", "Register your business"). Animated gradient mesh background; right side shows an animated phone mock with a live-updating ticket and the dot-line.
3. Trust strip: categories as animated pills (Clinics, Salons, Restaurants, Service centers, Offices).
4. How it works (3 steps with icons, scroll-reveal): Find → Join/Book → Track live.
5. Feature showcase: tabbed/auto-rotating panels for Customers vs Businesses with animated UI previews.
6. Live demo widget: an interactive **sandbox queue** (clearly labeled "Demo") where the visitor can "join" and watch the dot-line advance.
7. Business benefits and an analytics preview (labeled "Example data").
8. FAQ accordion (animated expand).
9. Final CTA band with gradient.
10. Footer with links.

**Rules:** Demo/sample visuals MUST carry a visible "Demo" or "Example" label. No claims of customers or statistics that do not exist.

### 10.2 Authentication Screens

**Register:** Name, email, password (strength meter, rules list ticking live), confirm password, account type toggle (Customer / Business owner), terms checkbox. Email verification required before joining queues or claiming a business; unverified users see a persistent soft banner with "Resend email" (rate-limited with countdown).
**Login:** Email, password, "Remember me", forgot link; generic error messages (no account enumeration); lockout/backoff messaging after repeated failures.
**Forgot/Reset:** Request email → neutral confirmation → reset form with strength meter; success animation then redirect to login.
**Verify email:** Auto-processes token; success checkmark animation or expired-token screen with resend.
**Invite acceptance:** Shows business name/role; sign-in or create account; accepts membership.
**Layout:** Split screen on desktop (animated brand panel with dot-line + testimonial-free value props), single column on mobile.

### 10.3 Discovery (`/search`)

**Layout:** Desktop: left results list (scrollable) + right interactive map; mobile: list with a floating "Map" toggle that opens a full-screen map with a bottom-sheet list.
**Search inputs:** Query box (name/category/service), location input with autocomplete and "Near me", radius selector (1, 3, 5, 10, 25 km).
**Filters (chips + advanced drawer):** Category, Service, Open now, "Queue available on Que", "Accepts bookings", Sort (Relevance, Distance, Shortest wait, Rating).
**Result card:**
- Name, category, address, distance, open/closed pill, rating.
- For **registered** businesses: "On Que" badge in brand color, queue status chip (Open / Paused / Closed), people ahead, estimated wait (with label "estimate"), and primary actions "Join queue" / "Book".
- For **unregistered public listings**: neutral "Not on Que yet" badge, provider attribution text, and "Invite to join" / "Request to join" action; no queue UI of any kind.
- Favorite heart (animated fill).
**Behavior:** Results merge and de-duplicate by name+proximity+phone while retaining source and registration status. Results from Que are labeled and ranked above provider results of equal relevance. Provider failure shows a non-blocking notice "Showing Que businesses only".
**Map:** Markers colored by type (Que = brand, public = gray), clustering, hover/tap preview card, "Search this area" button when the map moves.
**Empty:** Illustrated "No results" with suggestions (widen radius, clear filters).

### 10.4 Business Public Profile (`/b/:slug`)

- Hero: cover image (or gradient fallback), logo, name, category, rating, open/closed pill, favorite and share buttons.
- Sticky action bar (mobile bottom, desktop right rail): **Join queue** (if an eligible queue is open), **Book appointment** (if enabled), directions link.
- Live status card: queue state, people ahead, estimated wait, last updated time; updates live via socket for viewers.
- Tabs: Overview, Services (name, duration, price), Hours (today highlighted, holidays), Reviews, Location (map).
- Unregistered listing page (from provider): read-only info, attribution, and "Invite to join Que" — no queue/booking UI.
- Claim banner for owners: "Is this your business? Claim it".

### 10.5 Join-Queue Flow (`/app/b/:slug/join`)

A 3-step bottom sheet/modal (full page on mobile):
1. **Choose queue/service** (cards; closed/paused/capacity-full shown disabled with reason).
2. **Review**: your name/contact (prefilled), optional party size (if the queue allows), optional note, consent for notifications (channels), live preview of people ahead and estimate.
3. **Confirm**: primary button; on success the ticket reveal animation plays and the user lands on the live ticket page.

**Errors handled gracefully:** already in this queue (offers "View my ticket"), queue just closed/paused, capacity reached, duplicate-submit (idempotent), network failure (retry safe).

### 10.6 Live Ticket Page (`/app/tickets/:entryId`)

**The most important customer screen.** Contents:
- Hero ticket card: large ticket number, business name, service, status pill, join time.
- **Dot-line progress** with people ahead and the user's dot.
- ETA module: "About 12 min" (rounded, with "estimate" label and "Updated 20s ago"). If insufficient data: "Estimate unavailable — you're #4 in line". If baseline used: "Estimated using typical times".
- Status timeline (Joined → Called → Serving → Completed), with timestamps.
- Actions: **Leave queue** (confirm dialog), "I'm running late" (if the business enables a grace extension), Share tracker link (public token), Directions, Call business.
- State variants: Waiting, Almost there (≤ 2 ahead; amber tint), **Called** (accent pulse, countdown for "please arrive within N minutes" if configured), Serving, Completed (thank-you with review prompt), Cancelled, Skipped, No-show (explanation + "Rejoin" if allowed).
- Connection indicator and automatic resync after reconnect.
- Document title and favicon badge reflect state ("#3 ahead — Que").

### 10.7 Booking Flow (`/app/b/:slug/book`)

Stepper: Service → Staff (optional "Any available") → Date & Time → Details → Confirm.
- Date strip (horizontal days, disabled for closed/holiday/full), time slot grid grouped by morning/afternoon/evening, shown in the **business's time zone** with a label and the user's local equivalent if different.
- Slot hold: when the user selects a slot, the server places a short soft hold (e.g., 5 minutes) with a visible countdown to prevent races; if the hold expires the UI offers to re-pick.
- Confirmation screen with animated checkmark, calendar-file (.ics) download, and links to manage the booking.
- If the slot becomes unavailable at submit: friendly error and next best slots suggested.

### 10.8 My Tickets / My Bookings / Favorites / Notifications / Profile

- **My Tickets:** Active ticket pinned at the top; history list with filters (status, date) and pagination.
- **My Bookings:** Upcoming and past tabs; cards with status; actions per policy (reschedule/cancel windows shown clearly, disabled with a reason when outside the window).
- **Favorites:** Grid of businesses with live status chips; remove with undo toast.
- **Notifications:** Grouped by day; unread dot; mark read/all read; deep links to tickets/bookings; preference shortcut.
- **Profile:** Name, phone, avatar upload, language placeholder, timezone, notification preferences (per type × per channel matrix), sound/vibration opt-in, theme, reduced motion, change password, active sessions list with "Sign out other devices", delete account (with confirmation and data-retention explanation).

### 10.9 Business Onboarding (`/biz/onboarding`)

Wizard (animated step transitions, progress bar, autosave draft):
1. Choose: **Register new** or **Claim existing** (search a public listing or Que business).
2. Basics: name, category, description, contact, address (autocomplete + map pin), time zone (auto-detected, editable).
3. Hours: weekly editor with split shifts, copy-to-days, holiday dates.
4. Services: add one or more (name, duration, buffer, price optional, bookable?, queue-enabled?).
5. Queue setup: create the first queue (name, services, capacity, priority policy, grace period).
6. Verification: for claims — proof method (email-to-business-domain code, phone call code, or document upload reviewed by admin). Registered businesses start as `pending` until activated.
7. Success: celebratory animation and "Go to dashboard".

### 10.10 Business Overview (`/biz/:id`)

- Greeting, business status toggle (Open/Paused/Closed with confirmation).
- Live KPI cards (animated counters): waiting now, serving now, avg wait today, served today, upcoming appointments, no-show rate today.
- Live queues panel (each queue card with state, count, quick actions).
- Today's appointment timeline.
- Alerts: delayed queue, long waits, staff missing, unverified status, pending invitations.
- Quick actions: Add walk-in, Open/Pause queue, Create appointment, Invite staff.
- Command palette hints.

### 10.11 Queue Console (`/biz/:id/queues/:queueId`) — Core Operations Screen

**Layout (desktop):** three columns — left: waiting list; center: **Now Serving** panel with the primary **Call next** button; right: details/side panel for the selected entry. Mobile: tabbed views (Waiting, Now, History) with a persistent bottom action bar.

**Header:** Queue name, status controls (Open, Pause with optional reason shown to customers, Close with confirmation that explains how remaining tickets are handled), capacity indicator, connection indicator, "Add walk-in" button.

**Waiting list:** Each row shows ticket number, name (or "Walk-in"), service, source badge (Online / Walk-in / Appointment), wait time so far (live ticking), priority flag, notes icon. Supports search, filter by service/source, drag-to-reorder **only if the queue's priority policy allows manual reordering, and only with permission; every manual reorder is audited**. Overdue entries get an amber indicator.

**Now Serving panel:** Cards for entries in `called` and `serving`, with timers (time since called; service elapsed). Actions: Start service, Complete, Skip, No-show, Return to waiting (only from `called`, per policy), Add note. A "Recall" button re-notifies a called customer.

**Call next:** Server picks the next eligible entry by rules; the UI animates it into the Now Serving slot. If there is no eligible entry, the button shows a disabled "No one waiting" state. Keyboard shortcuts: N (call next), S (start), C (complete), K (skip), U (no-show), A (add walk-in), with a shortcuts help dialog.

**Add walk-in dialog:** Name (optional), phone (optional, for notifications), service, party size, priority flag, notes. Returns a ticket that can be printed (print-friendly ticket view) or shown as a QR code.

**Live behavior:** All actions persist first, then update everyone. Two staff acting simultaneously never double-call the same entry; the loser sees a friendly "Already handled by <name>" toast and the list refreshes.

**Right panel (selected entry):** Customer info (limited to what the staff need), history of the entry's status changes, notes, prediction vs actual wait.

**Empty queue:** Illustrated state with "Share your queue link / QR".

### 10.12 Queues List

Cards per queue with status, counts, today's served, average wait; actions: open, pause, close, duplicate, edit settings, archive. Create-queue dialog: name, services, date or "recurring daily" template, capacity, priority policy (FIFO, FIFO with priority flag, appointment-first), grace period, auto-close time, public join enabled, require login to join.

### 10.13 Appointments (Business)

- Views: Day, Week, Agenda list. Color by status or by staff. Drag-to-reschedule (validated server-side; shows conflict errors inline).
- Create appointment (for walk-in customers): choose customer (search existing or enter details), service, staff, time.
- Appointment drawer: details, status actions (Confirm, Check in, Complete, No-show, Cancel with reason), "Convert to queue entry" when check-in conversion is enabled.
- Filters: staff, service, status. Time-zone clearly displayed.
- Staff availability editor (weekly working hours, time off) in staff settings.

### 10.14 Services

Table + drawer editor: name, description, duration, buffer, price, assigned staff, bookable toggle, queue-enabled toggle, active toggle, reorder. Deactivating a service with future bookings/open entries warns and lists impacts.

### 10.15 Staff & Invitations

List of members (role, permissions, status, last active), invite dialog (email, role, permission checkboxes), pending invitations with resend/revoke, permission editor, revoke access (immediate, with confirmation), transfer ownership (owner only, with re-authentication).

### 10.16 Analytics (`/biz/:id/analytics`)

- Controls: date-range picker (presets: Today, 7d, 30d, This month, Custom), queue filter, service filter, staff filter (permission-gated), compare-to-previous toggle.
- KPI row: entries, served, average/median wait, average service duration, abandonment rate, cancellation rate, no-show rate, appointment completion/cancellation rate.
- Charts: demand by hour (heatmap by weekday × hour), entries over time (line), wait time distribution (histogram), outcomes breakdown (donut), service mix (bar), staff performance (table, permission-gated), prediction accuracy (predicted vs actual scatter or line, MAE).
- Suggestions card: cautious, evidence-based tips (e.g., "Mondays 10–12 are consistently busiest — consider an extra staff member") shown only when the minimum sample size is met; includes the sample size.
- Export CSV (respecting date range, filters and permissions).
- **States:** Loading skeleton charts, **empty state** ("No data yet — analytics appear after your first served customers"), insufficient-sample warnings ("Based on 6 entries — treat with caution"), error with retry. Never show placeholder or demo numbers as real metrics (demo data is only visible in demo mode, labeled; see Section 21.3).

### 10.17 Reviews

Customer: eligible only after a completed entry/appointment, one review per qualifying visit, rating 1–5 with optional comment, edit window. Business: list with filter, reply (public), flag for moderation. Admin: moderation queue.

### 10.18 Settings (Business)

Tabs: Profile (logo, cover, description, contact, address), Hours & Holidays, Booking Policy (lead time, max advance, cancellation window, reschedule window, buffer, auto-confirm vs manual confirm), Queue Defaults (grace period, capacity, no-show rule, duplicate policy), Notifications (templates for called/near-turn/delay/appointment reminders with variables, channel toggles, quiet hours), Public Page (slug, visibility), Danger Zone (close business, export data).

### 10.19 Audit Log

Filterable, paginated table: time, actor, action, entity, summary. Owner/manager only. Never shows secrets or sensitive PII.

### 10.20 Platform Admin

- **Overview:** Users, businesses, active queues, tickets today, error rates, notification failures, ML service health, job backlog.
- **Businesses:** Pending queue for review with claim evidence; approve, reject (reason), suspend, reactivate; every action audited and emailed to the owner.
- **Reports:** Flagged reviews and abuse reports.
- **Users:** Search, view limited info, deactivate/reactivate.

### 10.21 Global UI Elements

- **Notification bell** with unread count (animated badge), dropdown preview.
- **Command palette** (business/admin): jump to screens, actions like "Add walk-in".
- **Offline/Reconnecting banner**, **session-expired modal**, **global error boundary** with friendly retry, **animated 404**, **maintenance page**.
- **Cookie/consent notice** (only for non-essential cookies if any are introduced).
- **Printable/QR ticket view** for walk-ins and QR poster generator for businesses ("Scan to join our queue").

---

## 11. Functional Requirements

IDs are grouped by module. Each has acceptance criteria (AC).

### 11.1 Authentication & Accounts (AUTH)

| ID | Requirement | AC |
|----|-------------|-----|
| AUTH-1 | Register with name, email, password, account type | Duplicate normalized email rejected with generic-safe messaging; password policy enforced; verification email sent |
| AUTH-2 | Login/logout | Cookies set/cleared; refresh rotation works; revoked tokens rejected |
| AUTH-3 | Email verification | Token single-use, expiring; unverified users blocked from joining queues/claiming |
| AUTH-4 | Password reset | Token single-use, short expiry; all sessions revoked after reset |
| AUTH-5 | Session management | User can list and revoke sessions; password change revokes others |
| AUTH-6 | Rate limits & lockout | Login/register/reset/search rate-limited; incremental backoff after failures |
| AUTH-7 | Staff invitations | Tokenized invite, expiry, one-time use, role and permissions applied on acceptance |
| AUTH-8 | Account deactivation/deletion | Deactivated accounts cannot log in; sockets disconnected; deletion anonymizes personal data while preserving aggregate records |
| AUTH-9 | Optional Google sign-in | Behind a feature flag; hidden when not configured |

### 11.2 Business Management (BIZ)

| ID | Requirement | AC |
|----|-------------|-----|
| BIZ-1 | Register business | Creates `pending` business + owner membership; unique slug generated and editable |
| BIZ-2 | Claim listing | Claim creates a verification request; business is not owner-verified until approved |
| BIZ-3 | Profile, hours, holidays, time zone | Stored with an IANA time zone; hours support multiple shifts per day; holidays override hours |
| BIZ-4 | Services CRUD | Validation (duration > 0, buffer ≥ 0); deactivation impact warning |
| BIZ-5 | Memberships & permissions | Enforced server-side on every route and socket event |
| BIZ-6 | Business status | `pending/active/suspended/closed`; suspended businesses cannot accept new entries and public pages show a notice |
| BIZ-7 | Multi-business membership | A user can belong to multiple businesses; selector provided |

### 11.3 Queues (QUE)

| ID | Requirement | AC |
|----|-------------|-----|
| QUE-1 | Create/edit/open/pause/resume/close queue | Only permitted members; state changes broadcast and audited |
| QUE-2 | Join queue (online) | Server validates auth, queue status, service eligibility, capacity, duplicate policy; ticket number allocated atomically |
| QUE-3 | Walk-in entry | Staff create entries without a user account; optional phone for notifications |
| QUE-4 | Position calculation | Computed dynamically from eligible entries and ordering rules; never stored as permanent |
| QUE-5 | Lifecycle transitions | Only valid transitions accepted (Section 12.1); invalid → 409 with reason |
| QUE-6 | Call next | Server picks the next eligible entry; concurrent calls never select the same entry |
| QUE-7 | Customer leave/cancel | Allowed from `waiting` (and `called` per policy); audited; position recalculated |
| QUE-8 | Capacity & pause behavior | Capacity-full and paused queues reject new entries with clear reasons; existing entries retained |
| QUE-9 | Grace period & no-show | Called entry not arriving within the grace period can be marked no-show manually, or automatically if auto-no-show is enabled |
| QUE-10 | Idempotency | Repeated join submission with the same idempotency key returns the same ticket |
| QUE-11 | Queue history/audit | Every transition recorded with actor and timestamp |
| QUE-12 | Public tracker link | Optional read-only ticket token; reveals no other customer data |

### 11.4 Appointments (APT)

| ID | Requirement | AC |
|----|-------------|-----|
| APT-1 | Availability calculation | Based on business-local hours, holidays, staff availability, existing appointments, duration and buffers |
| APT-2 | Booking | Server rechecks availability at write time inside a transaction/atomic guard; conflicts rejected |
| APT-3 | Slot hold | Short-lived hold prevents races; expired holds release automatically |
| APT-4 | Reschedule/cancel | Respect policy windows; notifications sent; history kept |
| APT-5 | Status workflow | pending → confirmed → checked_in → completed; cancelled/no_show; valid transitions only |
| APT-6 | Check-in → queue | If enabled, check-in creates/link a queue entry with source `appointment` and appropriate priority |
| APT-7 | Reminders | Configurable reminders (e.g., 24h and 1h) via preferred channels, idempotent |
| APT-8 | Time zones | Stored in UTC, displayed in business IANA zone; DST transitions handled correctly |

### 11.5 Discovery (DIS)

| ID | Requirement | AC |
|----|-------------|-----|
| DIS-1 | Search Que businesses | By name, category, service, location; filters and sorting work |
| DIS-2 | Provider listings | Via adapter; failures degrade gracefully |
| DIS-3 | Merge/dedupe | Retain source and registration status; provider IDs never reused as Que IDs |
| DIS-4 | Labeling | "On Que" vs "Not on Que yet" always visible; no queue UI on unregistered listings |
| DIS-5 | Favorites | Add/remove, listed with live status |
| DIS-6 | Invite/request to join | Records a request (rate-limited, deduped per user+listing) and optionally emails the business contact if known |
| DIS-7 | Attribution & retention | Provider attribution displayed; only permitted fields cached with TTL |

### 11.6 Notifications (NOT)

| ID | Requirement | AC |
|----|-------------|-----|
| NOT-1 | In-app notifications | Persisted; real-time delivery; unread count; mark read |
| NOT-2 | Email notifications | Templated; sent via job; retries with backoff; failure recorded but never rolls back business transaction |
| NOT-3 | Preferences | Per type × channel; respected on send; quiet hours honored except for time-critical "called" |
| NOT-4 | Idempotency | An `idempotencyKey` prevents duplicates for the same event/recipient/channel |
| NOT-5 | Event triggers | See matrix in Section 17 |
| NOT-6 | Optional SMS/WhatsApp | Behind adapters and consent flags; hidden unless configured |

### 11.7 Real-Time (RT)

| ID | Requirement | AC |
|----|-------------|-----|
| RT-1 | Authenticated sockets | Unauthenticated sockets can subscribe only to explicitly public room types (public business status) |
| RT-2 | Room authorization | Joining a queue/business room verifies membership or ticket ownership |
| RT-3 | Tenant isolation | A client can never receive another tenant's private data |
| RT-4 | Ordering & duplicates | Events carry a monotonically increasing per-queue version; clients ignore stale/out-of-order events |
| RT-5 | Reconnect & resync | After reconnect the client refetches full state and reconciles |
| RT-6 | Scale readiness | Redis adapter used when multiple instances are configured |

### 11.8 Analytics (ANA)

| ID | Requirement | AC |
|----|-------------|-----|
| ANA-1 | Metrics computed from persisted records | Formulas in Section 18 implemented and unit-tested |
| ANA-2 | Filters | Date range (business time zone), queue, service, staff |
| ANA-3 | Small-sample safeguards | Warn under minimum sample thresholds; never display misleading precision |
| ANA-4 | CSV export | Only permitted data; respects filters; streamed for large sets |
| ANA-5 | Empty/error/loading states | All present on every chart |

### 11.9 ML/Prediction (PRED)

See Section 16.

### 11.10 Reviews (REV)

Eligibility only after completed visit; one per qualifying visit; moderation statuses `published/hidden/flagged`; business public replies; abuse reporting; average rating computed server-side and cached.

### 11.11 Admin (ADM)

Business review/approve/reject/suspend/reactivate; audit trail; platform summaries; flagged content moderation; user deactivation. All admin actions audited and notify affected parties.

---

## 12. Business Rules (Detailed)

### 12.1 Queue Entry State Machine

| From | To | Who | Conditions |
|------|----|-----|-----------|
| (none) | waiting | Customer / Staff | Queue open, capacity available, not duplicate |
| waiting | called | Staff (Call next/Call specific) | Entry eligible; sets `calledAt`; starts grace timer |
| waiting | cancelled | Customer / Staff | Always allowed |
| waiting | skipped | Staff | Reason required; entry remains recoverable per policy |
| called | serving | Staff | Sets `serviceStartedAt` |
| called | waiting | Staff | "Return to waiting" (policy-controlled; re-enters at its original priority/time or at the end, per queue policy) |
| called | no_show | Staff / Auto | After grace period |
| called | cancelled | Customer / Staff | Allowed |
| serving | completed | Staff | Sets `completedAt` |
| skipped | waiting | Staff | Authorized, audited recovery |
| any final state | any other | Admin-style correction | Only via an authorized, audited correction workflow (owner/manager); never casual |

Final states: completed, cancelled, no_show (skipped may be recoverable). Invalid transitions return a conflict error with a human-readable reason.

### 12.2 Ordering and Priority

Order is determined by the queue's `priorityPolicy`:
- **FIFO:** by `joinedAt` then `sequenceNumber`.
- **FIFO + priority flag:** priority entries first (staff-set only; customers cannot set priority), then FIFO.
- **Appointment-first:** checked-in appointments are ordered by scheduled time ahead of walk-ins within their window; others FIFO.
Skipped-then-recovered entries re-enter per a documented policy (default: original position by `joinedAt`).

### 12.3 Ticket Numbers

Atomic per-queue counter. Display format is a prefix derived from the queue/service (e.g., a letter) plus a zero-padded number; resets daily per queue date or continues per queue settings. Numbers are never reused within a queue date.

### 12.4 Duplicate Policy

Configurable per queue: one active entry per user per queue (default), or per business. A partial uniqueness guard prevents concurrent double-joins. Guests/walk-ins are not constrained by user ID but may be deduplicated by phone if provided.

### 12.5 Capacity and Closure

When closing a queue, staff choose: let remaining entries finish (no new joins), or cancel all remaining with an automatic notification. Auto-close time optionally closes the queue to new entries.

### 12.6 Grace Period and No-Show

Default 5 minutes (configurable). The customer ticket page shows a countdown after being called. Auto-no-show (optional) marks the entry and notifies the customer with rejoin options if allowed.

### 12.7 Appointments Slot Calculation

1. Start from business-local weekly hours for the date; subtract holidays.
2. Intersect with the staff member's working hours/time off (or union across eligible staff for "any").
3. Remove existing appointments including buffers and active slot holds.
4. Respect minimum lead time and maximum advance booking.
5. Generate slots at the configured granularity (default 15 minutes) that fit duration + buffer.
6. Return slots in UTC with the business time zone; the UI formats for display.
7. At booking time, recheck inside a guarded operation; reject if stale.

### 12.8 Policies

Cancellation window (e.g., no free cancellation within X hours), reschedule limits, no-show tracking per customer (visible to business; repeated no-shows MAY restrict online booking per business policy), manual vs auto confirmation.

### 12.9 Audit Requirements

Audit: logins (security events), role changes, queue state changes by staff, manual reorders, corrections, business status changes, admin actions, exports. Metadata limited to non-sensitive fields.

---

## 13. Data Model

All entities have `_id`, `createdAt`, `updatedAt`. All timestamps are UTC. Business-scoped entities carry `businessId` and every query MUST filter by it.

| Entity | Key fields | Notes |
|--------|-----------|-------|
| **User** | name, normalized unique email, passwordHash, phone?, globalRole (customer/business_owner/admin), avatarUrl?, isEmailVerified, isActive, notificationPreferences, timezone?, locale?, uiPrefs? | Unique index on email |
| **RefreshSession** | userId, tokenHash, deviceInfo, ip (policy-limited), expiresAt, revokedAt? | Enables session list/revoke |
| **VerificationToken / ResetToken / Invitation** | purpose, userId or email, tokenHash, expiresAt, usedAt?, businessId?, role?, permissions? | Single-use, hashed |
| **Business** | name, unique slug, description, category, ownerId, contactEmail, phone, address+coordinates, timezone, openingHours, holidayDates, status, settings (queue defaults, booking policy, notification templates), logo/cover, ratingAverage/Count, verification state | Geospatial index if location search needs it |
| **BusinessMembership** | businessId, userId, role, permissions[], status (invited/active/revoked), invitedBy, joinedAt | Unique {businessId,userId} |
| **StaffAvailability** | businessId, staffUserId, weekly hours, time-off ranges | |
| **Service** | businessId, name, description, durationMinutes, bufferMinutes, price?, staffIds[], isBookable, isQueueEnabled, isActive, sortOrder | |
| **Queue** | businessId, name, serviceIds[], status (draft/open/paused/closed), queueDate, capacity?, nextSequenceNumber, averageServiceMinutes?, priorityPolicy, gracePeriodMinutes, settings, version (for event ordering), createdBy | Atomic counter |
| **QueueEntry** | queueId, businessId, userId?, guestName?, guestPhone?, serviceId, ticketNumber, sequenceNumber, source (online/walk_in/appointment), status, priority, partySize, joinedAt, calledAt, serviceStartedAt, completedAt, cancelledAt, noShowAt, estimatedWaitMinutes?, predictionUpdatedAt?, staffNotes?, publicToken?, idempotencyKey | Partial unique index for active-entry rule |
| **Appointment** | businessId, userId, serviceId, staffId?, startAt, endAt (UTC), status, queueEntryId?, notes, cancellationReason?, holdExpiresAt? | Conflict guard |
| **SlotHold** | businessId, serviceId, staffId?, startAt, endAt, userId, expiresAt | TTL index |
| **Notification** | userId, businessId?, type, title, message, channel, status (pending/sent/failed/read), referenceType, referenceId, idempotencyKey, attempts, lastError?, sentAt, readAt | Unique idempotency |
| **Review** | businessId, userId, rating, comment, appointmentId?/queueEntryId?, moderationStatus, businessReply? | Duplicate rule |
| **Favorite** | userId, businessId | Unique pair |
| **JoinRequest** (invite/request to join) | userId, providerPlaceId, placeName, status | Dedup per user+place |
| **ClaimRequest** | businessId, userId, method, evidence, status, reviewedBy | |
| **AuditLog** | actorUserId, businessId?, action, entityType, entityId, metadata (non-sensitive), createdAt | Append-only |
| **PredictionLog** | queueEntryId, businessId, modelVersion, inputFeatures (non-PII), predictedWaitMinutes, actualWaitMinutes?, predictedAt, evaluatedAt?, source (model/baseline) | |
| **PlaceCache** | provider, providerPlaceId, permitted fields, fetchedAt, expiresAt | TTL, only permitted fields |
| **IdempotencyRecord** | key, scope, responseRef, expiresAt | |

**Rules:** unique indexes for uniqueness guarantees; compound indexes for queue/status/order queries and customer/business history; TTL indexes for holds, tokens, place cache and idempotency records; soft-delete where history matters; retention policy documented.

---

## 14. REST API Specification

Base path `/api/v1`. JSON. Consistent envelope for errors: machine code, human message, field errors (if any), request ID. Pagination via cursor or page/limit with total count where practical. All mutating requests require CSRF header and, where retry-prone, an `Idempotency-Key` header.

### 14.1 Endpoint Catalogue

| Area | Method & Path | Auth | Purpose |
|------|---------------|------|---------|
| Auth | POST `/auth/register` | none | Register |
| | POST `/auth/login` | none | Login |
| | POST `/auth/logout` | user | Logout |
| | POST `/auth/refresh` | cookie | Rotate tokens |
| | POST `/auth/verify-email` | none | Verify |
| | POST `/auth/resend-verification` | user | Resend |
| | POST `/auth/forgot-password`, `/auth/reset-password` | none | Recovery |
| | GET/DELETE `/auth/sessions[/:id]` | user | Sessions |
| Users | GET/PATCH `/users/me` | user | Profile & prefs |
| | POST `/users/me/avatar`, `/users/me/change-password`, DELETE `/users/me` | user | Account |
| Discovery | GET `/businesses/search` | optional | Hybrid search |
| | GET `/places/:providerPlaceId` | optional | Public listing details |
| | POST `/join-requests` | user | Invite/request to join |
| Business | POST `/businesses` | user | Register |
| | POST `/businesses/:id/claim` | user | Claim |
| | GET `/businesses/by-slug/:slug` | optional | Public profile |
| | GET/PATCH `/businesses/:businessId` | member | Details/update |
| | GET/PUT `/businesses/:businessId/hours`, `/holidays` | member | Hours |
| Services | GET `/businesses/:businessId/services` | optional (active only) | List |
| | POST/PATCH/DELETE `/businesses/:businessId/services[/:id]` | permission | Manage |
| Members | GET/POST/PATCH/DELETE `/businesses/:businessId/members[/:id]` | permission | Staff management |
| | POST `/invitations/:token/accept` | user | Accept invite |
| Queues | GET/POST `/businesses/:businessId/queues` | member | List/create |
| | GET/PATCH `/queues/:queueId` | member / public summary | Detail/update |
| | POST `/queues/:queueId/{open|pause|resume|close}` | permission | State |
| | GET `/queues/:queueId/entries` | member | Waiting list/history (paged) |
| | POST `/queues/:queueId/entries` | user or staff | Join / add walk-in |
| | POST `/queues/:queueId/call-next` | permission | Call next |
| | PATCH `/queue-entries/:entryId/status` | permission or owner (limited) | Transition |
| | POST `/queue-entries/:entryId/{recall|note|priority|reorder}` | permission | Staff actions |
| | GET `/me/queue-entries` | user | My tickets |
| | GET `/queue-entries/:entryId` | owner/member | Ticket detail |
| | GET `/tickets/public/:token` | none | Public tracker |
| Appointments | GET `/businesses/:businessId/availability` | optional | Slots |
| | POST `/slot-holds`, DELETE `/slot-holds/:id` | user | Hold |
| | POST `/appointments` | user/staff | Book |
| | PATCH `/appointments/:id` | owner/member | Reschedule |
| | POST `/appointments/:id/{cancel|check-in|complete|no-show|confirm}` | per rules | Status |
| | GET `/me/appointments`, GET `/businesses/:businessId/appointments` | user/member | Lists |
| | GET `/appointments/:id/calendar.ics` | owner | ICS file |
| Notifications | GET `/me/notifications`, POST `/me/notifications/read` | user | Center |
| Favorites | GET/POST/DELETE `/me/favorites[/:businessId]` | user | Saved |
| Reviews | GET `/businesses/:businessId/reviews`, POST (eligible), PATCH reply/moderation | mixed | Reviews |
| Analytics | GET `/businesses/:businessId/analytics/{summary|timeseries|demand|outcomes|services|staff|predictions}` | permission | Metrics |
| | GET `/businesses/:businessId/analytics/export.csv` | permission | Export |
| Audit | GET `/businesses/:businessId/audit` | owner/manager | Audit |
| Admin | `/admin/...` businesses, claims, reports, users, audit, health | admin | Platform |
| System | GET `/health`, `/ready` | none | Health checks |

### 14.2 Cross-Cutting API Requirements

Validate path/query/body with Zod; strip unknown fields (prevent mass assignment); consistent error codes (validation, unauthenticated, forbidden, not_found, conflict, rate_limited, server_error); never leak stack traces; paginate list endpoints; sort/filter whitelist; rate-limit sensitive routes; documented in OpenAPI with examples.

---

## 15. Real-Time (Socket.IO) Specification

**Authentication:** handshake with the session cookie/JWT. Guests may join only public business-status rooms.

**Rooms:**
| Room | Who can join | Content |
|------|--------------|---------|
| `business:{id}:ops` | Active members with queue permissions | Full operational events for that business |
| `queue:{id}:ops` | Same | Entries, transitions, counts |
| `queue:{id}:public` | Anyone | Aggregate only: status, people-ahead count, estimated wait |
| `ticket:{entryId}` | The ticket owner (or holder of a valid public token) | That ticket's personal updates |
| `user:{id}` | The user | Notifications, appointment changes |

**Events (server → client):** `queue:updated`, `queue:entry:created`, `queue:entry:called`, `queue:entry:serving`, `queue:entry:completed`, `queue:entry:status`, `queue:status:changed`, `appointment:updated`, `notification:new`, `presence:staff` (optional), `system:maintenance`.
**Client → server:** `queue:join`, `queue:leave` (subscription requests), `ticket:subscribe`, `ping` (heartbeat).

**Payload contract:** include event type, entity IDs, new status, queue `version`, server timestamp, and only fields the recipient is authorized to see. Public rooms never include names or contact data. Define exact schemas in `docs/SOCKET_EVENTS.md`.

**Reliability:** persist before emit; per-queue version for ordering; on gap or reconnect, client calls the API to fetch full state; server acknowledges subscription with current snapshot; heartbeat detects stale connections; revoked members are removed from rooms immediately.

---

## 16. Wait-Time Estimation and the ML Service

### 16.1 Estimation Pipeline (Node)

1. Trigger: entry joins/leaves, status changes, or the customer requests a refresh.
2. Gather context: eligible entries ahead, queue/service category, day of week, time of day, recent service durations, current service progress (if reliable). **No PII.**
3. If the business has **insufficient history** (below configured minimum completed entries per queue/service, default 30) → use the **baseline estimator**: people ahead × recent median service duration (or the service's configured duration if no history), and mark `source = baseline`.
4. Otherwise call the ML service with a short timeout; on failure, fall back to baseline.
5. Store/cache the result on the entry (`estimatedWaitMinutes`, `predictionUpdatedAt`) and a `PredictionLog`.
6. UI shows a rounded estimate with a label and "updated" time; if neither baseline nor model is justified (e.g., zero history and no configured duration) the UI shows "Estimate unavailable".
7. On completion, compute actual wait, update the log for evaluation.

### 16.2 ML Service (FastAPI)

- Endpoints: health, model info (version, trained-at, metrics), predict (validated input → estimate, optional interval, model version).
- Input validation with strict schema; out-of-range values rejected or clamped with a flag.
- Missing model artifact → service reports "no model"; Node uses baseline.
- Never mutates queue data; never decides order or eligibility.
- Service-to-service authentication (shared secret/token) and network restriction.

### 16.3 Training and Evaluation

- Dataset prepared from completed queue records with privacy controls (no names, phones or emails).
- Time-based split (train/validation/test) to avoid leakage.
- Establish a baseline first; models (e.g., regularized linear regression, gradient boosting) must beat the baseline on held-out MAE/RMSE to be promoted.
- Artifacts versioned and stored with metrics; prediction history tracked; drift monitored (error trend); controlled retraining via a documented command/job, not automatic silent swaps.
- Provide a **synthetic data generator for development/tests only** clearly labeled as synthetic; models trained on it are flagged "dev model" and never presented as production-grade.

### 16.4 Presentation Rules

Show "about N min" rounded to sensible steps (nearest minute under 10, nearest 5 above); show a range when interval is available; avoid false precision; always label as estimate.

---

## 17. Notification Matrix

| Event | Recipient | In-app | Email | SMS (optional) |
|-------|-----------|:------:|:-----:|:--------------:|
| Joined queue (ticket issued) | Customer | ✔ | ✔ (optional pref) | |
| Position changed significantly / near turn (≤ N ahead, configurable) | Customer | ✔ | ✔ | ✔ |
| Called | Customer | ✔ | ✔ | ✔ |
| Delay announced by business | Customers in queue | ✔ | ✔ | |
| Skipped / No-show | Customer | ✔ | ✔ | |
| Queue closed/cancelled by business | Affected customers | ✔ | ✔ | |
| Appointment confirmed/changed/cancelled | Customer & staff | ✔ | ✔ | |
| Appointment reminder (24h, 1h) | Customer | ✔ | ✔ | ✔ |
| Staff invitation | Invitee | | ✔ | |
| Claim decision / business status change | Owner | ✔ | ✔ | |
| Review received | Business | ✔ | optional | |
| Security events (new login, password change) | User | ✔ | ✔ | |

Templates: editable per business for customer-facing messages, with variables (customer name, ticket number, business name, ETA). All sends are idempotent and logged; failures retried with exponential backoff up to a limit and then marked failed (visible in admin monitoring).

---

## 18. Analytics Definitions

All metrics are computed in the business time zone for the selected date range from persisted records.

| Metric | Definition |
|--------|-----------|
| Entries | Count of entries created in range |
| Served | Entries with status completed |
| Wait time | `calledAt − joinedAt` for entries that were called; average and median reported, median preferred for skewed data |
| Service duration | `completedAt − serviceStartedAt` for completed entries |
| Abandonment rate | Entries cancelled by customer while waiting ÷ entries |
| Cancellation rate | Cancelled (any actor) ÷ entries |
| No-show rate | no_show ÷ entries that were called |
| Appointment completion rate | completed ÷ (confirmed + checked_in + completed + no_show + cancelled) |
| Appointment cancellation rate | cancelled ÷ total scheduled in range |
| Demand by hour/day | Entry + appointment starts bucketed by business-local hour and weekday |
| Prediction accuracy | MAE and bias between `estimatedWaitMinutes` at join and actual wait, split by source (model/baseline) |

**Minimum sample thresholds:** show a caution badge under 20 observations; hide suggestions under 50. Document each formula in `docs/ANALYTICS.md` and cover with unit tests. CSV exports mirror the displayed metrics plus raw rows the user is permitted to see, with ISO timestamps and time zone column.

---

## 19. Security, Privacy and Compliance

1. **Passwords:** Argon2id with sensible cost parameters; breached/weak password rejection; no plaintext anywhere.
2. **Sessions:** HTTP-only, Secure, SameSite cookies; refresh rotation with reuse detection (reuse revokes the session family); CSRF protection on mutating requests; logout invalidates server-side.
3. **Authorization:** Central middleware for authentication and permission checks; tenant filter on every business-scoped query; tested cross-tenant access attempts.
4. **Input safety:** Zod validation, output encoding, file upload type/size limits with content sniffing, image re-encoding, storage in private buckets/folders with signed access.
5. **Transport & headers:** HTTPS only in production, HSTS, strict CORS to known origins, security headers (CSP with no inline scripts where feasible, frame protection, content-type sniffing protection, referrer policy).
6. **Abuse controls:** Rate limits (login, register, reset, search, join), per-user and per-IP; queue-join cooldown to prevent spam; captcha hook available behind a feature flag.
7. **Secrets:** Environment-based, validated at startup (fail fast with clear errors); `.env` never committed; `.env.example` complete.
8. **Logging:** Structured logs, request IDs, no passwords/tokens/PII in logs; audit logs append-only.
9. **Privacy:** Data minimization; ML receives no PII; provider data retained only as terms allow; users can export and delete their data; retention schedule for old queue entries (e.g., anonymize after a configurable period while preserving aggregates).
10. **Compliance posture:** Consent captured for SMS/WhatsApp; terms and privacy pages included; provider attribution rules followed.
11. **Dependency hygiene:** Lockfiles, automated vulnerability scanning in CI.
12. **Resilience:** Health/readiness checks; graceful shutdown; timeouts and circuit breaking for ML and providers; backups and tested restore documented.

---

## 20. Non-Functional Requirements

**Performance:** API p95 < 300 ms for common reads, < 500 ms for writes (excluding third-party calls); code-split routes; images lazy-loaded with blur/skeleton placeholders; initial JS for the landing page < 200 KB gzipped target; Core Web Vitals "good".
**Reliability:** Concurrency-safe ticketing and booking verified by automated parallel tests; idempotent retries; graceful degradation when ML, Redis or places provider is unavailable.
**Accessibility:** WCAG 2.2 AA — keyboard operation for every flow, visible focus rings, logical focus management in dialogs/sheets, ARIA live regions for queue updates (polite for position changes, assertive for "called"), labels and error associations on forms, sufficient contrast in both themes, touch targets ≥ 44 px, reduced-motion support.
**Responsiveness:** Verified at 360, 390, 768, 1024, 1280, 1536 px widths; no horizontal scroll; safe-area insets on mobile.
**Internationalization readiness:** All user-visible strings through a translation layer; locale-aware date/number formatting; RTL-safe layout utilities; English shipped.
**Browser support:** Latest two versions of Chrome, Edge, Firefox, Safari (desktop and mobile).
**Observability:** Request logs, error tracking hook, metrics for queue operations, job backlog and socket connections, admin health view.

---

## 21. Out-of-the-Box Experience (Adapters, Demo Mode, Seed Data)

### 21.1 Adapters

| Integration | Default (no keys) | Optional real provider |
|-------------|-------------------|------------------------|
| Places/discovery | **Mock provider** serving a curated, clearly synthetic list of public-style listings across several categories and cities | A terms-compliant places API configured by environment variables |
| Email | Console transport + in-app **Dev Mailbox** page (dev only) | SMTP/transactional email provider |
| SMS/WhatsApp | Disabled (hidden in UI) | Provider adapter with consent flow |
| Jobs | In-process runner | Redis + BullMQ |
| File storage | Local disk (dev) | Object storage |
| Maps | OpenStreetMap tiles via Leaflet | Alternative tile provider |
| ML | Baseline estimator always available; optional ML service | ML service deployed separately |

Each adapter has a documented interface, a mock implementation, and contract tests so a real provider can be swapped in without touching feature code.

### 21.2 Required Dev Commands (Documented in README)

Install everything; seed demo data; run all services together with one command; run unit/integration/e2e tests; lint/format; run the ML service; train a dev model from synthetic data.

### 21.3 Demo Mode and Seed Data

- A seed script creates: one platform admin, two demo business owners with active businesses (e.g., a clinic and a salon) across different time zones, several staff, services, queues in varied states, sample customers, tickets in all statuses, appointments, reviews, favorites and enough historical completed entries to demonstrate analytics and prediction.
- Seeded records carry a `isDemo` flag. When any demo record is displayed, a small persistent **"Demo data"** badge is shown on that surface. Analytics computed from demo records show an "Includes demo data" notice. A one-click "Clear demo data" is available to admins.
- Demo login credentials are printed by the seed script and listed only in developer docs, never shown in the production UI.
- A **demo simulator** (dev toggle) can generate live queue activity (customers joining, staff progress) so real-time animations can be reviewed without manual effort.

---

## 22. Testing and Acceptance

### 22.1 Automated Tests

- **Unit:** state machine, ordering, ticket allocation, slot calculation (including DST and multi-timezone cases), analytics formulas, permission checks, estimator/baseline, notification idempotency, adapters (contract tests).
- **API integration (Supertest):** auth flows, cross-tenant isolation, queue lifecycle, concurrency (parallel joins produce unique tickets; parallel call-next never selects one entry twice; parallel bookings of one slot yield exactly one success), idempotent retries, rate limits, pagination and validation errors.
- **Socket tests:** unauthorized room join rejected, tenant isolation, event ordering/versioning, reconnect resync.
- **ML tests:** schema validation, missing model fallback, held-out metrics sanity.
- **Frontend unit/component:** forms and validation, ticket states, dot-line component, status pills, route guards, loading/empty/error rendering, reduced-motion behavior.
- **E2E (Playwright)** for these journeys:
  1. Visitor searches and sees registered vs unregistered labeling correctly.
  2. Customer registers, verifies email (via dev mailbox), joins an open queue, sees live updates.
  3. Staff calls next, starts and completes an entry; customer sees each change live.
  4. Customer books an appointment; a conflicting booking is rejected.
  5. Staff of business A cannot access business B (UI and API).
  6. Disconnect/reconnect restores current state.
  7. Owner onboards a business end to end and invites staff who accepts.
  8. Analytics page shows empty state for a new business and correct numbers after activity.
  9. Dark mode and reduced motion preferences persist and apply.
  10. Mobile viewport run of the customer ticket journey.
- **Accessibility:** automated axe checks in e2e on key pages; manual keyboard walkthrough checklist.
- **Visual regression** (recommended) for the design-system component gallery in light and dark.

### 22.2 Global Definition of Done (per feature)

Implements all its requirement IDs; loading/empty/error states present; responsive; keyboard accessible; works in both themes; animations respect reduced motion; server-side validation and authorization in place; tests written and passing; docs updated (API/DB/socket where contracts changed); no console errors or warnings in the browser.

### 22.3 Launch Checklist

Secrets configured and no secrets in Git; HTTPS/CORS/cookies verified; least-privilege DB credentials and indexes; tenant isolation and permissions tested; concurrency tests passing; socket authorization tested; notification retry/dedup tested; ML fallback tested; monitoring and backups enabled; recovery documented and tested; privacy/retention documented; provider terms reviewed; critical e2e tests passing; Lighthouse and axe budgets met.

---

## 23. Deployment and Configuration

**Targets:** Frontend on a static/edge host; Node API + Socket.IO on a Node host that supports persistent WebSocket connections; ML service on a Python host; MongoDB Atlas; optional Redis. Staging and production environments; CI builds, tests and deploys on merge; database migrations/index creation scripted; health checks wired to the host.

**Environment variables (names only; document each in `.env.example` with descriptions and safe defaults):**
- Client: API base URL, socket URL, map tile config, feature flags (Google sign-in, SMS).
- Server: environment, port, client origin(s), database URI, access/refresh token secrets and lifetimes, cookie domain and secure settings, CSRF secret, ML service URL and token, Redis URL (optional), email transport settings and from-address, places provider selection and key (optional), SMS provider selection and key (optional), storage settings, log level, demo-mode flag, rate-limit settings.
- ML service: environment, host, port, model path, service token.

Server MUST validate all variables at startup and exit with clear messages on invalid/missing required values. Frontend variables MUST never contain secrets.

---

## 24. Build Plan for the AI (Milestones with Definition of Done)

**M1 — Foundation**
Monorepo, tooling, lint/format, CI, env validation, DB connection, error handling, logging. Implement design tokens, themes, typography, a reusable component library and a **component gallery page** (dev-only) showing every component and state in both themes with motion demos.
*DoD:* gallery renders; contrast and keyboard checks pass; reduced motion works; CI green.

**M2 — Auth, Accounts, App Shell**
Register/login/logout/refresh/verify/reset, sessions, guards, dev mailbox, profile and preferences, app shells (customer, business, admin) with navigation, theme toggle, notification bell stub, animated 404/error pages, landing page (Section 10.1).
*DoD:* AUTH-1…AUTH-8 verified; landing page matches motion spec; e2e auth journey passes.

**M3 — Business Setup**
Onboarding wizard, business profile, hours/holidays, services, staff invitations, memberships and permissions, settings, audit log, admin business review.
*DoD:* BIZ-1…BIZ-7 verified; tenant-isolation tests pass.

**M4 — Core Queue**
Queue CRUD and states, join flow, walk-ins, atomic tickets, state machine, call next, customer ticket page (all states), Queue Console (all actions, shortcuts), public tracker, QR/print ticket.
*DoD:* QUE-1…QUE-12 verified; concurrency tests pass; ticket page and console animations match Section 8.3.

**M5 — Real-Time & Notifications**
Socket auth/rooms/events/versioning/resync, in-app notifications, email jobs with retries/idempotency, notification preferences, reconnect banner.
*DoD:* RT-1…RT-6, NOT-1…NOT-5 verified; socket security tests pass; live demo simulator works.

**M6 — Appointments**
Availability, slot holds, booking, reschedule/cancel, calendar views, check-in to queue, reminders, ICS.
*DoD:* APT-1…APT-8 verified; DST/multi-timezone tests pass; concurrent-booking test passes.

**M7 — Discovery**
Mock places provider + adapter contract, merge/dedupe, search page with map, filters, favorites, business public pages, claim and invite/request-to-join flows, attribution.
*DoD:* DIS-1…DIS-7 verified; labeling rules verified by e2e.

**M8 — Analytics, Reviews, ML**
Analytics endpoints and screens with all states, CSV export, reviews and moderation, baseline estimator, ML service with synthetic dev data, prediction logging and accuracy charts.
*DoD:* ANA-1…ANA-5, REV, PRED requirements verified; formulas unit-tested; fallbacks tested.

**M9 — Admin, Polish, Launch Readiness**
Admin dashboards, accessibility audit, performance budgets, PWA, i18n scaffolding verified, security review, full e2e suite, docs complete, deployment configs, final launch checklist.
*DoD:* Section 22.3 checklist all checked; final `docs/LAUNCH_READINESS_REPORT.md` produced honestly listing anything not completed.

### 24.1 Required Documentation Deliverables

`README.md` (setup and commands), `docs/PROJECT_BLUEPRINT.md`, `docs/DATABASE_SCHEMA.md`, `docs/API_DOCUMENTATION.md` (OpenAPI), `docs/SOCKET_EVENTS.md`, `docs/ML_MODEL_REPORT.md`, `docs/ANALYTICS.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md`, `docs/ASSUMPTIONS.md`, `docs/LAUNCH_READINESS_REPORT.md`.

---

## 25. Assumptions and Open Decisions

| # | Item | Default chosen |
|---|------|----------------|
| 1 | Real places provider | Mock by default; real provider must be evaluated for current pricing/terms before enabling |
| 2 | Ownership verification method | Email code to business-domain email, phone code, or admin-reviewed document; admin review is the fallback |
| 3 | Guest (no-account) joining | Disabled online by default; staff-created walk-ins have no account; per-queue option "allow guest join with phone" may be added later |
| 4 | Ticket number format | Letter prefix + 3-digit number, daily reset |
| 5 | Minimum history for ML | 30 completed entries per queue/service; otherwise baseline |
| 6 | Slot granularity / hold time | 15 minutes / 5 minutes |
| 7 | Default grace period | 5 minutes |
| 8 | Data retention | Entries anonymized after 24 months (configurable) |
| 9 | Licensing | None chosen; add a LICENSE before public distribution |
| 10 | Feature flags | Google sign-in, SMS/WhatsApp, captcha, auto no-show, manual reorder |

Any further ambiguity: pick the simplest safe behavior, record it in `docs/ASSUMPTIONS.md`, and continue.

---

## 26. Glossary

**Tenant:** one business and its data. **Ticket:** a queue entry shown to a customer. **Dot-line:** Que's signature animated queue visual. **Baseline estimator:** rule-based wait estimate using people ahead and typical service time. **Slot hold:** temporary reservation during booking. **Registered/Activated business:** verified Que business with enabled features. **Public listing:** provider-supplied business not on Que.
