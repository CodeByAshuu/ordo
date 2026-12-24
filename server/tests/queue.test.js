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

describe('Core Queue Engine API', () => {
  let adminAuth;
  let customer1Auth;
  let customer2Auth;

  before(async () => {
    await mongoose.connect(env.mongoUri, { dbName: 'ordo_test' });
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Queue.deleteMany({}), Token.deleteMany({})]);
    adminAuth = await createAndLoginUser({
      name: 'Admin User',
      email: 'admin@ordo.test',
      role: 'admin',
    });
    customer1Auth = await createAndLoginUser({
      name: 'Customer One',
      email: 'c1@ordo.test',
      role: 'customer',
    });
    customer2Auth = await createAndLoginUser({
      name: 'Customer Two',
      email: 'c2@ordo.test',
      role: 'customer',
    });
  });

  after(async () => {
    await Promise.all([User.deleteMany({}), Queue.deleteMany({}), Token.deleteMany({})]);
    await mongoose.connection.close();
  });

  it('allows admin to create a queue and blocks non-admins', async () => {
    const custRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${customer1Auth.token}`)
      .send({ name: 'General Counter' });
    assert.equal(custRes.status, 403);

    const adminRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({
        name: 'General Counter',
        description: 'Main service desk',
        averageServiceTimeMinutes: 4,
      });

    assert.equal(adminRes.status, 201);
    assert.equal(adminRes.body.data.queue.name, 'General Counter');
    assert.equal(adminRes.body.data.queue.status, 'active');
    assert.equal(adminRes.body.data.queue.currentTokenNumber, 0);
  });

  it('allows customers to join a queue with unique sequential token numbers', async () => {
    const queueRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ name: 'Desk A' });
    const queueId = queueRes.body.data.queue._id;

    const join1 = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(join1.status, 201);
    assert.equal(join1.body.data.token.tokenNumber, 1);
    assert.equal(join1.body.data.token.status, 'waiting');

    const join2 = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer2Auth.token}`);
    assert.equal(join2.status, 201);
    assert.equal(join2.body.data.token.tokenNumber, 2);

    const detailsRes = await request(app)
      .get(`/api/queues/${queueId}`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(detailsRes.status, 200);
    assert.equal(detailsRes.body.data.totalWaiting, 2);
    assert.equal(detailsRes.body.data.currentTokenNumber, 2);
    assert.equal(detailsRes.body.data.estimatedWaitingTimeMinutes, 10);
  });

  it('allocates unique token numbers under concurrent join requests', async () => {
    const queueRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ name: 'Concurrent Desk' });
    const queueId = queueRes.body.data.queue._id;

    const customers = await Promise.all(
      [3, 4, 5, 6, 7].map((n) =>
        createAndLoginUser({
          name: `Customer ${n}`,
          email: `c${n}@ordo.test`,
          role: 'customer',
        })
      )
    );

    const joinResponses = await Promise.all(
      customers.map((c) =>
        request(app)
          .post(`/api/queues/${queueId}/join`)
          .set('Authorization', `Bearer ${c.token}`)
      )
    );

    for (const res of joinResponses) {
      assert.equal(res.status, 201);
    }

    const tokenNumbers = joinResponses.map((r) => r.body.data.token.tokenNumber);
    const uniqueNumbers = new Set(tokenNumbers);
    assert.equal(uniqueNumbers.size, 5);
    assert.deepEqual([...uniqueNumbers].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
  });

  it('prevents duplicate active tokens for the same customer in a queue', async () => {
    const queueRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ name: 'Desk B' });
    const queueId = queueRes.body.data.queue._id;

    const first = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(first.status, 201);

    const second = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(second.status, 409);
  });

  it('rejects joining paused or closed queues', async () => {
    const queueRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ name: 'Desk C' });
    const queueId = queueRes.body.data.queue._id;

    await request(app)
      .patch(`/api/queues/${queueId}/pause`)
      .set('Authorization', `Bearer ${adminAuth.token}`);

    const pausedJoin = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(pausedJoin.status, 400);

    await request(app)
      .patch(`/api/queues/${queueId}/close`)
      .set('Authorization', `Bearer ${adminAuth.token}`);

    const closedJoin = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(closedJoin.status, 400);
  });

  it('allows token owner to cancel a waiting token and excludes it from waiting count', async () => {
    const queueRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ name: 'Desk D' });
    const queueId = queueRes.body.data.queue._id;

    const joinRes = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    const tokenId = joinRes.body.data.token._id;

    // Another customer cannot cancel it
    const otherCancel = await request(app)
      .patch(`/api/tokens/${tokenId}/cancel`)
      .set('Authorization', `Bearer ${customer2Auth.token}`);
    assert.equal(otherCancel.status, 403);

    const cancelRes = await request(app)
      .patch(`/api/tokens/${tokenId}/cancel`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.data.token.status, 'cancelled');

    const detailsRes = await request(app)
      .get(`/api/queues/${queueId}`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(detailsRes.body.data.totalWaiting, 0);
  });

  it('enforces token privacy, invalid ObjectId, and non-existent queue handling', async () => {
    const queueRes = await request(app)
      .post('/api/queues')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({ name: 'Desk E' });
    const queueId = queueRes.body.data.queue._id;

    const joinRes = await request(app)
      .post(`/api/queues/${queueId}/join`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    const tokenId = joinRes.body.data.token._id;

    // Customer 2 cannot view Customer 1's token
    const privateRes = await request(app)
      .get(`/api/tokens/${tokenId}`)
      .set('Authorization', `Bearer ${customer2Auth.token}`);
    assert.equal(privateRes.status, 403);

    // Invalid ObjectId
    const invalidIdRes = await request(app)
      .get('/api/queues/not-a-valid-id')
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(invalidIdRes.status, 400);

    // Non-existent valid ObjectId
    const fakeId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await request(app)
      .get(`/api/queues/${fakeId}`)
      .set('Authorization', `Bearer ${customer1Auth.token}`);
    assert.equal(notFoundRes.status, 404);
  });
});
