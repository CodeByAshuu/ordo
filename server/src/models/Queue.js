import mongoose from 'mongoose';

export const QUEUE_STATUSES = ['active', 'paused', 'closed'];

const queueSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Queue name is required'],
      trim: true,
      minlength: [1, 'Queue name cannot be empty'],
      maxlength: [120, 'Queue name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: {
        values: QUEUE_STATUSES,
        message: 'Status must be active, paused, or closed',
      },
      default: 'active',
    },
    currentTokenNumber: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageServiceTimeMinutes: {
      type: Number,
      default: 5,
      min: 1,
      max: 180,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedStaff: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

queueSchema.index({ status: 1 });
queueSchema.index({ createdBy: 1 });

const Queue = mongoose.model('Queue', queueSchema);

export default Queue;
