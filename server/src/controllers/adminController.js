import {
  createStaffAccount,
  getAdminOverview,
  getAdminQueues,
  getCustomerDirectory,
  getStaffDirectory,
  updateQueueByAdmin,
  updateUserByAdmin,
} from '../services/adminService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverviewHandler = asyncHandler(async (_req, res) => {
  const overview = await getAdminOverview();
  res.status(200).json(new ApiResponse(200, overview, 'Admin overview retrieved'));
});

export const getAdminQueuesHandler = asyncHandler(async (_req, res) => {
  const queues = await getAdminQueues();
  res.status(200).json(new ApiResponse(200, { queues }, 'Admin queues retrieved'));
});

export const updateQueueHandler = asyncHandler(async (req, res) => {
  const queue = await updateQueueByAdmin(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { queue }, 'Queue updated successfully'));
});

export const getStaffDirectoryHandler = asyncHandler(async (_req, res) => {
  const staff = await getStaffDirectory();
  res.status(200).json(new ApiResponse(200, { staff }, 'Staff directory retrieved'));
});

export const createStaffHandler = asyncHandler(async (req, res) => {
  const staff = await createStaffAccount(req.body);
  res.status(201).json(new ApiResponse(201, { staff }, 'Staff account created'));
});

export const updateStaffHandler = asyncHandler(async (req, res) => {
  const staff = await updateUserByAdmin(req.params.id, 'staff', req.body);
  res.status(200).json(new ApiResponse(200, { staff }, 'Staff account updated'));
});

export const getCustomerDirectoryHandler = asyncHandler(async (_req, res) => {
  const customers = await getCustomerDirectory();
  res.status(200).json(new ApiResponse(200, { customers }, 'Customer directory retrieved'));
});

export const updateCustomerHandler = asyncHandler(async (req, res) => {
  const customer = await updateUserByAdmin(req.params.id, 'customer', req.body);
  res.status(200).json(new ApiResponse(200, { customer }, 'Customer account updated'));
});
