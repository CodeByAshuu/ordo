# Ordo — Testing & Quality Assurance

## Testing Approach

Backend integration tests use Node.js's built-in test runner (`node:test`, `node:assert/strict`) with `supertest` against an isolated `ordo_test` MongoDB database. Tests run sequentially (`--test-concurrency=1`) so suites do not interfere with each other's test data.

## Commands

```bash
# Run all backend integration tests
npm test --prefix server

# Run ESLint across server and client
npm run lint

# Build frontend for production
npm run build
```

## Test Suites & Results

**Total: 27/27 tests passing across 4 suites**

1. **Authentication & RBAC (`server/tests/auth.test.js` — 10 tests)**
   - Customer registration & bcrypt password hashing
   - Public registration ignoring `role: "admin"` and enforcing `customer`
   - Duplicate email rejection (`409`) & invalid input rejection (`400`)
   - Login (`200`), invalid credentials (`401`), and inactive account rejection (`403`)
   - `/api/auth/me` token validation (`401` / `200`) and `authorizeRoles` enforcement (`403` / `200`)
2. **Core Queue Engine (`server/tests/queue.test.js` — 7 tests)**
   - Admin queue creation & non-admin rejection (`403`)
   - Sequential token allocation & queue details calculation
   - 5-way concurrent `Promise.all` token allocation (unique tokens `1..5`)
   - Duplicate active token prevention (`409`)
   - Paused/closed queue join rejection (`400`)
   - Token cancellation & exclusion from waiting count
   - Token privacy (`403`), invalid ObjectId (`400`), and non-existent queue (`404`)
3. **Staff Queue Operations (`server/tests/staff.test.js` — 5 tests)**
   - Role & queue assignment enforcement (`403`)
   - Ordered waiting tokens listing
   - Call Next, Recall, Mark as Served (`servedAt`), and Skip transitions
   - Simultaneous Call Next race condition prevention (`[200, 409]`)
   - Pause & resume by assigned staff
4. **Admin Dashboard & Management (`server/tests/admin.test.js` — 5 tests)**
   - Admin-only RBAC (`403` for customer/staff)
   - Overview analytics accuracy against DB records
   - Queue editing & staff assignment
   - Staff creation (no password exposure) & account toggling
   - Customer directory & account toggling

## Known Limitations

- Frontend JWTs are stored in `localStorage` (`ordo_token`) for this prototype, which is accessible to JavaScript (XSS exposure). Production deployments should consider `HttpOnly`, `Secure`, `SameSite` cookies.
- Mongoose logs a deprecation warning for `{ new: true }` in `findOneAndUpdate` calls in `queueService.js`.
