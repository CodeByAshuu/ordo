import Token, { ACTIVE_TOKEN_STATUSES } from '../models/Token.js';
import { emitQueueEvent } from '../sockets/index.js';
import { ApiError } from '../utils/ApiError.js';

const DEFAULT_SERVICE_TIME_MINUTES = 5;

export async function getMyTokens(customerId) {
  const tokens = await Token.find({ customer: customerId })
    .populate('queue', 'name description status currentTokenNumber averageServiceTimeMinutes')
    .sort({ createdAt: -1 })
    .lean();

  const enriched = await Promise.all(
    tokens.map(async (token) => {
      if (!ACTIVE_TOKEN_STATUSES.includes(token.status) || !token.queue) {
        return {
          ...token,
          currentlyServingNumber: null,
          peopleAhead: 0,
          estimatedWaitMinutes: 0,
        };
      }

      const [servingToken, peopleAhead] = await Promise.all([
        Token.findOne({ queue: token.queue._id, status: 'serving' })
          .select('tokenNumber')
          .lean(),
        Token.countDocuments({
          queue: token.queue._id,
          status: 'waiting',
          tokenNumber: { $lt: token.tokenNumber },
        }),
      ]);

      const serviceMinutes = token.queue.averageServiceTimeMinutes || DEFAULT_SERVICE_TIME_MINUTES;

      return {
        ...token,
        currentlyServingNumber: servingToken?.tokenNumber || null,
        peopleAhead,
        estimatedWaitMinutes: peopleAhead * serviceMinutes,
      };
    })
  );

  return enriched;
}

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

  emitQueueEvent(token.queue, 'token:cancelled', { token });
  emitQueueEvent(token.queue, 'queue:updated');

  return token;
}
