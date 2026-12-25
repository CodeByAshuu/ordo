# Code0 / AI-Assisted Development Log

This document summarizes how AI-assisted development was used across Ordo, what was independently verified, and the outcomes.

## 1. Phase 1–2: Project Foundation & JWT Authentication
- **Assistance**: Scaffolded the modular MERN structure (`config`, `models`, `services`, `controllers`, `routes`, `middleware`, `validators`) and JWT + Zod authentication flow.
- **Verification**: Inspected `server/.env` handling, verified bcrypt password hashing in MongoDB, and ran 10 automated auth/RBAC tests.
- **Outcome**: Clean separation of concerns with 0 password leaks in API responses.

## 2. Phase 3–4: Concurrency-Safe Token Allocation & Call Next
- **Assistance**: Implemented atomic `$inc` token numbering in `queueService.js` and atomic `findOneAndUpdate` in `staffService.js`.
- **Verification**: Wrote concurrent `Promise.all` tests for both `POST /api/queues/:id/join` and `POST /api/staff/queues/:id/call-next`. The simultaneous `call-next` test exposed a race condition where two requests could both claim different tokens as `serving`.
- **Outcome**: Added a partial unique index on `Token` (`{ queue: 1 }`, `partialFilterExpression: { status: 'serving' }`) and `11000` conflict handling, resolving the race condition.

## 3. Phase 6: Real-Time Socket.IO Synchronization
- **Assistance**: Configured JWT-authenticated Socket.IO rooms (`queue:<queueId>`) and integrated `socket.io-client` into Customer, Staff, and Admin dashboards.
- **Verification**: Verified ESLint rules (`react-hooks/set-state-in-effect`, `exhaustive-deps`) and production Vite build.
- **Outcome**: Dashboards stay synchronized via REST-backed refreshes on `queue:updated` and reconnects without duplicate listeners.
