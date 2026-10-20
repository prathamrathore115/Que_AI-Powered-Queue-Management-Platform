# Que Platform: WebSocket & Real-Time Events Contract

This document provides the definitive architectural specification for real-time bi-directional communication across the Que platform. Que uses **Socket.IO** (with WebSocket transport fallback to long-polling) to broadcast queue state changes, ticket call announcements, appointment updates, and user notifications.

---

## 1. Connection & Handshake Architecture

### 1.1 Endpoint & Transport
- **Path**: `/socket.io/`
- **Port**: Default `5000` (proxied in production via Nginx/Caddy to WebSocket upstream)
- **Supported Transports**: `['websocket', 'polling']`
- **Ping Interval**: 15,000 ms (15s)
- **Ping Timeout**: 30,000 ms (30s)

### 1.2 Authentication & Handshake Middleware
Every incoming socket connection passes through the authentication middleware in `server/src/realtime/socket.js`. The server extracts credentials using the following hierarchy:

1. **JWT Access Token**:
   - `socket.handshake.auth.token`
   - `socket.handshake.query.token`
   - `que_access_token` HTTP cookie (sent automatically in same-origin or CORS credentialed environments)
   - Decoded with `JWT_ACCESS_SECRET`. If valid, the socket is tagged with `socket.userId` and `socket.userRole`.

2. **Guest Tracker Token**:
   - `socket.handshake.auth.trackerToken`
   - `socket.handshake.query.trackerToken`
   - If present, the socket is tagged with `socket.trackerToken`.

Connections without tokens are admitted as **anonymous guests** (permitted to subscribe to public queue and TV display rooms).

---

## 2. Room Topologies

Clients isolate their event traffic by subscribing to designated room channels:

| Room Pattern | Description | Access Control |
|---|---|---|
| `user:<userId>` | Personal private channel for direct notifications | Authenticated user (`socket.userId`) |
| `ticket:<trackerToken>` | Dedicated channel for guest mobile ticket tracker | Anyone holding the tracker token |
| `ticket:<ticketId>` | Internal ticket ID channel for server dispatch | Operators and tracker listeners |
| `queue:<queueId>:public` | Public TV Display & Kiosk display channel | Open / Anonymous |
| `business:<businessId>:ops` | Business Operator Console & Staff channel | Staff / Manager / Admin role |

---

## 3. Client $\to$ Server Inbound Events

Clients issue the following events to join or leave channel subscriptions:

### `join:business`
- **Purpose**: Subscribes staff client to operational changes for their business.
- **Payload**: `businessId` (String, MongoDB ObjectId)
- **Target Room**: `business:<businessId>:ops`

```javascript
socket.emit('join:business', '6620f4c8b2a1a8001a1c9001');
```

### `join:queue`
- **Purpose**: Subscribes public TV displays, kiosks, or visitors to a specific queue.
- **Payload**: `queueId` (String, MongoDB ObjectId)
- **Target Room**: `queue:<queueId>:public`

```javascript
socket.emit('join:queue', '6620f4c8b2a1a8001a1c9002');
```

### `join:ticket`
- **Purpose**: Subscribes customer mobile web tracker to a specific ticket.
- **Payload**: `trackerToken` or `ticketId` (String)
- **Target Room**: `ticket:<tokenOrId>`

```javascript
socket.emit('join:ticket', 'trk_9b83f081c784');
```

### `leave:room`
- **Purpose**: Gracefully unsubscribes socket from an existing room.
- **Payload**: `roomName` (String)

```javascript
socket.emit('leave:room', 'queue:6620f4c8b2a1a8001a1c9002:public');
```

---

## 4. Server $\to$ Client Broadcast Events

### 4.1 Queue Lifecycle Events

#### `queue:status_changed`
Emitted whenever a queue changes its active status (`open`, `paused`, `closed`).
- **Broadcast Rooms**: `['queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "queueId": "6620f4c8b2a1a8001a1c9002",
  "status": "paused"
}
```

#### `queue:ticket_issued`
Emitted whenever a customer joins the queue online or takes a paper/SMS slip at a kiosk.
- **Broadcast Rooms**: `['queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "queueId": "6620f4c8b2a1a8001a1c9002",
  "peopleAhead": 3,
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "waiting",
    "priority": "normal",
    "partySize": 2,
    "joinedAt": "2026-10-21T00:15:00.000Z",
    "estimatedWaitMinutes": 12
  }
}
```

