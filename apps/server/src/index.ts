import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { gifRoutes } from './routes/gifRoutes.js';

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors({ origin: 'http://127.0.0.1:5173' }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/gif', gifRoutes);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ message: error.issues.map((issue) => issue.message).join('；') });
    return;
  }

  const message = error instanceof Error ? error.message : '处理失败。';
  res.status(400).json({ message });
};

app.use(errorHandler);

app.listen(port, '127.0.0.1', () => {
  console.log(`ToGIF server listening on http://127.0.0.1:${port}`);
});
