# Que — Comprehensive REST API Specification

**Base URL:** `/api/v1`  
**Data Format:** JSON  
**Error Envelope:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "fieldErrors": { "field": ["validation message"] },
    "requestId": "uuid"
  }
}
```

---

## 1. Authentication Endpoints (`/auth`)

### 1.1 Register Account
- **Method & Path:** `POST /api/v1/auth/register`
- **Auth:** None
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "Password123!",
    "fullName": "Alex Rivera",
    "phone": "+1-555-0100",
    "role": "customer"
  }
  ```
- **Response (201):** `{ "success": true, "data": { "user": { ... } } }`

### 1.2 Sign In (Login)
- **Method & Path:** `POST /api/v1/auth/login`
- **Auth:** None
- **Body:** `{ "email": "user@example.com", "password": "Password123!" }`
- **Cookies Set:**
  - `que_access_token` (HTTP-only, 15m lifetime)
  - `que_refresh_token` (HTTP-only, 7d lifetime)
  - `que_csrf_token` (client JS readable)
- **Response (200):** `{ "success": true, "data": { "user": { ... }, "accessToken": "..." } }`

### 1.3 Refresh Access Token
- **Method & Path:** `POST /api/v1/auth/refresh`
- **Auth:** `que_refresh_token` cookie or `{ "refreshToken": "..." }` body
- **Behavior:** Rotates the refresh token (revokes previous session, creates new one). Replay attacks revoke family.
- **Response (200):** `{ "success": true, "data": { "user": { ... }, "accessToken": "..." } }`

### 1.4 Sign Out (Logout)
- **Method & Path:** `POST /api/v1/auth/logout`
- **Auth:** Cookie / Bearer
- **Response (200):** `{ "success": true, "data": { "message": "Logged out successfully" } }`

### 1.5 Verification & Password Reset
- `POST /api/v1/auth/verify-email`: `{ "token": "..." }`
- `POST /api/v1/auth/resend-verification`: Auth required
- `POST /api/v1/auth/forgot-password`: `{ "email": "..." }` (generic 200 response)
- `POST /api/v1/auth/reset-password`: `{ "token": "...", "password": "..." }`

### 1.6 Session Management
- `GET /api/v1/auth/sessions`: List active refresh token sessions.
- `DELETE /api/v1/auth/sessions/:id`: Revoke specific session.
- `DELETE /api/v1/auth/sessions`: Revoke all other sessions.

---

## 2. User & Profile Endpoints (`/users`)

- **Get Profile:** `GET /api/v1/users/me` (Auth required)
- **Update Profile:** `PATCH /api/v1/users/me`
  - Fields: `name`, `phone`, `timezone`, `notificationPreferences`, `uiPrefs`
- **Change Password:** `POST /api/v1/users/me/change-password`
  - Body: `{ "currentPassword": "...", "newPassword": "..." }`
- **Deactivate Account:** `DELETE /api/v1/users/me`

---

## 3. Businesses & Directory (`/businesses`)

- **Public Directory:** `GET /api/v1/businesses/public`
  - Query params: `search`, `category`, `city`, `page`, `limit`
- **Public Profile by Slug:** `GET /api/v1/businesses/public/:slug`
- **Get Business Details:** `GET /api/v1/businesses/:id` (Staff/Owner)
- **Create Business:** `POST /api/v1/businesses` (Owner role)
- **Update Business:** `PATCH /api/v1/businesses/:id` (Owner role)
  - Fields: `name`, `description`, `category`, `address`, `phone`, `email`, `website`, `settings`
- **List Staff:** `GET /api/v1/businesses/:id/staff`
- **Invite Staff:** `POST /api/v1/businesses/:id/staff`
- **Remove Staff:** `DELETE /api/v1/businesses/:id/staff/:userId`

---

## 4. Services Catalog (`/businesses/:businessId/services`)

- **List Services:** `GET /api/v1/businesses/:businessId/services`
- **Create Service:** `POST /api/v1/businesses/:businessId/services`
  - Fields: `name`, `description`, `durationMinutes`, `price`, `currency`, `category`, `requiresAppointment`, `color`
