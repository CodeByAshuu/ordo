import { cancelToken, getMyTokens, getTokenById } from '../services/tokenService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyTokensHandler = asyncHandler(async (req, res) => {
  const tokens = await getMyTokens(req.user.id);
  res.status(200).json(new ApiResponse(200, { tokens }, 'Customer tokens retrieved'));
});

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
