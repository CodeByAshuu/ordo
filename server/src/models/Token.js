import mongoose from 'mongoose';

export const TOKEN_STATUSES = ['waiting', 'serving', 'served', 'skipped', 'cancelled'];
export const ACTIVE_TOKEN_STATUSES = ['waiting', 'serving'];

const tokenSchema = new mongoose.Schema(
  {
    queue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Queue',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tokenNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: {
        values: TOKEN_STATUSES,
        message: 'Invalid token status',
      },
      default: 'waiting',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    servedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

tokenSchema.index({ queue: 1, tokenNumber: 1 }, { unique: true });
tokenSchema.index(
  { queue: 1 },
  { unique: true, partialFilterExpression: { status: 'serving' } }
);
tokenSchema.index({ queue: 1, status: 1 });
tokenSchema.index({ queue: 1, customer: 1, status: 1 });

const Token = mongoose.model('Token', tokenSchema);

export default Token;
