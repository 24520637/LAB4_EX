import mongoose from 'mongoose';
import { createApp } from './app.js';

try {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('Set MONGODB_URI before starting the server.');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const port = Number(process.env.PORT ?? 3001);
  const server = createApp({ staticDir: 'dist' }).listen(port, () => {
    console.info(`Swipe deck listening on port ${server.address().port}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => {
      void mongoose.disconnect().catch(error => {
        console.error('Database shutdown failed:', error.name);
        process.exitCode = 1;
      });
    }));
  }
} catch (error) {
  console.error(process.env.MONGODB_URI ? `Startup failed: ${error.name}` : error.message);
  process.exitCode = 1;
}
