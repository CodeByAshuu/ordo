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
 * Throws if MONGO_URI/MONGODB_URI is missing or the connection fails
 * so the server does not start accepting requests without a database.
 */
export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI (or MONGODB_URI) is not set in server/.env');
  }

  const connection = await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}

export async function disconnectDatabase() {
  await mongoose.connection.close();
}

export function getDatabaseStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}
