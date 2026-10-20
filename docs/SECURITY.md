# Que Platform: Security Architecture & Threat Model

This document outlines the security architecture, cryptographic design, multi-tenant isolation guarantees, and operational procedures implemented in the Que platform.

---

## 1. Threat Model & Attack Surface

The Que platform provides multi-tenant virtual queuing and appointment booking across physical counters, digital kiosks, public TV displays, and customer mobile devices. The key threat vectors analyzed include:

| Threat Vector | Mitigation Strategy |
|---|---|
| **Credential Stuffing & Brute Force** | Argon2id password hashing with high memory cost; IP & account-level sliding window rate limits. |
| **Token Theft / Session Hijacking** | Short-lived Access Tokens (15m), HttpOnly SameSite cookies, Refresh Token rotation with replay revocation. |
| **Cross-Tenant Data Leakage** | Strict multi-tenant isolation enforced at the database layer; business query filters enforced in all service methods. |
| **Queue Flooding / DoS** | Rate limits on ticket generation; active ticket caps per user/IP; CAPTCHA-ready hook points for high-volume queues. |
| **Unauthorized Queue Manipulation** | Role-Based Access Control (RBAC) enforced per endpoint; counter assignment verified against staff business affiliation. |
| **Display / Tracker Eavesdropping** | Public TV displays mask customer PII (ticket numbers and first name/counter only); trackers use unguessable cryptographic tokens (`trk_<hex>`). |
| **NoSQL & Parameter Injection** | Mongoose schema validation with strict casting; express body parser size limits (2MB). |

---

## 2. Authentication & Session Management

### 2.1 Cryptographic Password Hashing
All user passwords are encrypted using **Argon2id** (the state-of-the-art memory-hard winner of the Password Hashing Competition):
- **Algorithm**: `argon2id` (resistant to both GPU brute-force and side-channel timing attacks)
- **Memory Cost**: `65,536 KiB` (64 MB per hash evaluation)
- **Time Cost**: `3 iterations`
- **Parallelism**: `4 threads`

### 2.2 JWT & Token Lifecycle
Que uses an asymmetrical token pair architecture:

1. **Access Token**:
   - **Lifetime**: 15 minutes (`ACCESS_TOKEN_LIFETIME = '15m'`)
   - **Payload**: `userId`, `role`, `email`, `businessId`
   - **Signing**: HMAC SHA-256 (`JWT_ACCESS_SECRET`)
   - **Delivery**: Set via `que_access_token` cookie or Bearer HTTP Authorization header.

2. **Refresh Token & Family Rotation**:
   - **Lifetime**: 7 days (`REFRESH_TOKEN_LIFETIME = '7d'`)
   - **Storage**: The plain refresh token is returned in a strict `que_refresh_token` HTTP-only cookie.
   - **Database Persistence**: Only the SHA-256 hash of the refresh token is stored in the `RefreshSession` collection.
   - **Rotation**: On every refresh, the old token is invalidated and a new pair is issued.
   - **Replay Attack Detection**: If a revoked or already-used refresh token is presented, the entire family of sessions for that user is immediately purged, forcing re-authentication.

### 2.3 Cookie Security Configuration
All session cookies are configured with defense-in-depth flags:
```javascript
{
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/',
}
```

---

## 3. Role-Based Access Control (RBAC) & Tenant Isolation

Que enforces strict role separation across four hierarchical tiers:

```
┌─────────────────────────────────────────────────────────────┐
│                    Global Admin (admin)                     │
│  - Platform Health, Business Suspension, Global Audit Logs  │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    Business Manager (manager)                │
│  - Configure Queues/Services, Staff Mgmt, Analytics, Export │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    Counter Operator (staff)                  │
│  - Call Next, Serve, Complete, Transfer, Recall Tickets     │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    Customer / Guest (customer)              │
│  - Join Queue, View Public Tracker, Book Appointments       │
└─────────────────────────────────────────────────────────────┘
```

### 3.1 Tenant Isolation Guarantees
- **Data Partitioning**: Every queue, counter, appointment, service, ticket entry, prediction log, and review is bound to a `businessId`.
- **Service Layer Enforcement**: Every database query in `server/src/modules/*` includes `{ businessId, isActive: true }`. Staff members are never permitted to query across tenant boundaries.
- **Admin Verification**: Platform-level administrative endpoints (`/api/v1/admin/*`) require `authorizeRoles('admin')`.

---

## 4. HTTP & Network Hardening

### 4.1 Security Headers (Helmet)
The Express HTTP engine applies security headers via `helmet`:
- **Content-Security-Policy (CSP)**: Enabled in production to prevent script injection.
- **HSTS (HTTP Strict Transport Security)**: Forces TLS transport for all subdomains (`max-age=31536000`).
- **X-Frame-Options**: `DENY` (prevents clickjacking attacks).
- **X-Content-Type-Options**: `nosniff`.
- **Referrer-Policy**: `strict-origin-when-cross-origin`.

### 4.2 Cross-Origin Resource Sharing (CORS)
- Origin is strictly matched against the configured `CLIENT_ORIGIN` whitelist.
- Wildcards (`*`) are disallowed when `credentials: true` is enabled.
- Permitted HTTP methods: `GET, POST, PATCH, PUT, DELETE, OPTIONS`.
- Whitelisted headers: `Content-Type, Authorization, X-CSRF-Token, X-Request-Id, X-Idempotency-Key`.

### 4.3 Rate Limiting
Configured via `express-rate-limit` using sliding memory windows:
- **Default Window**: 15 minutes (`900,000 ms`).
- **Max Requests**: 100 requests per IP per window (configurable via `RATE_LIMIT_MAX`).
- **Headers**: Conforms to standard `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` headers.

---

## 5. Data Privacy & Anonymization

### 5.1 Public TV Display & Kiosk Anonymization
To protect customer privacy in public physical waiting areas:
- TV Displays show ticket identifiers (e.g. `A-104`) and counter names (e.g. `Counter 2`).
- Customer names are either hidden or truncated (e.g., `Jane D.`).
- Contact numbers and email addresses are **never** rendered on public displays or broadcasted over public socket rooms.

### 5.2 Guest Tracker Cryptographic Tokens
- Guest mobile queue slips do not expose internal database `_id` values.
- Instead, each entry receives a cryptographically secure random tracker token:
  `trackerToken = trk_ + crypto.randomBytes(12).toString('hex')`
- The public tracker endpoint (`/api/v1/queue-entries/tracker/:token`) returns only the customer's own queue progress, service name, and wait metrics.

---

## 6. Audit Logging & Non-Repudiation

Que maintains an append-only audit trail in the `AuditLog` collection for all compliance and operational actions:
- **Logged Events**:
  - Tenant status changes (`business.suspend`, `business.reactivate`)
  - User deactivations (`user.deactivate`)
  - Review moderation overrides (`review.moderate`)
  - Queue configurations (`queue.update`, `queue.delete`)
- **Recorded Metadata**: Actor User ID, IP address, user agent, target entity type, target entity ID, and previous vs. updated attribute delta.

---

## 7. Incident Response & Security Vulnerability Disclosure

If a security issue is identified in the Que platform:
1. **Contact**: Notify the platform security team at `security@que-platform.local`.
2. **Triaging**: Reports are acknowledged within 24 hours with an initial severity rating (Critical, High, Medium, Low).
3. **Patch Cycle**: Critical vulnerabilities affecting authentication, tenant boundary escape, or RCE are patched and released within 48 hours.
