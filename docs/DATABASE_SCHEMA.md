# Que — Database Schema & Data Dictionary

This document specifies the MongoDB database models, collection schemas, indexes, and retention strategies for the Que platform, adhering to **PRD Section 13** and **Section 19**.

---

## 1. Implemented Schemas (Milestones 1 & 2)

### 1.1 `users` Collection
Stores both customers and staff/owners. Global roles live on the user, while business-specific staff permissions are stored on business memberships.

```typescript
{
  _id: ObjectId,
  name: String,               // Full display name, trimmed (max 100)
  email: String,              // Normalized unique lowercase email (indexed)
  passwordHash: String,       // Argon2id hash (selected false by default)
  phone: String,              // Contact phone for queue notifications
  globalRole: String,         // 'customer' | 'business_owner' | 'admin'
  avatarUrl: String,          // URL to uploaded profile photo
  isEmailVerified: Boolean,   // Blocks queue joining / business claiming until true
  isActive: Boolean,          // Soft deletion flag; false revokes socket & sessions
  notificationPreferences: {
    email: Boolean,           // Default true
    inApp: Boolean,           // Default true
    sms: Boolean,             // Default false
    whenCalled: Boolean,      // High-priority call alert (default true)
    statusChanges: Boolean,   // Position advance updates
    reminders: Boolean        // 24h & 1h appointment reminders
  },
  timezone: String,           // IANA timezone string (e.g. 'America/New_York')
  uiPrefs: {
    theme: String,            // 'light' | 'dark' | 'system'
    reduceMotion: Boolean,    // Replaces springs with fades
    sound: Boolean            // Audio chime when called (opt-in)
  },
  createdAt: ISODate,
  updatedAt: ISODate
}
```

**Indexes:**
- `{ email: 1 }` (unique, lowercase)
- `{ globalRole: 1 }`
- `{ isActive: 1 }`

---

### 1.2 `refreshsessions` Collection
Enables refresh token rotation, active device listing, and token reuse attack detection (family revocation).

```typescript
{
  _id: ObjectId,
  userId: ObjectId,           // Reference to User
  tokenHash: String,          // SHA-256 hash of the random 32-byte refresh code
  deviceInfo: String,         // Browser / OS user-agent summary
  ip: String,                 // IP address for policy monitoring
  expiresAt: ISODate,         // 7 days from creation
  revokedAt: ISODate | null,  // Set upon rotation or sign-out
  createdAt: ISODate,
  updatedAt: ISODate
}
```

**Indexes:**
- `{ tokenHash: 1 }` (unique lookup index)
- `{ userId: 1, revokedAt: 1 }` (compound index for session listing)
- `{ expiresAt: 1 }` with `{ expireAfterSeconds: 0 }` (**TTL index**: MongoDB automatically deletes expired records)

---

### 1.3 `verificationtokens` Collection
Single-use cryptographically secure tokens for email activation, password recovery, and staff invitations.

```typescript
{
  _id: ObjectId,
  purpose: String,            // 'verify_email' | 'reset_password' | 'invitation'
  userId: ObjectId | null,    // User reference if bound to an existing user
  email: String,              // Destination email (lowercase)
  tokenHash: String,          // SHA-256 hash of token
  expiresAt: ISODate,         // verify_email: 24h, reset_password: 1h, invitation: 7d
  usedAt: ISODate | null,     // Set upon consumption (prevents replay attacks)
  businessId: ObjectId | null,// For staff invites (Milestone 3)
  role: String | null,        // For staff invites
  permissions: [String],      // Specific capabilities granted
  createdAt: ISODate,
  updatedAt: ISODate
}
```

**Indexes:**
- `{ tokenHash: 1, purpose: 1 }`
- `{ userId: 1, purpose: 1 }`
- `{ expiresAt: 1 }` with `{ expireAfterSeconds: 0 }` (**TTL index**)

---

## 2. Planned Schemas (Milestones 3–8)

| Collection | Purpose | Key Indexes |
|------------|---------|-------------|
| `businesses` | Business profile, hours, settings, status | Unique slug, ownerId, 2dsphere geolocation |
| `businessmemberships` | Staff roles (`owner`, `manager`, `staff`) & permission flags | Compound unique `{ businessId: 1, userId: 1 }` |
| `services` | Duration, buffers, price, queue-enabled flag | `{ businessId: 1, isActive: 1 }` |
| `queues` | Queue states, atomic counters, capacity limits | Compound `{ businessId: 1, status: 1 }` |
| `queueentries` | Virtual tickets, atomic sequence numbers, timestamps | Compound `{ queueId: 1, status: 1, sequenceNumber: 1 }` |
| `slotholds` | Soft 5-minute reservations during booking | TTL index on `expiresAt` |
| `appointments` | Booked slots, staff assignment, reminders | Compound `{ businessId: 1, staffId: 1, startAt: 1, endAt: 1 }` |
| `reviews` | Verified customer reviews & business replies | Compound unique `{ businessId: 1, userId: 1 }` |
| `auditlogs` | Append-only tracking of administrative & staff actions | `{ businessId: 1, createdAt: -1 }` |
| `predictionlogs` | Wait time predictions vs actual durations for ML feedback | `{ queueEntryId: 1 }`, `{ businessId: 1 }` |
