import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { protect } from '../src/middleware/authMiddleware.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { authorizeRoles } from '../src/middleware/roleMiddleware.js';
import User from '../src/models/User.js';

// Mount a test-only admin route on a separate Express app to verify authorizeRoles
const rbacTestApp = express();
rbacTestApp.get('/admin-only', protect, authorizeRoles('admin'), (_req, res) => {
  res.status(200).json({ success: true, message: 'Admin access granted' });
});
rbacTestApp.use(errorHandler);

describe('Authentication & RBAC API', () => {
  before(async () => {
    await mongoose.connect(env.mongoUri, { dbName: 'ordo_test' });
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  after(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  it('registers a new customer and hashes the password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'SecurePassword123',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.email, 'john@example.com');
    assert.equal(res.body.data.user.role, 'customer');
    assert.equal(res.body.data.user.password, undefined);

    const dbUser = await User.findOne({ email: 'john@example.com' }).select('+password');
    assert.ok(dbUser);
    assert.notEqual(dbUser.password, 'SecurePassword123');
    assert.ok(dbUser.password.startsWith('$2'));
  });

  it('always creates a customer even if role: admin is sent', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'SecurePassword123',
      role: 'admin',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.role, 'customer');
  });

  it('rejects registration with an existing email', async () => {
    await User.create({
      name: 'Existing',
      email: 'dup@example.com',
      password: 'SecurePassword123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'dup@example.com',
      password: 'SecurePassword123',
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  it('rejects invalid registration data', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: 'short',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('logs in with valid credentials and returns a JWT', async () => {
    await User.create({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'SecurePassword123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'SecurePassword123',
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'jane@example.com');
    assert.equal(res.body.data.user.password, undefined);
  });

  it('rejects login with incorrect password or non-existent email', async () => {
    await User.create({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'SecurePassword123',
    });

    const badPass = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'WrongPassword123',
    });
    assert.equal(badPass.status, 401);

    const noUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'SecurePassword123',
    });
    assert.equal(noUser.status, 401);
  });

  it('rejects login for inactive accounts', async () => {
    await User.create({
      name: 'Inactive User',
      email: 'inactive@example.com',
      password: 'SecurePassword123',
      isActive: false,
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'inactive@example.com',
      password: 'SecurePassword123',
    });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it('protects /api/auth/me against missing and invalid tokens', async () => {
    const noToken = await request(app).get('/api/auth/me');
    assert.equal(noToken.status, 401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);
  });

  it('returns current user on /api/auth/me with a valid token', async () => {
    await User.create({
      name: 'Auth User',
      email: 'auth@example.com',
      password: 'SecurePassword123',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'auth@example.com',
      password: 'SecurePassword123',
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`);

    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, 'auth@example.com');
    assert.equal(meRes.body.data.user.password, undefined);
  });

  it('enforces role-based authorization', async () => {
    await User.create({
      name: 'Customer',
      email: 'cust@example.com',
      password: 'SecurePassword123',
      role: 'customer',
    });
    await User.create({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'SecurePassword123',
      role: 'admin',
    });

    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'cust@example.com',
      password: 'SecurePassword123',
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'SecurePassword123',
    });

    const custRes = await request(rbacTestApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${custLogin.body.data.token}`);
    assert.equal(custRes.status, 403);

    const adminRes = await request(rbacTestApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminLogin.body.data.token}`);
    assert.equal(adminRes.status, 200);
  });
});
