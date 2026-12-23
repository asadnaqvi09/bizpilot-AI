// MongoDB connect/disconnect. server.js start aur shutdown par call karta hai.

import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

export async function connectDatabase() {
  mongoose.connection.on('error', (error) => logger.error({ err: error }, 'MongoDB connection error'));
  await mongoose.connect(env.MONGODB_URI);
  logger.info('Connected to MongoDB');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
