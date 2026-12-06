import { Schema, model } from 'mongoose';
import { Genre, genreSchema } from '../schemas/book.schema';

export interface IBook {
  title: string;
  description?: string;
  year: number;
  genre: Genre;
  createdAt: Date;
  updatedAt: Date;
}

const bookSchema = new Schema<IBook>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      minlength: [1, 'Title must not be empty'],
      maxlength: [100, 'Title must be at most 100 characters'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description must be at most 500 characters'],
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1450, 'Year must be at least 1450'],
      max: [new Date().getFullYear(), 'Year must not be in the future'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer',
      },
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      enum: {
        values: genreSchema.options,
        message: '{VALUE} is not a valid genre',
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret['id'] = String(ret['_id']);
        delete ret['_id'];
        return ret;
      },
    },
  }
);

bookSchema.virtual('age').get(function (this: IBook): number {
  return new Date().getFullYear() - this.year;
});

bookSchema.index({ title: 1, year: 1 }, { unique: true });

export const BookModel = model<IBook>('Book', bookSchema);
