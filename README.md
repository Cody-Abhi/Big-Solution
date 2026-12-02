# SafeStay — Hospitality Safety & Crisis Response

SafeStay (also referred to as GuestGuard in the backend documentation) is a hospitality-focused safety and crisis-response application. Its frontend is a React single-page app, while a separate Node.js/Socket.IO service coordinates live emergency events between guests, staff and administrators.

## Core workflow

1. A guest reports an incident or emergency.
2. The backend routes the alert to staff and administrators.
3. Staff and administrators receive real-time incident updates.
4. An administrator can broadcast a high-priority alert, such as an evacuation instruction.

## Features represented in the repository

- React-based single-page frontend
- Firebase integration
- Google Maps integration in the frontend
- Client-side routing
- Zustand state management
- Progressive Web App tooling
- Separate Socket.IO backend for real-time event delivery
- Role-based socket rooms for guest, staff and admin
- Health-check endpoint for the backend

## Technology stack

### Frontend
- React 18
- Vite
- React Router
- Firebase
- Zustand
- Google Maps JavaScript integration
- Tailwind CSS
- Lucide icons
- Vite PWA plugin

### Backend
- Node.js
- Express
- Socket.IO

## Repository layout

```text
.
├── backend/             # Express + Socket.IO crisis event server
│   ├── server.js
│   └── README.md
├── src/                 # React application
├── index.html
├── package.json
└── package-lock.json
```

## Run locally

### 1. Frontend

```bash
npm install
npm run dev
```

Vite prints the local URL in the terminal.

### 2. Backend

In a second terminal:

```bash
cd backend
npm install
npm start
```

The backend listens on port 4000 by default. Its health endpoint is:

```text
http://localhost:4000/health
```

For backend socket events, role registration, and event payload examples, see [backend/README.md](backend/README.md).

## Configuration and security

- Configure Firebase and Google Maps using your own project credentials.
- Do not commit real API keys, service-account files, or private environment values.
- Restrict production CORS origins to the deployed frontend domain.
- The frontend HTML currently contains a placeholder Google Maps key; replace it with a properly restricted key configured for your own project.

## Development scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production frontend build |
| `npm run preview` | Preview the production build locally |

## Project status

This repository contains the application frontend and a separately documented real-time backend. Verify Firebase configuration, Maps credentials, production origins, and end-to-end event handling before deploying for real emergency use. This project is not a substitute for official emergency services.

## Contributing

Please open an issue to discuss a bug or proposed feature before submitting a pull request. Keep changes focused and include clear reproduction steps for fixes.
