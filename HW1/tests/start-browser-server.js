import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/app.js';

const mongo = await MongoMemoryServer.create();
try {
  await mongoose.connect(mongo.getUri());
  const server = createApp({ staticDir: 'dist' }).listen(4175, '127.0.0.1');
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => server.close(async () => {
      try {
        await mongoose.disconnect();
      } finally {
        await mongo.stop();
      }
    }));
  }
} catch (error) {
  await mongo.stop();
  throw error;
}
