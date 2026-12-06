import { HydratedDocument, FilterQuery } from 'mongoose';
import {
  BookQuery,
  CreateBookInput,
  UpdateBookInput,
} from '../schemas/book.schema';
import { BookModel, IBook } from '../models/book.model';

type BookDocument = HydratedDocument<IBook>;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getAllBooks(
  query: BookQuery
): Promise<{ data: BookDocument[]; total: number }> {
  const filter: FilterQuery<IBook> = {};
  if (query.genre) {
    filter.genre = query.genre;
  }
  if (query.search) {
    filter.title = { $regex: escapeRegExp(query.search), $options: 'i' };
  }
  const [data, total] = await Promise.all([
    BookModel.find(filter)
      .sort(query.sort)
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    BookModel.countDocuments(filter),
  ]);
  return { data, total };
}

export function getClassicBooks(): Promise<BookDocument[]> {
  return BookModel.find({ year: { $lt: 1950 } });
}

export function getBookById(id: string): Promise<BookDocument | null> {
  return BookModel.findById(id);
}

export function createBook(data: CreateBookInput): Promise<BookDocument> {
  return BookModel.create(data as Partial<IBook>);
}

export function updateBook(
  id: string,
  data: UpdateBookInput
): Promise<BookDocument | null> {
  return BookModel.findByIdAndUpdate(id, data as Partial<IBook>, {
    returnDocument: 'after',
    runValidators: true,
  });
}

export async function deleteBook(id: string): Promise<boolean> {
  const deleted = await BookModel.findByIdAndDelete(id);
  return deleted !== null;
}
