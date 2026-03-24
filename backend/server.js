// ============================================================
//  GuestGuard – Real-Time Crisis Response Server
//  Stack : Express.js + Socket.io
//  Port  : 4000
// ============================================================

const express  = require('express');
const http     = require('http');
const cors     = require('cors');
const { Server } = require('socket.io');

// ─── 1. Express App ────────────────────────────────────────
const app = express();

// Allow the Vite dev-server (and local prod builds) to connect.
// Adjust origins as needed before production deployment.
app.use(cors({
  origin: [
    'http://localhost:5173',   // Vite default dev port
    'http://localhost:3000',   // Alternative dev port
  ],
  methods: ['GET', 'POST'],
}));

app.use(express.json());

// ─── 2. HTTP Server (Socket.io requires an http.Server) ─────
const httpServer = http.createServer(app);

// ─── 3. Socket.io Setup ─────────────────────────────────────
const io = new Server(httpServer, {
  /**
   * CORS must be configured on Socket.io separately from Express
   * because Socket.io handles its own upgrade handshake.
   */
  cors: {
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
    ],
    methods: ['GET', 'POST'],
  },
});

// ─── 4. Room Constants ──────────────────────────────────────
// Using named constants avoids typos in room strings throughout the file.
const ROOMS = {
  GUEST : 'guest_room',
  STAFF : 'staff_room',
  ADMIN : 'admin_room',
};

// ─── 5. Health-Check REST Endpoint ─────────────────────────
// Useful for uptime monitors and quick connectivity tests.
app.get('/health', (req, res) => {
  res.json({
    status    : 'ok',
    timestamp : new Date().toISOString(),
    // Count connected sockets across every room
    connected : io.engine.clientsCount,
  });
});

// ─── 6. Socket.io Connection Handler ───────────────────────
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected  │ id: ${socket.id}`);

  // -----------------------------------------------------------
  // EVENT: join_role
  // Payload: { role: "guest" | "staff" | "admin", roomNumber?: "305" }
  //
  // Each connecting client tells the server which role they have.
  // The server adds them to the appropriate Socket.io room so that
  // future broadcasts can be scoped by role.
  // -----------------------------------------------------------
  socket.on('join_role', ({ role, roomNumber } = {}) => {
    // Normalise to lowercase to prevent casing bugs
    const normRole = (role || '').toLowerCase();

    if (!['guest', 'staff', 'admin'].includes(normRole)) {
      // Reject unknown roles early – emit an error ack back to the caller only
      socket.emit('error_event', {
        message: `Unknown role "${role}". Must be guest | staff | admin.`,
      });
      return;
    }

    // Map the role string to the corresponding Socket.io room name
    const roomName = ROOMS[normRole.toUpperCase()];

    // socket.join() is idempotent – safe to call multiple times
    socket.join(roomName);

    // Store metadata on the socket object for easy access later
    socket.data.role       = normRole;
    socket.data.roomNumber = roomNumber || null;

    console.log(`✅ ${normRole.toUpperCase().padEnd(5)} joined room "${roomName}" │ socket: ${socket.id} │ room: ${roomNumber || 'N/A'}`);

    // Acknowledge the client so they know the join was successful
    socket.emit('role_joined', {
      role,
      room      : roomName,
      roomNumber: roomNumber || null,
      socketId  : socket.id,
    });
  });

  // -----------------------------------------------------------
  // EVENT: incoming_alert
  // Emitted BY: Guest clients
  // Payload example: { type: "fire", room: "305", status: "trapped" }
  //
  // Broadcasts a "crisis_broadcast" event ONLY to staff_room and
  // admin_room. Regular guests never receive this broadcast.
  // -----------------------------------------------------------
  socket.on('incoming_alert', (payload) => {
    // Guard: only guests should be sending alerts
    if (socket.data.role !== 'guest') {
      socket.emit('error_event', { message: 'Only guests can emit incoming_alert.' });
      return;
    }

    console.log(`🚨 ALERT from socket ${socket.id} │ room ${socket.data.roomNumber} │`, payload);

    // Enrich the payload with server-side metadata
    const enrichedPayload = {
      ...payload,
      fromSocketId : socket.id,
      roomNumber   : socket.data.roomNumber,
      receivedAt   : new Date().toISOString(),
    };

    // Broadcast to staff and admin rooms (NOT back to guest_room)
    socket.to(ROOMS.STAFF).emit('crisis_broadcast', enrichedPayload);
    socket.to(ROOMS.ADMIN).emit('crisis_broadcast', enrichedPayload);

    console.log(`📡 crisis_broadcast sent → staff_room + admin_room`);
  });

  // -----------------------------------------------------------
  // EVENT: admin_override_siren
  // Emitted BY: Admin clients
  // Payload  : any (can include siren type, severity, etc.)
  //
  // Broadcasts a "trigger_siren" event to EVERY connected socket,
  // including guests, staff, and other admins.
  // -----------------------------------------------------------
  socket.on('admin_override_siren', (payload) => {
    // Guard: only admins should trigger a siren override
    if (socket.data.role !== 'admin') {
      socket.emit('error_event', { message: 'Only admins can emit admin_override_siren.' });
      return;
    }

    console.log(`🔔 SIREN OVERRIDE by admin ${socket.id} │`, payload);

    const sirenPayload = {
      ...payload,
      triggeredBy  : socket.id,
      triggeredAt  : new Date().toISOString(),
    };

    // io.emit() targets every connected socket – no room filter
    io.emit('trigger_siren', sirenPayload);

    console.log(`📢 trigger_siren broadcast → ALL connected clients`);
  });

  // -----------------------------------------------------------
  // Disconnect: clean up and log
  // -----------------------------------------------------------
  socket.on('disconnect', (reason) => {
    console.log(`❌ Socket disconnected │ id: ${socket.id} │ role: ${socket.data.role || 'unknown'} │ reason: ${reason}`);
  });

  // -----------------------------------------------------------
  // Error handler
  // -----------------------------------------------------------
  socket.on('error', (err) => {
    console.error(`⚠️  Socket error │ id: ${socket.id} │`, err.message);
  });
});

// ─── 7. Start Server ────────────────────────────────────────
const PORT = process.env.PORT || 4000;

httpServer.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║          GuestGuard Crisis Server            ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  HTTP  → http://localhost:${PORT}               ║`);
  console.log(`║  WS    → ws://localhost:${PORT}                 ║`);
  console.log(`║  Health→ http://localhost:${PORT}/health        ║`);
  console.log('╚══════════════════════════════════════════════╝\n');
});
