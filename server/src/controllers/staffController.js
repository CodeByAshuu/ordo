import {
  callNextToken,
  getAssignedQueueDetails,
  getAssignedQueues,
  markCurrentTokenServed,
  recallCurrentToken,
  setAssignedQueueStatus,
  skipCurrentToken,
} from '../services/staffService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAssignedQueuesHandler = asyncHandler(async (req, res) => {
  const queues = await getAssignedQueues(req.user.id);
  res.status(200).json(new ApiResponse(200, { queues }, 'Assigned queues retrieved'));
});

export const getAssignedQueueDetailsHandler = asyncHandler(async (req, res) => {
  const details = await getAssignedQueueDetails(req.params.id, req.user.id);
  res.status(200).json(new ApiResponse(200, details, 'Queue details retrieved'));
});

export const callNextHandler = asyncHandler(async (req, res) => {
  const token = await callNextToken(req.params.id, req.user.id);
  res.status(200).json(new ApiResponse(200, { token }, `Now serving token #${token.tokenNumber}`));
});

export const serveCurrentHandler = asyncHandler(async (req, res) => {
  const token = await markCurrentTokenServed(req.params.id, req.user.id);
  res.status(200).json(new ApiResponse(200, { token }, `Token #${token.tokenNumber} marked as served`));
});

export const skipCurrentHandler = asyncHandler(async (req, res) => {
  const token = await skipCurrentToken(req.params.id, req.user.id);
  res.status(200).json(new ApiResponse(200, { token }, `Token #${token.tokenNumber} skipped`));
});

export const recallCurrentHandler = asyncHandler(async (req, res) => {
  const result = await recallCurrentToken(req.params.id, req.user.id);
  res
    .status(200)
    .json(new ApiResponse(200, result, `Recalled token #${result.token.tokenNumber}`));
});

export const pauseAssignedQueueHandler = asyncHandler(async (req, res) => {
  const queue = await setAssignedQueueStatus(req.params.id, req.user.id, 'paused');
  res.status(200).json(new ApiResponse(200, { queue }, 'Queue paused'));
});

export const resumeAssignedQueueHandler = asyncHandler(async (req, res) => {
  const queue = await setAssignedQueueStatus(req.params.id, req.user.id, 'active');
  res.status(200).json(new ApiResponse(200, { queue }, 'Queue resumed'));
});
