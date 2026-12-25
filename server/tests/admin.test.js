import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import Queue from '../src/models/Queue.js';
import Token from '../src/models/Token.js';
import User from '../src/models/User.js';

async function createAndLoginUser({ name, email, role = 'customer' }) {
  await User.create({
    name,
    email,
    password: 'SecurePassword123',
    role,
  });

  const res = await request(app).post('/api/auth/login').send({
    email,
    password: 'SecurePassword123',
  });

  return {
    user: res.body.data.user,
    token: res.body.data.token,
  };
}

describe('Admin Dashboard & Management API', () => {
  let adminAuth;
  let staffAuth;
  let customerAuth;

  before(async () => {
    await mongoose.connect(env.mongoUri, { dbName: 'ordo_test' });
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Queue.deleteMany({}), Token.deleteMany({})]);
    adminAuth = await createAndLoginUser({
      name: 'Admin User',
      email: 'admin@admin.test',
      role: 'admin',
    });
    staffAuth = await createAndLoginUser({
      name: 'Staff User',
      email: 'staff@admin.test',
      role: 'staff',
    });
    customerAuth = await createAndLoginUser({
      name: 'Customer User',
      email: 'cust@admin.test',
      role: 'customer',
    });
  });

  after(async () => {
    await Promise.all([User.deleteMany({}), Queue.deleteMany({}), Token.deleteMany({})]);
    await mongoose.connection.close();
  });

  it('enforces admin-only access on /api/admin routes', async () => {
    const custRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerAuth.token}`);
    assert.equal(custRes.status, 403);

    const staffRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(staffRes.status, 403);
  });

  it('returns accurate overview analytics from database records', async () => {
    const queue = await Queue.create({
      name: 'Analytics Desk',
      createdBy: adminAuth.user.id,
      assignedStaff: [staffAuth.user.id],
    });

    await request(app)
      .post(`/api/queues/${queue._id}/join`)
      .set('Authorization', `Bearer ${customerAuth.token}`);

    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminAuth.token}`);

    assert.equal(overviewRes.status, 200);
    assert.equal(overviewRes.body.data.summary.totalQueues, 1);
    assert.equal(overviewRes.body.data.summary.activeQueues, 1);
    assert.equal(overviewRes.body.data.summary.customersWaiting, 1);
    assert.equal(overviewRes.body.data.queuePerformance.length, 1);
    assert.equal(overviewRes.body.data.recentActivity.length, 1);
  });

  it('allows admin to update queue details and assign staff', async () => {
    const queue = await Queue.create({
      name: 'Old Name',
      createdBy: adminAuth.user.id,
    });

    const updateRes = await request(app)
      .patch(`/api/admin/queues/${queue._id}`)
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({
        name: 'Updated Desk',
        averageServiceTimeMinutes: 8,
        assignedStaff: [staffAuth.user.id],
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.queue.name, 'Updated Desk');
    assert.equal(updateRes.body.data.queue.assignedStaff.length, 1);
    assert.equal(updateRes.body.data.queue.assignedStaff[0].email, 'staff@admin.test');
  });

  it('allows admin to create, list, and toggle staff accounts without exposing passwords', async () => {
    const createRes = await request(app)
      .post('/api/admin/staff')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({
        name: 'New Staff',
        email: 'newstaff@admin.test',
        password: 'SecurePassword123',
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.staff.role, 'staff');
    assert.equal(createRes.body.data.staff.password, undefined);

    const toggleRes = await request(app)
      .patch(`/api/admin/staff/${createRes.body.data.staff.id}`)
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ isActive: false });

    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.data.staff.isActive, false);
  });

  it('allows admin to list and toggle customer accounts', async () => {
    const listRes = await request(app)
      .get('/api/admin/customers')
      .set('Authorization', `Bearer ${adminAuth.token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.customers.length, 1);

    const toggleRes = await request(app)
      .patch(`/api/admin/customers/${customerAuth.user.id}`)
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ isActive: false });

    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.data.customer.isActive, false);
  });
});