- **Get Service:** `GET /api/v1/businesses/:businessId/services/:id`
- **Update Service:** `PATCH /api/v1/businesses/:businessId/services/:id`
- **Delete Service:** `DELETE /api/v1/businesses/:businessId/services/:id` (soft delete)

---

## 5. Queues & Counters

### 5.1 Queues (`/businesses/:businessId/queues`)
- **List Queues:** `GET /api/v1/businesses/:businessId/queues`
- **Create Queue:** `POST /api/v1/businesses/:businessId/queues`
  - Fields: `name`, `description`, `prefix`, `serviceIds`, `maxCapacity`, `operatingHours`, `settings`
- **Get Queue:** `GET /api/v1/businesses/:businessId/queues/:id`
- **Update Queue:** `PATCH /api/v1/businesses/:businessId/queues/:id` (name, status `open`/`paused`/`closed`)
- **Delete Queue:** `DELETE /api/v1/businesses/:businessId/queues/:id` (soft delete)

### 5.2 Counters (`/businesses/:businessId/counters`)
- **List Counters:** `GET /api/v1/businesses/:businessId/counters`
- **Create Counter:** `POST /api/v1/businesses/:businessId/counters`
  - Fields: `name`, `counterNumber`, `serviceIds`, `capabilities`
- **Update Counter:** `PATCH /api/v1/businesses/:businessId/counters/:id`
- **Assign Counter Operator:** `POST /api/v1/businesses/:businessId/counters/:id/assign`
- **Close Counter:** `POST /api/v1/businesses/:businessId/counters/:id/close`

---

## 6. Queue Entries & Live Tracking (`/queue-entries`)

- **Join Queue (Mobile or Kiosk):** `POST /api/v1/queue-entries`
  - Body: `{ "queueId": "...", "serviceId": "...", "customerName": "...", "phone": "...", "partySize": 1 }`
  - Returns ticket number, tracker URL, estimated wait time, and tracker token.
- **Get Queue State:** `GET /api/v1/queue-entries/queue/:queueId` (Filtered by active/waiting/serving)
- **Call Next Ticket:** `POST /api/v1/queue-entries/call-next`
  - Body: `{ "queueId": "...", "counterName": "Counter 1" }`
- **Ticket State Transition:** `PATCH /api/v1/queue-entries/:id/transition`
  - Body: `{ "action": "call" | "serve" | "complete" | "no-show" | "cancel" | "recall", "counterName": "...", "notes": "..." }`
- **Transfer Ticket:** `POST /api/v1/queue-entries/:id/transfer`
  - Body: `{ "targetQueueId": "...", "reason": "Specialist consultation" }`
- **Public Mobile Tracker:** `GET /api/v1/queue-entries/tracker/:token` (Public / No Auth)
  - Returns live ticket status, people ahead, estimated wait time, service, and counter.

---

## 7. Appointments & Availability

- **Get Service Availability:** `GET /api/v1/businesses/:businessId/appointments/availability`
  - Query params: `serviceId`, `date` (YYYY-MM-DD), `timezone`
- **Book Appointment:** `POST /api/v1/businesses/:businessId/appointments`
  - Body: `{ "serviceId": "...", "scheduledDate": "2026-10-25", "startTime": "10:00", "customerName": "...", "customerEmail": "...", "customerPhone": "...", "notes": "..." }`
- **List Appointments:** `GET /api/v1/businesses/:businessId/appointments`
  - Query params: `status`, `startDate`, `endDate`, `serviceId`
- **Get Appointment:** `GET /api/v1/businesses/:businessId/appointments/:id`
- **Update Appointment Status:** `PATCH /api/v1/businesses/:businessId/appointments/:id/status`
  - Body: `{ "status": "confirmed" | "checked_in" | "in_service" | "completed" | "cancelled" | "no_show" }`
- **Check-In to Queue:** `POST /api/v1/businesses/:businessId/appointments/:id/check-in`
  - Creates linked queue entry and assigns priority ticket.

---

## 8. Notifications (`/notifications`)

- **List Notifications:** `GET /api/v1/notifications` (Auth required)
- **Unread Count:** `GET /api/v1/notifications/unread-count`
- **Mark as Read:** `PATCH /api/v1/notifications/:id/read`
- **Mark All as Read:** `POST /api/v1/notifications/mark-all-read`

