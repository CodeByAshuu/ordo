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

describe('Staff Queue Operations API', () => {
  let adminAuth;
  let staffAuth;
  let otherStaffAuth;
  let customer1Auth;
  let customer2Auth;
  let queueId;

  before(async () => {
    await mongoose.connect(env.mongoUri, { dbName: 'ordo_test' });
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Queue.deleteMany({}), Token.deleteMany({})]);
    adminAuth = await createAndLoginUser({
      name: 'Admin',
      email: 'admin@staff.test',
      role: 'admin',
    });
    staffAuth = await createAndLoginUser({
      name: 'Staff One',
      email: 'staff1@staff.test',
      role: 'staff',
    });
    otherStaffAuth = await createAndLoginUser({
      name: 'Staff Two',
      email: 'staff2@staff.test',
      role: 'staff',
    });
    customer1Auth = await createAndLoginUser({
      name: 'Customer 1',
      email: 'c1@staff.test',
      role: 'customer',
    });
    customer2Auth = await createAndLoginUser({
      name: 'Customer 2',
      email: 'c2@staff.test',
      role: 'customer',
    });

    const queue = await Queue.create({
      name: 'Counter 1',
      description: 'Main counter',
      createdBy: adminAuth.user.id,
      assignedStaff: [staffAuth.user.id],
    });
    queueId = queue._id.toString();

    await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer2Auth.token}`);
  });

  after(async () => {
    await Promise.all([User.deleteMany({}), Queue.deleteMany({}), Token.deleteMany({})]);
    await mongoose.connection.close();
  });

  it('denies customers and unassigned staff from staff operations', async () => {
    const custRes = await request(app)
      .get('/api/staff/queues')
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(custRes.status, 403);

    const unassignedRes = await request(app)
      .get(`/api/staff/queues/${queueId}`)
      .set('Authorization', `Bearer ${otherStaffAuth.token}`);
    assert.equal(unassignedRes.status, 403);
  });

  it('lists assigned queues and ordered waiting tokens', async () => {
    const listRes = await request(app)
      .get('/api/staff/queues')
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.queues.length, 1);
    assert.equal(listRes.body.data.queues[0].totalWaiting, 2);

    const detailsRes = await request(app)
      .get(`/api/staff/queues/${queueId}`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(detailsRes.status, 200);
    assert.equal(detailsRes.body.data.waitingTokens.length, 2);
    assert.equal(detailsRes.body.data.waitingTokens[0].tokenNumber, 1);
    assert.equal(detailsRes.body.data.waitingTokens[1].tokenNumber, 2);
  });

  it('executes Call Next, Recall, Mark as Served, and Skip transitions', async () => {
    // Call next -> token 1
    const call1 = await request(app)
      .post(`/api/staff/queues/${queueId}/call-next`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(call1.status, 200);
    assert.equal(call1.body.data.token.tokenNumber, 1);
    assert.equal(call1.body.data.token.status, 'serving');

    // Recall without changing status
    const recall = await request(app)
      .post(`/api/staff/queues/${queueId}/recall-current`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(recall.status, 200);
    assert.equal(recall.body.data.token.status, 'serving');
    assert.ok(recall.body.data.recalledAt);

    // Calling next while token 1 is serving should fail with 409
    const conflictCall = await request(app)
      .post(`/api/staff/queues/${queueId}/call-next`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(conflictCall.status, 409);

    // Mark as served
    const served = await request(app)
      .patch(`/api/staff/queues/${queueId}/serve-current`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(served.status, 200);
    assert.equal(served.body.data.token.status, 'served');
    assert.ok(served.body.data.token.servedAt);

    // Call next -> token 2, then skip
    const call2 = await request(app)
      .post(`/api/staff/queues/${queueId}/call-next`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(call2.status, 200);
    assert.equal(call2.body.data.token.tokenNumber, 2);

    const skipped = await request(app)
      .patch(`/api/staff/queues/${queueId}/skip-current`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(skipped.status, 200);
    assert.equal(skipped.body.data.token.status, 'skipped');

    // No waiting tokens left
    const emptyCall = await request(app)
      .post(`/api/staff/queues/${queueId}/call-next`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(emptyCall.status, 404);
  });

  it('prevents two simultaneous Call Next requests from serving the same token', async () => {
    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/staff/queues/${queueId}/call-next`)
        .set('Authorization', `Bearer ${staffAuth.token}`),
      request(app)
        .post(`/api/staff/queues/${queueId}/call-next`)
        .set('Authorization', `Bearer ${staffAuth.token}`),
    ]);

    const statuses = [resA.status, resB.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    const servingCount = await Token.countDocuments({ queue: queueId, status: 'serving' });
    assert.equal(servingCount, 1);
  });

  it('allows assigned staff to pause and resume their queue', async () => {
    const pauseRes = await request(app)
      .patch(`/api/staff/queues/${queueId}/pause`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(pauseRes.status, 200);
    assert.equal(pauseRes.body.data.queue.status, 'paused');

    const callWhilePaused = await request(app)
      .post(`/api/staff/queues/${queueId}/call-next`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(callWhilePaused.status, 400);

    const resumeRes = await request(app)
      .patch(`/api/staff/queues/${queueId}/resume`)
      .set('Authorization', `Bearer ${staffAuth.token}`);
    assert.equal(resumeRes.status, 200);
    assert.equal(resumeRes.body.data.queue.status, 'active');
  });
});
