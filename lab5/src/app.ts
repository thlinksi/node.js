import cors from 'cors';
import express, { Request, Response } from 'express';
import mongoose from 'mongoose';
import { errorHandler } from './middleware/errorHandler';
import bookRouter from './routes/book';

const { version } = require('../package.json') as { version: string };

const app = express();

app.get('/health', (_req: Request, res: Response) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
    database: connected ? 'connected' : 'disconnected',
    version,
  });
});

app.use(cors());
app.use(express.json());
app.use('/api/books', bookRouter);
app.use(errorHandler);

export default app;
