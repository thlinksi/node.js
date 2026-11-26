import { Request, Response } from 'express';
import { Error as MongooseError } from 'mongoose';
import { errorHandler } from '../src/middleware/errorHandler';

function mockResponse() {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
}

describe('errorHandler', () => {
  it('should return 400 with details for Mongoose ValidationError', () => {
    const error = new MongooseError.ValidationError();
    error.addError(
      'year',
      new MongooseError.ValidatorError({
        path: 'year',
        message: 'Year must be an integer',
      })
    );
    const res = mockResponse();
    errorHandler(error, {} as Request, res as unknown as Response, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Validation failed',
      details: [{ path: 'year', message: 'Year must be an integer' }],
    });
  });

  it('should return 400 for Mongoose CastError with field name', () => {
    const error = new MongooseError.CastError('Number', 'abc', 'year');
    const res = mockResponse();
    errorHandler(error, {} as Request, res as unknown as Response, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid year' });
  });
});
