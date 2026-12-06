import mongoose from 'mongoose';

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/mydb';
  await mongoose.connect(uri);
}

mongoose.connection.on('error', (err) => {
  console.error('MongoDB помилка:', err);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB відключено');
});
