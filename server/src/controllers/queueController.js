import {
  createQueue,
  getQueueDetails,
  getQueueTokens,
  joinQueue,
  listQueues,
  updateQueueStatus,
} from '../services/queueService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createQueueHandler = asyncHandler(async (req, res) => {
  const queue = await createQueue({
    ...req.body,
    adminId: req.user.id,
  });
  res.status(201).json(new ApiResponse(201, { queue }, 'Queue created successfully'));
});

export const listQueuesHandler = asyncHandler(async (_req, res) => {
  const queues = await listQueues();
  res.status(200).json(new ApiResponse(200, { queues }, 'Queues retrieved successfully'));
});

export const getQueueDetailsHandler = asyncHandler(async (req, res) => {
  const details = await getQueueDetails(req.params.id);
  res.status(200).json(new ApiResponse(200, details, 'Queue details retrieved successfully'));
});

export const joinQueueHandler = asyncHandler(async (req, res) => {
  const token = await joinQueue({
    queueId: req.params.id,
    customerId: req.user.id,
  });
  res.status(201).json(new ApiResponse(201, { token }, 'Joined queue successfully'));
});

export const getQueueTokensHandler = asyncHandler(async (req, res) => {
  const tokens = await getQueueTokens({
    queueId: req.params.id,
    user: req.user,
  });
  res.status(200).json(new ApiResponse(200, { tokens }, 'Queue tokens retrieved successfully'));
});

export const pauseQueueHandler = asyncHandler(async (req, res) => {
  const queue = await updateQueueStatus({ queueId: req.params.id, nextStatus: 'paused' });
  res.status(200).json(new ApiResponse(200, { queue }, 'Queue paused successfully'));
});

export const resumeQueueHandler = asyncHandler(async (req, res) => {
  const queue = await updateQueueStatus({ queueId: req.params.id, nextStatus: 'active' });
  res.status(200).json(new ApiResponse(200, { queue }, 'Queue resumed successfully'));
});

export const closeQueueHandler = asyncHandler(async (req, res) => {
  const queue = await updateQueueStatus({ queueId: req.params.id, nextStatus: 'closed' });
  res.status(200).json(new ApiResponse(200, { queue }, 'Queue closed successfully'));
});
