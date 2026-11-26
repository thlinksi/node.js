import request from 'supertest';
import app from '../src/app';
import { BookModel } from '../src/models/book.model';
import { setupTestDB, teardownTestDB } from './setup';

const validBook = {
  title: 'Dune',
  description: 'Science fiction novel',
  year: 1965,
  genre: 'fiction',
};
const missingId = '507f1f77bcf86cd799439011';

async function addBook(data: object = validBook) {
  return request(app).post('/api/books').send(data);
}

beforeAll(setupTestDB);
afterAll(teardownTestDB);
afterEach(async () => {
  await BookModel.deleteMany({});
});

describe('POST /api/books', () => {
  it('should create a book and return 201', async () => {
    const res = await addBook();
    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toMatchObject(validBook);
    expect(res.body.id).toMatch(/^[0-9a-f]{24}$/);
    expect(res.body).toHaveProperty('createdAt');
    expect(res.body).toHaveProperty('updatedAt');
    expect(res.body).toHaveProperty('age');
    expect(res.body).not.toHaveProperty('_id');
    expect(res.body).not.toHaveProperty('__v');
  });

  it('should save the book to the database', async () => {
    const res = await addBook();
    const saved = await BookModel.findById(res.body.id);
    expect(saved?.title).toBe('Dune');
  });

  it('should create a book without optional description', async () => {
    const res = await addBook({ title: 'Emma', year: 1815, genre: 'fiction' });
    expect(res.status).toBe(201);
    expect(res.body).not.toHaveProperty('description');
  });

  it('should return 400 if title is empty', async () => {
    const res = await addBook({ ...validBook, title: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details[0].path).toBe('title');
  });

  it('should return 400 if title is longer than 100 characters', async () => {
    const res = await addBook({ ...validBook, title: 'a'.repeat(101) });
    expect(res.status).toBe(400);
  });

  it('should return 400 if description is too long', async () => {
    const res = await addBook({ ...validBook, description: 'a'.repeat(501) });
    expect(res.status).toBe(400);
  });

  it('should return 400 if year is out of range', async () => {
    const tooOld = await addBook({ ...validBook, year: 1000 });
    const future = await addBook({
      ...validBook,
      year: new Date().getFullYear() + 1,
    });
    const notInteger = await addBook({ ...validBook, year: 1999.5 });
    expect(tooOld.status).toBe(400);
    expect(future.status).toBe(400);
    expect(notInteger.status).toBe(400);
  });

  it('should return 400 if genre is not allowed', async () => {
    const res = await addBook({ ...validBook, genre: 'cooking' });
    expect(res.status).toBe(400);
  });

  it('should return 400 if required fields are missing', async () => {
    const res = await request(app).post('/api/books').send({});
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThanOrEqual(3);
  });

  it('should return 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/books')
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid JSON');
  });

  it('should return 409 if the book already exists', async () => {
    await addBook();
    const res = await addBook();
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Book already exists');
    expect(res.body.details).toEqual({ title: 'Dune', year: 1965 });
  });
});

describe('GET /api/books', () => {
  it('should return empty page when there are no books', async () => {
    const res = await request(app).get('/api/books');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });
  });

  it('should return all books with pagination info', async () => {
    await addBook();
    await addBook({ title: 'Emma', year: 1815, genre: 'fiction' });
    const res = await request(app).get('/api/books');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
    });
  });
});

