# Ordo — API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require `Authorization: Bearer <JWT_TOKEN>`.

## Response Format

**Success:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success message",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Error message"
}
```

## Health

- `GET /api/health` (Public) — Returns API status, live Mongoose `database` state, and ISO `timestamp`.

## Authentication (`/api/auth`)

- `POST /api/auth/register` (Public) — Body: `{ name, email, password }`. Always creates a `customer` account (`201`).
- `POST /api/auth/login` (Public) — Body: `{ email, password }`. Returns `{ user, token }` (`200`).
- `GET /api/auth/me` (Authenticated) — Returns `{ user }` (`200`).

## Queues (`/api/queues`)

- `POST /api/queues` (Admin) — Body: `{ name, description?, averageServiceTimeMinutes? }` (`201`).
- `GET /api/queues` (Authenticated) — Lists all queues with `totalWaiting` and `estimatedWaitingTimeMinutes`.
- `GET /api/queues/:id` (Authenticated) — Returns queue details, `totalWaiting`, `currentlyServingToken`, `currentTokenNumber`, and `estimatedWaitingTimeMinutes`.
- `POST /api/queues/:id/join` (Customer) — Atomically allocates a token in an `active` queue (`201`).
- `GET /api/queues/:id/tokens` (Assigned Staff / Admin) — Lists tokens in the queue.
- `PATCH /api/queues/:id/pause` | `resume` | `close` (Admin) — Updates queue status.

## Tokens (`/api/tokens`)

- `GET /api/tokens/my` (Customer) — Returns the logged-in customer's tokens with `currentlyServingNumber`, `peopleAhead`, and `estimatedWaitMinutes`.
- `GET /api/tokens/:id` (Token Owner / Assigned Staff / Admin) — Returns token details.
- `PATCH /api/tokens/:id/cancel` (Token Owner) — Cancels a `waiting` token.

## Staff Operations (`/api/staff`)

All endpoints require `staff` role and assignment to the target queue:
- `GET /api/staff/queues` — Lists assigned queues.
- `GET /api/staff/queues/:id` — Assigned queue details, currently serving token, and ordered waiting tokens.
- `POST /api/staff/queues/:id/call-next` — Moves lowest-numbered `waiting` token to `serving`.
- `PATCH /api/staff/queues/:id/serve-current` — Marks `serving` token as `served` and sets `servedAt`.
- `PATCH /api/staff/queues/:id/skip-current` — Marks `serving` token as `skipped`.
- `POST /api/staff/queues/:id/recall-current` — Recalls `serving` token without changing status.
- `PATCH /api/staff/queues/:id/pause` | `resume` — Pauses or resumes an assigned queue.

## Admin (`/api/admin`)

All endpoints require `admin` role:
- `GET /api/admin/overview` — Summary metrics, 7-day served trend, queue performance, and recent activity.
- `GET /api/admin/queues` — All queues with populated `assignedStaff`.
- `PATCH /api/admin/queues/:id` — Updates queue details and `assignedStaff`.
- `GET /api/admin/staff` | `POST /api/admin/staff` | `PATCH /api/admin/staff/:id` — Staff directory, creation, and updates.
- `GET /api/admin/customers` | `PATCH /api/admin/customers/:id` — Customer directory and account activation/deactivation.
