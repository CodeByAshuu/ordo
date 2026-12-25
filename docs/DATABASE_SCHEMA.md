# Ordo — Database Schema

Ordo uses MongoDB with Mongoose.

## Entity Relationships

```mermaid
erDiagram
  USER ||--o{ QUEUE : "createdBy (admin)"
  USER }o--o{ QUEUE : "assignedStaff (staff)"
  QUEUE ||--o{ TOKEN : "contains"
  USER ||--o{ TOKEN : "customer"
```

## Collections

### 1. `User` (`server/src/models/User.js`)
- `name`: `String`, required, trimmed, max 100 chars
- `email`: `String`, required, unique, lowercase, trimmed
- `password`: `String`, required, min 8 chars, `select: false` (hashed with bcrypt before save)
- `role`: `String`, enum `['customer', 'staff', 'admin']`, default `'customer'`
- `isActive`: `Boolean`, default `true`
- `createdAt`, `updatedAt`: Managed by Mongoose `timestamps: true`

### 2. `Queue` (`server/src/models/Queue.js`)
- `name`: `String`, required, trimmed, max 120 chars
- `description`: `String`, trimmed, default `''`, max 500 chars
- `status`: `String`, enum `['active', 'paused', 'closed']`, default `'active'`
- `currentTokenNumber`: `Number`, default `0`, min `0`
- `averageServiceTimeMinutes`: `Number`, default `5`, min `1`, max `180`
- `createdBy`: `ObjectId` ref `'User'`, required
- `assignedStaff`: `[ObjectId]` ref `'User'`
- `createdAt`, `updatedAt`: Managed by Mongoose `timestamps: true`
- **Indexes**: `{ status: 1 }`, `{ createdBy: 1 }`

### 3. `Token` (`server/src/models/Token.js`)
- `queue`: `ObjectId` ref `'Queue'`, required
- `customer`: `ObjectId` ref `'User'`, required
- `tokenNumber`: `Number`, required, min `1`
- `status`: `String`, enum `['waiting', 'serving', 'served', 'skipped', 'cancelled']`, default `'waiting'`
- `joinedAt`: `Date`, default `Date.now`
- `servedAt`: `Date`, default `null`
- `createdAt`, `updatedAt`: Managed by Mongoose `timestamps: true`
- **Indexes**:
  - `{ queue: 1, tokenNumber: 1 }` (`unique: true`) — Guarantees unique token numbers per queue.
  - `{ queue: 1 }` (`unique: true, partialFilterExpression: { status: 'serving' }`) — Guarantees at most one `serving` token per queue under concurrent `call-next` requests.
  - `{ queue: 1, status: 1 }`
  - `{ queue: 1, customer: 1, status: 1 }`
