import { getDatabaseStatus } from '../config/db.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export function getHealth(_req, res) {
  const healthData = {
    api: 'ok',
    server: 'running',
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString(),
  };

  res.status(200).json(new ApiResponse(200, healthData, 'Ordo API is healthy'));
}