---

### 4.2 Ticket State Machine Events

#### `ticket:called`
Emitted when a staff operator calls a ticket to a counter.
- **Broadcast Rooms**: `['ticket:<ticketId>', 'ticket:<trackerToken>', 'queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "called",
    "assignedCounter": "Counter 3",
    "calledAt": "2026-10-21T00:22:15.000Z"
  },
  "assignedCounter": "Counter 3"
}
```

#### `ticket:serving`
Emitted when the customer arrives and the counter operator begins servicing the request.
- **Broadcast Rooms**: `['ticket:<ticketId>', 'ticket:<trackerToken>', 'queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "action": "serve",
  "counterName": "Counter 3",
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "serving",
    "servedAt": "2026-10-21T00:23:00.000Z"
  }
}
```

#### `ticket:completed`
Emitted when the service session concludes.
- **Broadcast Rooms**: `['ticket:<ticketId>', 'ticket:<trackerToken>', 'queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "action": "complete",
  "counterName": "Counter 3",
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "completed",
    "completedAt": "2026-10-21T00:31:10.000Z"
  }
}
```

#### `ticket:cancelled`
Emitted if a customer cancels via mobile tracker or staff voids the entry.
- **Broadcast Rooms**: `['ticket:<ticketId>', 'ticket:<trackerToken>', 'queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "action": "cancel",
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "cancelled"
  }
}
```

#### `ticket:no_show`
Emitted when a customer fails to report after ticket calls and expiration timers elapse.
- **Broadcast Rooms**: `['ticket:<ticketId>', 'ticket:<trackerToken>', 'queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "action": "no-show",
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "no_show"
  }
}
```

#### `ticket:recalled`
Emitted when operator re-triggers the auditory/visual call alert for an in-transit customer.
- **Broadcast Rooms**: `['ticket:<ticketId>', 'ticket:<trackerToken>', 'queue:<queueId>:public', 'business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "action": "recall",
  "counterName": "Counter 3",
  "ticket": {
    "id": "6620f4c8b2a1a8001a1c9005",
    "ticketNumber": "A-104",
    "status": "called"
  }
}
```

---

### 4.3 Appointment Events

#### `appointment:booked`
Emitted when an online appointment booking is finalized.
- **Broadcast Rooms**: `['business:<businessId>:ops']`
- **Payload Schema**:
```json
{
  "appointment": {
    "id": "6620f4c8b2a1a8001a1c9010",
    "scheduledDate": "2026-10-22",
    "startTime": "14:00",
    "endTime": "14:30",
    "customerName": "Jane Doe",
    "status": "booked"
  }
}
```

#### `appointment:updated`
Emitted when appointment status changes (`checked_in`, `in_service`, `completed`, `no_show`).
- **Broadcast Rooms**: `['business:<businessId>:ops']`

#### `appointment:cancelled`
Emitted when customer or staff cancels an upcoming booking.
- **Broadcast Rooms**: `['business:<businessId>:ops']`

---

### 4.4 User Notification Events

#### `notification:new`
Emitted directly to a registered user for push announcements and in-app alerts.
- **Broadcast Rooms**: `['user:<userId>']`
- **Payload Schema**:
```json
{
  "notification": {
    "id": "6620f4c8b2a1a8001a1c9050",
    "title": "Your Turn! Ticket Called",
    "message": "Ticket #A-104: Please proceed to Counter 3.",
    "type": "ticket_called",
    "isRead": false,
    "createdAt": "2026-10-21T00:22:15.000Z"
  }
}
```

#### `notification:count`
Emitted when notification read statuses are toggled to keep badge indicators synchronized across multiple devices.
- **Broadcast Rooms**: `['user:<userId>']`
- **Payload Schema**:
```json
{
  "unreadCount": 2
}
```

---

## 5. Client Implementation & Reconnection Strategies

The React web client consumes this API via the custom hook `client/src/hooks/useSocket.js`:

1. **Auto-Reconnection**: Reconnects with exponential backoff up to 5 attempts.
2. **Room Recovery**: Resubscribes to active rooms upon reconnection.
3. **Heartbeat & Liveness**: Uses standard ping/pong with fallbacks to REST polling if the socket connection is severed.
