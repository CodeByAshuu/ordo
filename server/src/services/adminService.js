import Queue from '../models/Queue.js';
import Token from '../models/Token.js';
import User from '../models/User.js';
import { emitQueueEvent } from '../sockets/index.js';
import { ApiError } from '../utils/ApiError.js';

export async function getAdminOverview() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalQueues,
    activeQueues,
    customersWaiting,
    tokensServedToday,
    queues,
    servedTokensWithTimes,
    dailyServedAgg,
    recentTokens,
  ] = await Promise.all([
    Queue.countDocuments(),
    Queue.countDocuments({ status: 'active' }),
    Token.countDocuments({ status: 'waiting' }),
    Token.countDocuments({ status: 'served', servedAt: { $gte: startOfToday } }),
    Queue.find().select('name status averageServiceTimeMinutes').lean(),
    Token.find({ status: 'served', servedAt: { $ne: null } })
      .select('joinedAt servedAt')
      .lean(),
    Token.aggregate([
      { $match: { status: 'served', servedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$servedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Token.find()
      .populate('queue', 'name')
      .populate('customer', 'name email')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
  ]);

  let avgWaitMinutes = 0;
  if (servedTokensWithTimes.length > 0) {
    const totalMs = servedTokensWithTimes.reduce(
      (sum, t) => sum + Math.max(0, new Date(t.servedAt) - new Date(t.joinedAt)),
      0
    );
    avgWaitMinutes = Math.round(totalMs / servedTokensWithTimes.length / 60000);
  }

  const queuePerformance = await Promise.all(
    queues.map(async (q) => {
      const [waiting, served, skipped, cancelled] = await Promise.all([
        Token.countDocuments({ queue: q._id, status: 'waiting' }),
        Token.countDocuments({ queue: q._id, status: 'served' }),
        Token.countDocuments({ queue: q._id, status: 'skipped' }),
        Token.countDocuments({ queue: q._id, status: 'cancelled' }),
      ]);
      return {
        id: q._id.toString(),
        name: q.name,
        status: q.status,
        waiting,
        served,
        skipped,
        cancelled,
      };
    })
  );

  return {
    summary: {
      totalQueues,
      activeQueues,
      customersWaiting,
      tokensServedToday,
      avgWaitMinutes,
    },
    dailyTrend: dailyServedAgg.map((d) => ({ date: d._id, count: d.count })),
    queuePerformance,
    recentActivity: recentTokens.map((t) => ({
      id: t._id.toString(),
      tokenNumber: t.tokenNumber,
      status: t.status,
      queueName: t.queue?.name || 'Queue',
      customerName: t.customer?.name || 'Customer',
      updatedAt: t.updatedAt,
    })),
  };
}

export async function getAdminQueues() {
  const queues = await Queue.find()
    .populate('assignedStaff', 'name email isActive')
    .sort({ createdAt: -1 })
    .lean();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  return Promise.all(
    queues.map(async (q) => {
      const [totalWaiting, servedToday] = await Promise.all([
        Token.countDocuments({ queue: q._id, status: 'waiting' }),
        Token.countDocuments({ queue: q._id, status: 'served', servedAt: { $gte: startOfToday } }),
      ]);
      return { ...q, totalWaiting, servedToday };
    })
  );
}

export async function updateQueueByAdmin(queueId, updates) {
  const queue = await Queue.findById(queueId);
  if (!queue) {
    throw new ApiError(404, 'Queue not found');
  }

  if (updates.assignedStaff) {
    const validStaff = await User.find({
      _id: { $in: updates.assignedStaff },
      role: 'staff',
    }).select('_id');
    queue.assignedStaff = validStaff.map((s) => s._id);
  }

  if (updates.name !== undefined) queue.name = updates.name;
  if (updates.description !== undefined) queue.description = updates.description;
  if (updates.averageServiceTimeMinutes !== undefined) {
    queue.averageServiceTimeMinutes = updates.averageServiceTimeMinutes;
  }

  await queue.save();
  await queue.populate('assignedStaff', 'name email isActive');
  emitQueueEvent(queueId, 'queue:updated', { status: queue.status });

  return queue;
}

export async function getStaffDirectory() {
  const staffList = await User.find({ role: 'staff' }).sort({ createdAt: -1 }).lean();
  const queues = await Queue.find().select('name assignedStaff').lean();

  return staffList.map((s) => {
    const assignedQueues = queues
      .filter((q) => q.assignedStaff?.some((id) => id.toString() === s._id.toString()))
      .map((q) => ({ id: q._id.toString(), name: q.name }));

    return {
      id: s._id.toString(),
      name: s.name,
      email: s.email,
      role: s.role,
      isActive: s.isActive,
      createdAt: s.createdAt,
      assignedQueues,
    };
  });
}

export async function createStaffAccount({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const staff = await User.create({
    name,
    email,
    password,
    role: 'staff',
    isActive: true,
  });

  return staff.toSafeObject();
}

export async function updateUserByAdmin(userId, expectedRole, updates) {
  const user = await User.findOne({ _id: userId, role: expectedRole });
  if (!user) {
    throw new ApiError(404, `${expectedRole} account not found`);
  }

  if (updates.email && updates.email !== user.email) {
    const dup = await User.findOne({ email: updates.email });
    if (dup) throw new ApiError(409, 'Email is already in use.');
    user.email = updates.email;
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.isActive !== undefined) user.isActive = updates.isActive;

  await user.save();
  return user.toSafeObject();
}

export async function getCustomerDirectory() {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean();

  return Promise.all(
    customers.map(async (c) => {
      const [totalTokens, activeTokens] = await Promise.all([
        Token.countDocuments({ customer: c._id }),
        Token.countDocuments({ customer: c._id, status: { $in: ['waiting', 'serving'] } }),
      ]);
      return {
        id: c._id.toString(),
        name: c.name,
        email: c.email,
        isActive: c.isActive,
        createdAt: c.createdAt,
        totalTokens,
        activeTokens,
      };
    })
  );
}
