# Ordo — System Architecture

## High-Level Architecture

Ordo is a MERN (MongoDB, Express.js, React, Node.js) application with REST APIs as the source of truth and Socket.IO for real-time state synchronization.

```mermaid
flowchart LR
  Client["React + Vite Client (Tailwind, Axios, Socket.IO Client)"]
  API["Express.js REST API (/api/*)"]
  Socket["Socket.IO Server (JWT Auth + Queue Rooms)"]
  DB["MongoDB (Mongoose)"]

  Client -->|"HTTP + Bearer JWT"| API
  Client <-->|"WebSocket + JWT"| Socket
  API --> DB
  API -->|"Emit after DB write"| Socket
```

## Directory Structure

- `client/src/`:
  - `context/AuthContext.jsx` & `hooks/useAuth.js`: Centralized authentication state and session hydration.
  - `services/`: Axios instance (`api.js`), `authService.js`, `customerService.js`, `staffService.js`, `adminService.js`, `socket.js`.
  - `components/`: `Navbar.jsx`, `AuthLayout.jsx`, `ProtectedRoute.jsx`.
  - `pages/`: `LandingPage.jsx`, `LoginPage.jsx`, `SignupPage.jsx`, `NotFoundPage.jsx`, `customer/CustomerDashboard.jsx`, `staff/StaffDashboard.jsx`, `admin/AdminDashboard.jsx`.
- `server/src/`:
  - `config/`: `env.js` (dotenv), `db.js` (Mongoose connection).
  - `models/`: `User.js`, `Queue.js`, `Token.js`.
  - `middleware/`: `authMiddleware.js` (`protect`), `roleMiddleware.js` (`authorizeRoles`), `errorHandler.js`.
  - `validators/`: Zod schemas (`authValidator.js`, `queueValidator.js`, `adminValidator.js`).
  - `services/`: Business logic (`authService.js`, `queueService.js`, `tokenService.js`, `staffService.js`, `adminService.js`).
  - `controllers/` & `routes/`: Thin HTTP handlers and route definitions.
  - `sockets/index.js`: Socket.IO initialization, JWT handshake verification, and `emitQueueEvent()`.

## Real-Time Event Flow

1. Client authenticates via `POST /api/auth/login` and stores the JWT.
2. Client connects to Socket.IO with `auth: { token }` and emits `queue:join-room` for relevant queues.
3. Mutations (join, call-next, serve, skip, cancel, pause, resume) go through REST APIs.
4. After a successful MongoDB write, the service calls `emitQueueEvent(queueId, eventName, payload)` to notify subscribed clients.
5. Clients refresh their state from REST APIs on `queue:updated` and on socket reconnection.
