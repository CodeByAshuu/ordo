import { cancelToken, getTokenById } from '../services/tokenService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTokenHandler = asyncHandler(async (req, res) => {
  const token = await getTokenById({
    tokenId: req.params.id,
    user: req.user,
  });
  res.status(200).json(new ApiResponse(200, { token }, 'Token retrieved successfully'));
});

export const cancelTokenHandler = asyncHandler(async (req, res) => {
  const token = await cancelToken({
    tokenId: req.params.id,
    customerId: req.user.id,
  });
  res.status(200).json(new ApiResponse(200, { token }, 'Token cancelled successfully'));
});
