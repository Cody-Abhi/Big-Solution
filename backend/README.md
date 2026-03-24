# GuestGuard – Crisis Response Backend

Real-time WebSocket server powering the **GuestGuard** hospitality crisis response platform.  
Built with **Node.js**, **Express.js**, and **Socket.io**.

---

## Folder Structure

```
backend/
├── server.js          ← Main entry point (Express + Socket.io)
├── package.json       ← Dependencies & scripts
├── package-lock.json
└── node_modules/
```

---

## Installation

```bash
cd backend
npm install
```

---

## Running the Server

| Command | Description |
|---------|-------------|
| `npm start` | Production start (`node server.js`) |
| `npm run dev` | Auto-restart on file change (`node --watch`) |

Server starts on **`http://localhost:4000`** by default.  
Set the `PORT` environment variable to override.

---

## Health Check

```
GET http://localhost:4000/health
```

Response:
```json
{ "status": "ok", "timestamp": "2026-03-24T...", "connected": 3 }
```

---

## Socket.io Event Reference

### Connection Flow

Every client connects to `ws://localhost:4000` and **must** emit `join_role` first:

```js
// Client-side (browser)
const socket = io('http://localhost:4000');

socket.emit('join_role', { role: 'guest', roomNumber: '305' });
// Possible roles: "guest" | "staff" | "admin"
```

Server acknowledges with:
```json
{
  "role": "guest",
  "room": "guest_room",
  "roomNumber": "305",
  "socketId": "abc123"
}
```

---

### Event: `incoming_alert` — *emitted by Guest*

A guest reports a crisis. The server forwards it **only** to `staff_room` and `admin_room`.

```js
// Guest emits:
socket.emit('incoming_alert', {
  type: 'fire',
  room: '305',
  status: 'trapped'
});
```

Staff & Admin receive a **`crisis_broadcast`** event:
```json
{
  "type": "fire",
  "room": "305",
  "status": "trapped",
  "fromSocketId": "abc123",
  "roomNumber": "305",
  "receivedAt": "2026-03-24T08:30:00.000Z"
}
```

> ⚠️ Guests do **not** receive this broadcast.

---

### Event: `admin_override_siren` — *emitted by Admin*

An admin triggers an emergency siren. The server broadcasts `trigger_siren` to **every** connected client.

```js
// Admin emits:
socket.emit('admin_override_siren', {
  severity: 'critical',
  message: 'Evacuate immediately'
});
```

All clients (guests, staff, admin) receive a **`trigger_siren`** event:
```json
{
  "severity": "critical",
  "message": "Evacuate immediately",
  "triggeredBy": "xyz789",
  "triggeredAt": "2026-03-24T08:31:00.000Z"
}
```

---

### Error Events

If a client sends an invalid role or emits a privileged event, the server responds:

```json
{ "event": "error_event", "message": "Only guests can emit incoming_alert." }
```

---

## CORS

The server allows connections from:
- `http://localhost:5173` (Vite default)
- `http://localhost:3000` (alternative dev port)

Edit the `cors` config in `server.js` to add production origins before deployment.
