import Token from '../models/Token.js';
import { ApiError } from '../utils/ApiError.js';

export async function getTokenById({ tokenId, user }) {
  const token = await Token.findById(tokenId)
    .populate('queue', 'name status assignedStaff')
    .populate('customer', 'name email');

  if (!token) {
    throw new ApiError(404, 'Token not found');
  }

  const isOwner = token.customer._id.toString() === user.id;
  const isAdmin = user.role === 'admin';
  const isAssignedStaff =
    user.role === 'staff' &&
    token.queue.assignedStaff?.some((staffId) => staffId.toString() === user.id);

  if (!isOwner && !isAdmin && !isAssignedStaff) {
    throw new ApiError(403, 'You do not have permission to view this token.');
  }

  return token;
}

export async function cancelToken({ tokenId, customerId }) {
  const token = await Token.findById(tokenId);
  if (!token) {
    throw new ApiError(404, 'Token not found');
  }

  if (token.customer.toString() !== customerId) {
    throw new ApiError(403, 'You can only cancel your own token.');
  }

  if (token.status !== 'waiting') {
    throw new ApiError(400, `Cannot cancel a token with status "${token.status}".`);
  }

  token.status = 'cancelled';
  await token.save();

  return token;
}
