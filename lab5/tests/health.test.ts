import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { setupTestDB, teardownTestDB } from './setup';

beforeAll(setupTestDB);
afterAll(teardownTestDB);

describe('GET /health', () => {
  it('should return 200 and database state when connected', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      database: 'connected',
      version: '1.0.0',
    });
  });

  it('should return 503 when database is not connected', async () => {
    await mongoose.disconnect();
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      status: 'unavailable',
      database: 'disconnected',
      version: '1.0.0',
    });
  });
});
