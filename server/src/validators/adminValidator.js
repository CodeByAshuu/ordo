import { z } from 'zod';

export const updateQueueSchema = z.object({
  name: z.string().trim().min(1, 'Queue name is required').max(120).optional(),
  description: z.string().trim().max(500).optional(),
  averageServiceTimeMinutes: z.coerce.number().min(1).max(180).optional(),
  assignedStaff: z.array(z.string()).optional(),
});

export const createStaffSchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required').max(100),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Valid email is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  isActive: z.boolean().optional(),
});
