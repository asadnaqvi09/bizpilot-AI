// runInTransaction(fn): fn ko Mongo transaction mein chalata hai. Error par sab writes rollback.

import mongoose from 'mongoose';

export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
