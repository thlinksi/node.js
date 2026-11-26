import { BookModel } from '../src/models/book.model';
import { setupTestDB, teardownTestDB } from './setup';

const validBook = {
  title: 'Dune',
  description: 'Science fiction novel',
  year: 1965,
  genre: 'fiction',
};

beforeAll(setupTestDB);
afterAll(teardownTestDB);
afterEach(async () => {
  await BookModel.deleteMany({});
});

describe('BookModel', () => {
  it('should save a valid book', async () => {
    const book = await BookModel.create(validBook);
    expect(book._id).toBeDefined();
    expect(book.title).toBe('Dune');
    expect(book.genre).toBe('fiction');
  });

  it('should save a book without optional description', async () => {
    const book = await BookModel.create({
      ...validBook,
      description: undefined,
    });
    expect(book.description).toBeUndefined();
  });

  it('should set createdAt and updatedAt automatically', async () => {
    const book = await BookModel.create(validBook);
    expect(book.createdAt).toBeInstanceOf(Date);
    expect(book.updatedAt).toBeInstanceOf(Date);
  });

  it('should update updatedAt on save', async () => {
    const book = await BookModel.create(validBook);
    const createdAt = book.updatedAt.getTime();
    await new Promise((resolve) => setTimeout(resolve, 10));
    book.title = 'Dune Messiah';
    await book.save();
    expect(book.updatedAt.getTime()).toBeGreaterThan(createdAt);
    expect(book.createdAt.getTime()).toBe(createdAt);
  });

  it('should require title, year and genre', async () => {
    const error = new BookModel({}).validateSync();
    expect(error?.errors['title']?.message).toBe('Title is required');
    expect(error?.errors['year']?.message).toBe('Year is required');
    expect(error?.errors['genre']?.message).toBe('Genre is required');
  });

  it('should reject too long title', async () => {
    const book = new BookModel({ ...validBook, title: 'a'.repeat(101) });
    expect(book.validateSync()?.errors['title']).toBeDefined();
  });

  it('should reject too long description', async () => {
    const book = new BookModel({ ...validBook, description: 'a'.repeat(501) });
    expect(book.validateSync()?.errors['description']).toBeDefined();
  });

  it('should reject year out of range', async () => {
    const tooOld = new BookModel({ ...validBook, year: 1000 });
    const future = new BookModel({
      ...validBook,
      year: new Date().getFullYear() + 1,
    });
    expect(tooOld.validateSync()?.errors['year']?.message).toBe(
      'Year must be at least 1450'
    );
    expect(future.validateSync()?.errors['year']?.message).toBe(
      'Year must not be in the future'
    );
  });

  it('should reject non-integer year with custom validator', async () => {
    const book = new BookModel({ ...validBook, year: 1999.5 });
    expect(book.validateSync()?.errors['year']?.message).toBe(
      'Year must be an integer'
    );
  });

  it('should reject unknown genre', async () => {
    const book = new BookModel({ ...validBook, genre: 'cooking' });
    expect(book.validateSync()?.errors['genre']?.message).toBe(
      'cooking is not a valid genre'
    );
  });

  it('should calculate virtual property age', async () => {
    const book = new BookModel(validBook);
    expect(book.get('age')).toBe(new Date().getFullYear() - 1965);
  });

  it('should include virtuals and id in JSON without _id and __v', async () => {
    const book = await BookModel.create(validBook);
    const json = book.toJSON() as unknown as Record<string, unknown>;
    expect(json['id']).toBe(String(book._id));
    expect(json['age']).toBe(new Date().getFullYear() - 1965);
    expect(json).not.toHaveProperty('_id');
    expect(json).not.toHaveProperty('__v');
  });

  it('should not allow duplicate title and year', async () => {
    await BookModel.create(validBook);
    await expect(BookModel.create(validBook)).rejects.toMatchObject({
      code: 11000,
    });
  });
});