describe('GET /api/books with filtering, sorting and pagination', () => {
  beforeEach(async () => {
    await addBook({ title: 'Dune', year: 1965, genre: 'fiction' });
    await addBook({ title: 'The Hobbit', year: 1937, genre: 'fantasy' });
    await addBook({ title: 'The Silmarillion', year: 1977, genre: 'fantasy' });
    await addBook({ title: 'Cosmos', year: 1980, genre: 'science' });
    await addBook({ title: 'C++ (2nd)', year: 1990, genre: 'science' });
  });

  it('should filter by genre', async () => {
    const res = await request(app).get('/api/books?genre=fantasy');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination.total).toBe(2);
  });

  it('should search by title ignoring case', async () => {
    const res = await request(app).get('/api/books?search=THE');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('should treat special characters in search literally', async () => {
    const res = await request(app).get('/api/books?search=C%2B%2B%20(2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('C++ (2nd)');
  });

  it('should combine genre and search', async () => {
    const res = await request(app).get(
      '/api/books?genre=fantasy&search=hobbit'
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('The Hobbit');
  });

  it('should return empty data if nothing matches', async () => {
    const res = await request(app).get('/api/books?genre=history');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('should sort ascending by default field createdAt', async () => {
    const res = await request(app).get('/api/books');
    expect(res.body.data[0].title).toBe('Dune');
    expect(res.body.data[4].title).toBe('C++ (2nd)');
  });

  it('should sort ascending by year', async () => {
    const res = await request(app).get('/api/books?sort=year');
    const years = res.body.data.map((book: { year: number }) => book.year);
    expect(years).toEqual([1937, 1965, 1977, 1980, 1990]);
  });

  it('should sort descending with minus sign', async () => {
    const res = await request(app).get('/api/books?sort=-year');
    const years = res.body.data.map((book: { year: number }) => book.year);
    expect(years).toEqual([1990, 1980, 1977, 1965, 1937]);
  });

  it('should sort by title', async () => {
    const res = await request(app).get('/api/books?sort=title&limit=2');
    const titles = res.body.data.map((book: { title: string }) => book.title);
    expect(titles).toEqual(['C++ (2nd)', 'Cosmos']);
  });

  it('should paginate results', async () => {
    const res = await request(app).get('/api/books?sort=year&page=2&limit=2');
    expect(res.status).toBe(200);
    const years = res.body.data.map((book: { year: number }) => book.year);
    expect(years).toEqual([1977, 1980]);
    expect(res.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

  it('should return empty data for page beyond the last', async () => {
    const res = await request(app).get('/api/books?page=10&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(5);
  });

  it('should combine filter, sort and pagination', async () => {
    const res = await request(app).get(
      '/api/books?genre=science&sort=-year&page=1&limit=1'
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('C++ (2nd)');
    expect(res.body.pagination).toMatchObject({ total: 2, totalPages: 2 });
  });

  it('should return 400 for invalid genre', async () => {
    const res = await request(app).get('/api/books?genre=cooking');
    expect(res.status).toBe(400);
  });

  it('should return 400 for empty search', async () => {
    const res = await request(app).get('/api/books?search=');
    expect(res.status).toBe(400);
  });

  it('should return 400 for invalid sort', async () => {
    const res = await request(app).get('/api/books?sort=author');
    expect(res.status).toBe(400);
  });

  it('should return 400 for invalid page or limit', async () => {
    const zeroPage = await request(app).get('/api/books?page=0');
    const textPage = await request(app).get('/api/books?page=abc');
    const bigLimit = await request(app).get('/api/books?limit=101');
    expect(zeroPage.status).toBe(400);
    expect(textPage.status).toBe(400);
    expect(bigLimit.status).toBe(400);
  });
});

describe('GET /api/books/classics', () => {
  it('should return only books published before 1950', async () => {
    await addBook({ title: 'Dune', year: 1965, genre: 'fiction' });
    await addBook({ title: 'The Hobbit', year: 1937, genre: 'fantasy' });
    await addBook({ title: 'Emma', year: 1815, genre: 'fiction' });
    const res = await request(app).get('/api/books/classics');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((book: { year: number }) => book.year < 1950)).toBe(
      true
    );
  });

  it('should return empty array if there are no classics', async () => {
    await addBook({ title: 'Dune', year: 1965, genre: 'fiction' });
    const res = await request(app).get('/api/books/classics');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/books/:id', () => {
  it('should return a book by id', async () => {
    const created = await addBook();
    const res = await request(app).get(`/api/books/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(created.body);
  });

  it('should return 404 for valid but non-existent id', async () => {
    const res = await request(app).get(`/api/books/${missingId}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Book not found' });
  });

  it('should return 400 for invalid id format', async () => {
    const res = await request(app).get('/api/books/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid id' });
  });
});

describe('PATCH /api/books/:id', () => {
  it('should update only passed fields and return updated book', async () => {
    const created = await addBook();
    await new Promise((resolve) => setTimeout(resolve, 10));
    const res = await request(app)
      .patch(`/api/books/${created.body.id}`)
      .send({ title: 'Dune Messiah' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Dune Messiah');
    expect(res.body.year).toBe(validBook.year);
    expect(res.body.createdAt).toBe(created.body.createdAt);
    expect(res.body.updatedAt).not.toBe(created.body.updatedAt);
  });

  it('should persist the update in the database', async () => {
    const created = await addBook();
    await request(app)
      .patch(`/api/books/${created.body.id}`)
      .send({ year: 1966 });
    const saved = await BookModel.findById(created.body.id);
    expect(saved?.year).toBe(1966);
  });

  it('should return 404 for valid but non-existent id', async () => {
    const res = await request(app).patch(`/api/books/${missingId}`).send({});
    expect(res.status).toBe(404);
  });

  it('should return 400 for invalid id format', async () => {
    const res = await request(app).patch('/api/books/not-an-id').send({});
    expect(res.status).toBe(400);
  });

  it('should return 400 for invalid data', async () => {
    const created = await addBook();
    const res = await request(app)
      .patch(`/api/books/${created.body.id}`)
      .send({ year: 'old' });
    expect(res.status).toBe(400);
    expect(res.body.details[0].path).toBe('year');
  });

  it('should return 409 if update creates a duplicate', async () => {
    await addBook();
    const other = await addBook({
      title: 'Emma',
      year: 1965,
      genre: 'fiction',
    });
    const res = await request(app)
      .patch(`/api/books/${other.body.id}`)
      .send({ title: 'Dune' });
    expect(res.status).toBe(409);
  });
});

describe('DELETE /api/books/:id', () => {
  it('should delete a book and return 204', async () => {
    const created = await addBook();
    const res = await request(app).delete(`/api/books/${created.body.id}`);
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    const after = await request(app).get(`/api/books/${created.body.id}`);
    expect(after.status).toBe(404);
  });

  it('should return 404 for valid but non-existent id', async () => {
    const res = await request(app).delete(`/api/books/${missingId}`);
    expect(res.status).toBe(404);
  });

  it('should return 400 for invalid id format', async () => {
    const res = await request(app).delete('/api/books/not-an-id');
    expect(res.status).toBe(400);
  });
});

describe('Error handler', () => {
  it('should return 500 for unexpected errors', async () => {
    const errorSpy = jest
      .spyOn(BookModel, 'find')
      .mockImplementation(() => {
        throw new Error('boom');
      });
    const res = await request(app).get('/api/books/classics');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    errorSpy.mockRestore();
  });
});
