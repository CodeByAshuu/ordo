import Queue from '../models/Queue.js';
import Token from '../models/Token.js';
import { emitQueueEvent } from '../sockets/index.js';
import { ApiError } from '../utils/ApiError.js';
import { updateQueueStatus } from './queueService.js';

function getStartOfToday() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return start;
}

async function getAssignedQueueOrThrow(queueId, staffId) {
  const queue = await Queue.findById(queueId);
  if (!queue) {
    throw new ApiError(404, 'Queue not found');
  }

  const isAssigned = queue.assignedStaff.some((id) => id.toString() === staffId);
  if (!isAssigned) {
    throw new ApiError(403, 'You are not assigned to manage this queue.');
  }

  return queue;
}

export async function getAssignedQueues(staffId) {
  const queues = await Queue.find({ assignedStaff: staffId }).sort({ createdAt: -1 }).lean();
  const startOfToday = getStartOfToday();

  const enriched = await Promise.all(
    queues.map(async (queue) => {
      const [totalWaiting, currentlyServingToken, servedToday] = await Promise.all([
        Token.countDocuments({ queue: queue._id, status: 'waiting' }),
        Token.findOne({ queue: queue._id, status: 'serving' })
          .populate('customer', 'name email')
          .lean(),
        Token.countDocuments({
          queue: queue._id,
          status: 'served',
          servedAt: { $gte: startOfToday },
        }),
      ]);

      return {
        ...queue,
        totalWaiting,
        currentlyServingToken: currentlyServingToken || null,
        servedToday,
      };
    })
  );

  return enriched;
}

export async function getAssignedQueueDetails(queueId, staffId) {
  const queue = await getAssignedQueueOrThrow(queueId, staffId);
  const startOfToday = getStartOfToday();

  const [currentlyServingToken, waitingTokens, servedToday] = await Promise.all([
    Token.findOne({ queue: queueId, status: 'serving' })
      .populate('customer', 'name email')
      .lean(),
    Token.find({ queue: queueId, status: 'waiting' })
      .populate('customer', 'name email')
      .sort({ tokenNumber: 1 })
      .lean(),
    Token.countDocuments({
      queue: queueId,
      status: 'served',
      servedAt: { $gte: startOfToday },
    }),
  ]);

  return {
    queue,
    currentlyServingToken: currentlyServingToken || null,
    waitingTokens,
    totalWaiting: waitingTokens.length,
    servedToday,
  };
}

export async function callNextToken(queueId, staffId) {
  const queue = await getAssignedQueueOrThrow(queueId, staffId);

  if (queue.status !== 'active') {
    throw new ApiError(400, `Cannot call next token while queue is ${queue.status}.`);
  }

  const existingServing = await Token.findOne({ queue: queueId, status: 'serving' });
  if (existingServing) {
    throw new ApiError(
      409,
      `Token #${existingServing.tokenNumber} is currently being served. Mark it served or skip it first.`
    );
  }

  // Atomically claim the lowest-numbered waiting token to prevent race conditions.
  let nextToken;
  try {
    nextToken = await Token.findOneAndUpdate(
      { queue: queueId, status: 'waiting' },
      { $set: { status: 'serving' } },
      { sort: { tokenNumber: 1 }, returnDocument: 'after' }
    ).populate('customer', 'name email');
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'Another token is already being served in this queue.');
    }
    throw error;
  }

  if (!nextToken) {
    throw new ApiError(404, 'No waiting tokens in this queue.');
  }

  emitQueueEvent(queueId, 'token:called', { token: nextToken });
  emitQueueEvent(queueId, 'queue:updated');

  return nextToken;
}

export async function markCurrentTokenServed(queueId, staffId) {
  await getAssignedQueueOrThrow(queueId, staffId);

  const servedToken = await Token.findOneAndUpdate(
    { queue: queueId, status: 'serving' },
    { $set: { status: 'served', servedAt: new Date() } },
    { returnDocument: 'after' }
  ).populate('customer', 'name email');

  if (!servedToken) {
    throw new ApiError(404, 'No token is currently being served.');
  }

  emitQueueEvent(queueId, 'token:served', { token: servedToken });
  emitQueueEvent(queueId, 'queue:updated');

  return servedToken;
}

export async function skipCurrentToken(queueId, staffId) {
  await getAssignedQueueOrThrow(queueId, staffId);

  const skippedToken = await Token.findOneAndUpdate(
    { queue: queueId, status: 'serving' },
    { $set: { status: 'skipped' } },
    { returnDocument: 'after' }
  ).populate('customer', 'name email');

  if (!skippedToken) {
    throw new ApiError(404, 'No token is currently being served.');
  }

  emitQueueEvent(queueId, 'token:skipped', { token: skippedToken });
  emitQueueEvent(queueId, 'queue:updated');

  return skippedToken;
}

export async function recallCurrentToken(queueId, staffId) {
  await getAssignedQueueOrThrow(queueId, staffId);

  const currentToken = await Token.findOne({ queue: queueId, status: 'serving' })
    .populate('customer', 'name email')
    .lean();

  if (!currentToken) {
    throw new ApiError(404, 'No token is currently being served.');
  }

  emitQueueEvent(queueId, 'token:called', { token: currentToken, recalled: true });

  return {
    token: currentToken,
    recalledAt: new Date().toISOString(),
  };
}

export async function setAssignedQueueStatus(queueId, staffId, nextStatus) {
  await getAssignedQueueOrThrow(queueId, staffId);
  return updateQueueStatus({ queueId, nextStatus });
}
