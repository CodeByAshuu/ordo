# Ordo

**Ordo** is a modern real-time queue management platform built with the MERN stack (MongoDB, Express.js, React, Node.js) and Socket.IO.

## Key Features

- **Role-Based Access Control (RBAC)**: Separate workflows for `customer`, `staff`, and `admin` roles with JWT authentication and bcrypt password hashing.
- **Concurrency-Safe Queue Engine**: Atomic token allocation (`$inc`) and MongoDB unique indexes prevent duplicate token numbers and simultaneous `call-next` race conditions.
- **Real-Time Updates**: JWT-authenticated Socket.IO rooms (`queue:<queueId>`) keep Customer, Staff, and Admin dashboards synchronized.
- **Role-Specific Dashboards**:
  - **Customer**: Browse/search queues, join queues, track live token progress & estimated wait time, cancel waiting tokens, and view history.
  - **Staff**: Manage assigned queues, Call Next, Mark as Served, Skip, Recall, and Pause/Resume.
  - **Admin**: Overview metrics, queue lifecycle & staff assignment, staff/customer account management, and 7-day/queue-wise analytics.

## Screenshots

> _Screenshots placeholder — add UI captures of Login, Customer Dashboard, Staff Control Desk, and Admin Console before final submission._

## Tech Stack

- **Frontend**: React 19 (Vite), Tailwind CSS v4, React Router DOM, Axios, Lucide React, Socket.IO Client
- **Backend**: Node.js, Express.js, MongoDB (Mongoose), Socket.IO, Zod, JWT, bcrypt
- **Tooling**: ESLint, Prettier, Nodemon, Concurrently, Supertest (`node:test`)

## Architecture Overview

```mermaid
flowchart LR
  Client["React + Vite Client"] -->|"REST API (JWT)"| Server["Express.js Server"]
  Client <-->|"Socket.IO (JWT + Rooms)"| Server
  Server --> DB["MongoDB (Mongoose)"]
```

## User Roles

| Role | Capabilities |
|---|---|
| `customer` | Browse active queues, join queues, track active tokens, cancel waiting tokens, view history |
| `staff` | View assigned queues, Call Next, Mark as Served, Skip, Recall, Pause/Resume assigned queues |
| `admin` | Create/edit/pause/close queues, assign staff, create/toggle staff & customer accounts, view analytics |

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas URI)

### Installation

```bash
npm install
npm install --prefix client
npm install --prefix server
```

### Environment Configuration

Copy the example environment files and fill in your values:

- `server/.env` (see [server/.env.example](server/.env.example)): `PORT`, `NODE_ENV`, `MONGO_URI`, `CLIENT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`
- `client/.env` (see [client/.env.example](client/.env.example)): `VITE_API_BASE_URL`

### Running the Application

```bash
# Run both server and client concurrently
npm run dev

# Run individually
npm run dev:server
npm run dev:client

# Lint, build, and test
npm run lint
npm run build
npm test --prefix server
```

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Testing & QA](docs/TESTING.md)
- [Code0 / AI Development Log](docs/CODE0_USAGE.md)

## Testing & Known Limitations

- **Backend Tests**: 27/27 integration tests passing (`npm test --prefix server`) against an isolated `ordo_test` database.
- **Lint & Build**: `npm run lint` passes with 0 errors/warnings; `npm run build` succeeds.
- **Known Limitations**: Frontend JWTs are stored in `localStorage` (`ordo_token`) for this prototype; production deployments should consider `HttpOnly`, `Secure`, `SameSite` cookies.
