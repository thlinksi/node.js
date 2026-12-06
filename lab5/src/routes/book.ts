import { Request, Response, Router } from 'express';
import {
  CreateBookInput,
  UpdateBookInput,
  createSchema,
  querySchema,
  updateSchema,
} from '../schemas/book.schema';
import {
  createBook,
  deleteBook,
  getAllBooks,
  getBookById,
  getClassicBooks,
  updateBook,
} from '../storage/book';
import { AppError } from '../middleware/AppError';
import { validate } from '../middleware/validate';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const query = querySchema.parse(req.query);
  const { data, total } = await getAllBooks(query);
  res.status(200).json({
    data,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  });
});

router.get('/classics', async (_req: Request, res: Response) => {
  res.status(200).json(await getClassicBooks());
});

router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
  const book = await getBookById(req.params.id);
  if (!book) {
    throw new AppError(404, 'Book not found');
  }
  res.status(200).json(book);
});

router.post(
  '/',
  validate(createSchema),
  async (req: Request<object, unknown, CreateBookInput>, res: Response) => {
    res.status(201).json(await createBook(req.body));
  }
);

router.patch(
  '/:id',
  validate(updateSchema),
  async (
    req: Request<{ id: string }, unknown, UpdateBookInput>,
    res: Response
  ) => {
    const book = await updateBook(req.params.id, req.body);
    if (!book) {
      throw new AppError(404, 'Book not found');
    }
    res.status(200).json(book);
  }
);

router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
  if (!(await deleteBook(req.params.id))) {
    throw new AppError(404, 'Book not found');
  }
  res.status(204).send();
});

export default router;
