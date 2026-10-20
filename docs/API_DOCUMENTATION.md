# Que — REST API Specification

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
    "role": "customer" // or "business_owner"
  }
  ```
- **Response (201):**
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "6714a...",
        "name": "Alex Rivera",
        "email": "user@example.com",
        "globalRole": "customer",
        "isEmailVerified": false
      }
    }
  }
  ```

---

### 1.2 Sign In (Login)
- **Method & Path:** `POST /api/v1/auth/login`
- **Auth:** None
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "Password123!"
  }
  ```
- **Cookies Set:**
  - `que_access_token` (HTTP-only, 15m lifetime)
  - `que_refresh_token` (HTTP-only, 7d lifetime, path `/api/v1/auth`)
  - `que_csrf_token` (readable by client JS for `X-CSRF-Token` header)
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "user": { ... },
      "accessToken": "jwt.token.here"
    }
  }
  ```

---

### 1.3 Refresh Access Token
- **Method & Path:** `POST /api/v1/auth/refresh`
- **Auth:** `que_refresh_token` cookie or `{ "refreshToken": "..." }` body
- **Behavior:** Rotates the refresh token (revokes previous session, creates new one). If reuse of a revoked token is detected, revokes all sessions in that family.
- **Response (200):** `{ "success": true, "data": { "user": { ... }, "accessToken": "..." } }`

---

### 1.4 Sign Out (Logout)
- **Method & Path:** `POST /api/v1/auth/logout`
- **Auth:** Cookie
- **Behavior:** Revokes the current session and clears auth cookies.
- **Response (200):** `{ "success": true, "data": { "message": "Logged out successfully" } }`

---

### 1.5 Verify Email
- **Method & Path:** `POST /api/v1/auth/verify-email`
- **Body:** `{ "token": "32-byte-hex-token" }`
- **Response (200):** `{ "success": true, "data": { "message": "Email verified successfully" } }`

---

### 1.6 Resend Verification Email
- **Method & Path:** `POST /api/v1/auth/resend-verification`
- **Auth:** Required (User session)
- **Response (200):** `{ "success": true, "data": { "message": "Verification email sent" } }`

---

### 1.7 Password Recovery
- **Request Link:** `POST /api/v1/auth/forgot-password`
  - Body: `{ "email": "user@example.com" }`
  - Always returns 200 with generic confirmation (no email enumeration).
- **Reset Password:** `POST /api/v1/auth/reset-password`
  - Body: `{ "token": "...", "password": "NewPassword123!" }`
  - Resets password and terminates all active sessions.

---

### 1.8 Session Management
- **List Sessions:** `GET /api/v1/auth/sessions` (Auth required)
- **Revoke Session:** `DELETE /api/v1/auth/sessions/:id` (Auth required)
- **Revoke Other Sessions:** `DELETE /api/v1/auth/sessions` (Auth required)

---

## 2. User & Profile Endpoints (`/users`)

- **Get Profile:** `GET /api/v1/users/me`
- **Update Profile:** `PATCH /api/v1/users/me`
  - Fields: `name`, `phone`, `timezone`, `notificationPreferences`, `uiPrefs`
- **Change Password:** `POST /api/v1/users/me/change-password`
  - Body: `{ "currentPassword": "...", "newPassword": "..." }`
  - Revokes all other sessions upon password change.
- **Deactivate Account:** `DELETE /api/v1/users/me`
  - Soft-deactivates account and terminates all sessions.

---

## 3. Dev Mailbox (Development Only)

- `GET /api/v1/dev/mailbox`: Returns sent verification and reset emails.
- `DELETE /api/v1/dev/mailbox`: Clears in-memory mailbox buffer.
