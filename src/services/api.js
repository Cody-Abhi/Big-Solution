const API_BASE = 'http://localhost:4000';
const WS_URL = 'ws://localhost:4000/ws';

let socket = null;
let listeners = [];

export function getSocket() {
  return socket;
}

export function connectWebSocket({ role, name, room, incidentId, onMessage }) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    listenersFor.push(onMessage);
    return socket;
  }

  socket = new WebSocket(WS_URL);

  socket.onopen = () => {
    console.log('[WS] Connected to SafeStay backend');
    socket.send(JSON.stringify({ event: 'REGISTER', role, name, room, incidentId }));
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      for (const listener of listeners) listener(data);
    } catch {}
  };

  socket.onclose = () => console.log('[WS] Disconnected');
  socket.onerror = (e) => console.error('[WS] Error', e);

  listeners = onMessage ? [onMessage] : [];
  return socket;
}

export function addMessageListener(fn) {
  listeners.push(fn);
  return () => { listeners = listeners.filter(l => l !== fn); };
}

export function sendWsMessage(payload) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

// ─── REST API ─────────────────────────────────────────────────────────────────

export async function createIncident({ guestName, room, type, location }) {
  const res = await fetch(`${API_BASE}/api/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guestName, room, type, location }),
  });
  return res.json();
}

export async function getIncidents() {
  const res = await fetch(`${API_BASE}/api/incidents`);
  return res.json();
}

export async function getIncident(id) {
  const res = await fetch(`${API_BASE}/api/incidents/${id}`);
  return res.json();
}

export async function updateIncident(id, updates) {
  const res = await fetch(`${API_BASE}/api/incidents/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function resolveIncident(id) {
  const res = await fetch(`${API_BASE}/api/incidents/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function sendMessage(incidentId, { text, sender }) {
  const res = await fetch(`${API_BASE}/api/incidents/${incidentId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, sender }),
  });
  return res.json();
}

export async function getMessages(incidentId) {
  const res = await fetch(`${API_BASE}/api/incidents/${incidentId}/messages`);
  return res.json();
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return res.json();
}
