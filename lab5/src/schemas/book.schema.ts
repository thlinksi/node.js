import { z } from 'zod';

export const genreSchema = z.enum([
  'fiction',
  'fantasy',
  'science',
  'history',
  'biography',
]);

export const createSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  year: z.number().int().min(1450).max(new Date().getFullYear()),
  genre: genreSchema,
});

export const updateSchema = createSchema.partial();

export const sortSchema = z.enum([
  'title',
  '-title',
  'year',
  '-year',
  'createdAt',
  '-createdAt',
]);

export const querySchema = z.object({
  genre: genreSchema.optional(),
  search: z.string().min(1).optional(),
  sort: sortSchema.default('createdAt'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type Genre = z.infer<typeof genreSchema>;
export type CreateBookInput = z.infer<typeof createSchema>;
export type UpdateBookInput = z.infer<typeof updateSchema>;
export type BookQuery = z.infer<typeof querySchema>;
