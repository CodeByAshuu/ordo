import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connects to MongoDB using Mongoose.
 * Logs a warning instead of crashing if MONGO_URI is missing or unreachable
 * so the server can still report health status during initial setup.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    console.warn('MONGO_URI is not set. Skipping MongoDB connection.');
    return false;
  }

  try {
    await mongoose.connect(env.mongoUri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    return false;
  }
}

export function getDatabaseStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}
