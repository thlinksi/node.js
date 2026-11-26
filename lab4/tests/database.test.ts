import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB } from '../src/config/database';

describe('connectDB', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
  });

  afterAll(async () => {
    await mongoServer.stop();
  });

  afterEach(async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await mongoose.disconnect();
    jest.restoreAllMocks();
    delete process.env.MONGODB_URI;
  });

  it('should connect using MONGODB_URI', async () => {
    process.env.MONGODB_URI = mongoServer.getUri();
    await connectDB();
    expect(mongoose.connection.readyState).toBe(1);
  });

  it('should use local database if MONGODB_URI is not set', async () => {
    const connect = jest
      .spyOn(mongoose, 'connect')
      .mockResolvedValue(mongoose);
    await connectDB();
    expect(connect).toHaveBeenCalledWith('mongodb://localhost:27017/mydb');
  });

  it('should log connection errors', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mongoose.connection.emit('error', new Error('connection failed'));
    expect(errorSpy).toHaveBeenCalledWith(
      'MongoDB помилка:',
      expect.any(Error)
    );
  });

  it('should log disconnect', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mongoose.connection.emit('disconnected');
    expect(warnSpy).toHaveBeenCalledWith('MongoDB відключено');
  });
});
