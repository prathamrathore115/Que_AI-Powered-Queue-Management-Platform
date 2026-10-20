# Que — Assumptions & Architecture Decisions Log

This document records architectural, technical, and product assumptions made during the design and implementation of the Que platform, adhering to **PRD Section 0 (Rule 9)** and **Section 25**.

---

## 1. Product & Domain Assumptions (per PRD Section 25)

| # | Item | Decision / Assumption | Rationale |
|---|------|------------------------|-----------|
| **A-01** | **Places Provider** | Mock provider by default; Google Places adapter interface documented. | Zero-cost local development without third-party API keys. Terms-compliant provider can be swapped via `PLACES_PROVIDER` env variable. |
| **A-02** | **Ownership Verification** | Email code to business-domain email or admin review. | Safest default for v1 SaaS without telephony costs. Admin dashboard has manual approval fallback. |
| **A-03** | **Guest / Unauthenticated Queuing** | Disabled online by default; staff-created walk-ins require no account. | Prevents spam/bot attacks on public queues. Public ticket tracker via secure signed token link is enabled for guests. |
| **A-04** | **Ticket Number Format** | Letter prefix + 3-digit number (e.g., `A001`, `B042`), resetting daily per queue. | Simple for customers to remember and call out on audio/visual displays. Atomic counters in MongoDB prevent duplicate tickets. |
| **A-05** | **ML Minimum History Threshold** | 30 completed entries per service/queue before invoking the ML model. | Below 30 entries, sample size is too small; the baseline estimator (`peopleAhead × recentMedianDuration`) is statistically more reliable. |
| **A-06** | **Appointment Slot Granularity & Hold** | 15-minute slot grid; 5-minute hold timeout. | Standard commercial slot duration; 5-minute hold prevents indefinite hoarding while allowing adequate customer checkout time. |
| **A-07** | **Called Grace Period** | 5 minutes before markable as no-show. | Fair customer allowance to step up to the counter or service area. |
| **A-08** | **Data Retention** | Queue entries anonymized after 24 months. | GDPR/privacy compliance while preserving aggregate time-series analytics for historical reporting. |
| **A-09** | **Feature Flags** | Managed via environment variables (`FEATURE_GOOGLE_SIGNIN`, `FEATURE_SMS`, `FEATURE_CAPTCHA`, `FEATURE_AUTO_NOSHOW`, `FEATURE_MANUAL_REORDER`). | Keeps system testable with graceful degradation. |
| **A-10** | **Demo Mode & Seed Data** | All seeded records carry `isDemo: true` flag. | Clear visual indicator in UI; analytics can distinguish demo data; 1-click admin wipe available. |

---

## 2. Technology & Architecture Decisions

| Area | Decision | Details & Trade-offs |
|------|----------|----------------------|
| **Frontend Framework** | React 19 + Vite 8 | Ultra-fast HMR, modern JSX transformations, small bundle footprint. |
| **Styling & Design System** | Tailwind CSS v4 + Vanilla CSS Custom Properties | Semantic color tokens (`--primary`, `--background`, `--card`, `--success`, etc.) mapped to HSL values. Supports effortless dynamic theme switching and high-contrast accessibility. |
| **Design Aesthetics** | Custom Modern Dark/Light Design System | 60-30-10 color balance, Inter + JetBrains Mono typography, smooth glassmorphism, micro-animations, and full WCAG 2.2 AA contrast compliance. |
| **Accessible Primitives** | Radix UI (`@radix-ui/react-*`) | Unstyled, accessible primitives with keyboard navigation, ARIA attributes, and focus trap management. |
| **Animations** | Framer Motion | Spring physics for DotLine queue indicator, smooth page transitions, icon morphing for theme toggle. Full `prefers-reduced-motion` compliance. |
| **Backend Runtime** | Node.js (ES Modules) + Express 5 | Modern async error handling, modular routing, helmet security headers, rate limiting, and structured logging. |
| **Database** | MongoDB Atlas via Mongoose 8 | Document model fits multi-tenant hierarchical schema (business -> queues -> entries -> appointments). Atomic `$inc` for ticket sequence generation. |
| **Validation** | Zod (Shared across Client & Server) | Single source of truth for entity validation, eliminating drift between API contracts and UI forms. |
| **Authentication** | JWT with HTTP-only Cookies + CSRF Protection | Short-lived access token (15m), rotating refresh token (7d) in secure HTTP-only cookies with family reuse detection. |
| **Real-Time Layer** | Socket.IO | Room-based subscriptions (`business:{id}:ops`, `queue:{id}:public`, `ticket:{entryId}`) with JWT handshake validation. |
| **Job Queue** | In-process runner (default) / BullMQ + Redis (optional) | Works out of the box with zero external dependencies; Redis is an optional drop-in upgrade. |

---

## 3. Milestone 1 (Foundation) Implementation Notes

1. **Design Tokens**: Standardized in `client/src/index.css` with 100% tokenized colors, shadows, border radiuses, and animation timings.
2. **Component Library**: 18 reusable components created under `client/src/components/ui/` with full interactive states (default, hover, focus, disabled, error).
3. **DotLine Component**: Signature queue visualization with Framer Motion spring physics, overflow badge, and service point indicator.
4. **Theme System**: Implemented in `client/src/hooks/useTheme.jsx` supporting light, dark, and system preference detection with reduced motion toggling.
5. **Component Gallery**: Comprehensive dev-only showroom at `/dev/gallery` demonstrating every component across light and dark modes with interactive playground controls.
6. **Server Foundation**: Express 5 app with security headers (Helmet), CORS, JSON body parser, request ID middleware, Winston/Morgan logger, and MongoDB Mongoose connection manager.
