import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app';
import { connectDB } from './config/database';

const PORT = Number(process.env.PORT) || 3000;

async function start(): Promise<void> {
  try {
    await connectDB();
  } catch (error) {
    console.error('Не вдалося підключитися до MongoDB:', error);
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });

  process.on('SIGTERM', () => {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  });
}

start();
