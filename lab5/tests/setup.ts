import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { BookModel } from '../src/models/book.model';

let mongoServer: MongoMemoryServer;

export async function setupTestDB(): Promise<void> {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await BookModel.init();
}

export async function teardownTestDB(): Promise<void> {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  await mongoose.disconnect();
  warn.mockRestore();
  await mongoServer.stop();
}
