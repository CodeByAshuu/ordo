import mongoose from 'mongoose';
import { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export const createQueueSchema = z.object({
  name: z
    .string({ required_error: 'Queue name is required' })
    .trim()
    .min(1, 'Queue name is required')
    .max(120, 'Queue name cannot exceed 120 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .default(''),
  averageServiceTimeMinutes: z.coerce
    .number()
    .min(1, 'Average service time must be at least 1 minute')
    .max(180, 'Average service time cannot exceed 180 minutes')
    .optional(),
});

export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid ${paramName} format`));
    }
    next();
  };
}