---

## 9. Business Analytics & Export (`/businesses/:businessId/analytics`)

- **Summary KPIs:** `GET /api/v1/businesses/:businessId/analytics/summary`
  - Query params: `from`, `to`, `queueId`
  - Returns total tickets, served count, no-show rate, completion rate, average wait time, average service time, peak hour. Flagged with `hasSmallSampleCaution: true` if observations < 20.
- **Hourly/Daily Heatmap:** `GET /api/v1/businesses/:businessId/analytics/heatmap`
  - Returns 7 weekdays $\times$ 24 hourly buckets of customer traffic density.
- **Estimation Accuracy (MAE & Bias):** `GET /api/v1/businesses/:businessId/analytics/prediction-accuracy`
  - Query params: `from`, `to`
  - Returns Mean Absolute Error (MAE in minutes), Mean Prediction Bias, sample size, and accuracy distribution.
- **Streamed CSV Export:** `GET /api/v1/businesses/:businessId/analytics/export/csv`
  - Content-Type: `text/csv; charset=utf-8`
  - Streams full historical audit records for data warehouse ingestion.

---

## 10. Reviews & Feedback (`/businesses/:businessId/reviews`)

- **Public Reviews:** `GET /api/v1/businesses/:businessId/reviews` (Public)
  - Query params: `page`, `limit`
  - Returns approved reviews, average rating score, and rating distributions.
- **Submit Review:** `POST /api/v1/businesses/:businessId/reviews` (Auth required)
  - Body: `{ "rating": 5, "comment": "Outstanding service!", "queueEntryId": "..." }`
  - Validates verified visit eligibility and prevents duplicate reviews (409 Conflict).
- **Owner Reply:** `POST /api/v1/businesses/:businessId/reviews/:reviewId/reply` (Manager/Owner)
  - Body: `{ "comment": "Thank you for visiting us!" }`
- **Review Moderation:** `PATCH /api/v1/businesses/:businessId/reviews/:reviewId/moderate` (Admin/Manager)
  - Body: `{ "status": "approved" | "rejected" | "flagged", "reason": "..." }`

---

## 11. Multi-Tenant Platform Administration (`/admin`)

*All administrative endpoints require `authorizeRoles('admin')`.*

- **Platform Overview:** `GET /api/v1/admin/overview`
  - Platform-wide statistics: total tenants, active queues, tickets served today, active users.
- **List All Tenants:** `GET /api/v1/admin/businesses`
  - Query params: `search`, `status` (`active`, `suspended`, `pending`), `page`, `limit`
- **Update Tenant Status:** `PATCH /api/v1/admin/businesses/:id/status`
  - Body: `{ "status": "active" | "suspended", "reason": "Policy violation" }`
- **List All Users:** `GET /api/v1/admin/users`
  - Query params: `search`, `role`, `isActive`, `page`, `limit`
- **Update User Status:** `PATCH /api/v1/admin/users/:id/status`
  - Body: `{ "isActive": false, "reason": "Abusive behavior" }`
- **List Moderation Queue:** `GET /api/v1/admin/moderation`
  - Query params: `status`, `page`, `limit`
- **Moderate Review Item:** `PATCH /api/v1/admin/moderation/:id`
  - Body: `{ "status": "approved" | "rejected", "reason": "Profanity filter" }`
- **Platform Audit Trail:** `GET /api/v1/admin/audit-logs`
  - Query params: `action`, `entityType`, `from`, `to`, `page`, `limit`

---

## 12. ML Wait Time Estimation Service (`ml-service` :8000)

- **Health Check:** `GET http://localhost:8000/health`
  - Returns `{ "status": "ok", "model_version": "1.0.0" }`
- **Predict Wait Time:** `POST http://localhost:8000/predict`
  - **Body Schema:**
    ```json
    {
      "people_ahead": 3,
      "base_duration_minutes": 15.0,
      "active_counters": 2,
      "hour_of_day": 14,
      "day_of_week": 2,
      "recent_throughput_rate": 3.8
    }
    ```
  - **Response Schema:**
    ```json
    {
      "predicted_wait_minutes": 11.4,
      "confidence_score": 0.89,
      "model_version": "wait_time_boost_v1"
    }
    ```
