import Queue from '../models/Queue.js';
import Token, { ACTIVE_TOKEN_STATUSES } from '../models/Token.js';
import { emitQueueEvent } from '../sockets/index.js';
import { ApiError } from '../utils/ApiError.js';

const DEFAULT_SERVICE_TIME_MINUTES = 5;

function calculateEstimatedWaitMinutes(waitingCount, averageServiceTimeMinutes) {
  const duration = averageServiceTimeMinutes || DEFAULT_SERVICE_TIME_MINUTES;
  return waitingCount * duration;
}

export async function createQueue({ name, description, averageServiceTimeMinutes, adminId }) {
  const queue = await Queue.create({
    name,
    description,
    ...(averageServiceTimeMinutes ? { averageServiceTimeMinutes } : {}),
    createdBy: adminId,
  });

  return queue;
}

export async function listQueues() {
  const queues = await Queue.find().sort({ createdAt: -1 }).lean();

  const enriched = await Promise.all(
    queues.map(async (queue) => {
      const totalWaiting = await Token.countDocuments({
        queue: queue._id,
        status: 'waiting',
      });
      return {
        ...queue,
        totalWaiting,
        estimatedWaitingTimeMinutes: calculateEstimatedWaitMinutes(
          totalWaiting,
          queue.averageServiceTimeMinutes
        ),
      };
    })
  );

  return enriched;
}

export async function getQueueDetails(queueId) {
  const queue = await Queue.findById(queueId).lean();
  if (!queue) {
    throw new ApiError(404, 'Queue not found');
  }

  const [totalWaiting, currentlyServingToken] = await Promise.all([
    Token.countDocuments({ queue: queueId, status: 'waiting' }),
    Token.findOne({ queue: queueId, status: 'serving' })
      .populate('customer', 'name email')
      .lean(),
  ]);

  return {
    queue: {
      id: queue._id.toString(),
      name: queue.name,
      description: queue.description,
      status: queue.status,
      currentTokenNumber: queue.currentTokenNumber,
      averageServiceTimeMinutes: queue.averageServiceTimeMinutes,
      createdAt: queue.createdAt,
      updatedAt: queue.updatedAt,
    },
    totalWaiting,
    currentlyServingToken: currentlyServingToken || null,
    currentTokenNumber: queue.currentTokenNumber,
    estimatedWaitingTimeMinutes: calculateEstimatedWaitMinutes(
      totalWaiting,
      queue.averageServiceTimeMinutes
    ),
  };
}

export async function joinQueue({ queueId, customerId }) {
  const existingActiveToken = await Token.findOne({
    queue: queueId,
    customer: customerId,
    status: { $in: ACTIVE_TOKEN_STATUSES },
  });

  if (existingActiveToken) {
    throw new ApiError(409, 'You already have an active token in this queue.');
  }

  // Atomically increment currentTokenNumber only if the queue is active.
  const updatedQueue = await Queue.findOneAndUpdate(
    { _id: queueId, status: 'active' },
    { $inc: { currentTokenNumber: 1 } },
    { new: true }
  );

  if (!updatedQueue) {
    const queue = await Queue.findById(queueId).select('status');
    if (!queue) {
      throw new ApiError(404, 'Queue not found');
    }
    throw new ApiError(400, `Cannot join a ${queue.status} queue.`);
  }

  try {
    const token = await Token.create({
      queue: queueId,
      customer: customerId,
      tokenNumber: updatedQueue.currentTokenNumber,
      status: 'waiting',
      joinedAt: new Date(),
    });

    emitQueueEvent(queueId, 'token:joined', { token });
    emitQueueEvent(queueId, 'queue:updated', { status: updatedQueue.status });

    return token;
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'Token allocation conflict. Please try again.');
    }
    throw error;
  }
}

export async function getQueueTokens({ queueId, user }) {
  const queue = await Queue.findById(queueId);
  if (!queue) {
    throw new ApiError(404, 'Queue not found');
  }

  if (user.role === 'staff') {
    const isAssigned = queue.assignedStaff.some((staffId) => staffId.toString() === user.id);
    if (!isAssigned) {
      throw new ApiError(403, 'You are not assigned to manage this queue.');
    }
  }

  const tokens = await Token.find({ queue: queueId })
    .populate('customer', 'name email')
    .sort({ tokenNumber: 1 })
    .lean();

  return tokens;
}

export async function updateQueueStatus({ queueId, nextStatus }) {
  const queue = await Queue.findById(queueId);
  if (!queue) {
    throw new ApiError(404, 'Queue not found');
  }

  if (queue.status === 'closed' && nextStatus === 'active') {
    throw new ApiError(400, 'Closed queues cannot be resumed.');
  }

  queue.status = nextStatus;
  await queue.save();

  if (nextStatus === 'paused') {
    emitQueueEvent(queueId, 'queue:paused', { status: queue.status });
  } else if (nextStatus === 'active') {
    emitQueueEvent(queueId, 'queue:resumed', { status: queue.status });
  }
  emitQueueEvent(queueId, 'queue:updated', { status: queue.status });

  return queue;
}
