import express from 'express';

import postsRouter from './routes/posts.js';
import { requestLogger } from './middleware/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(requestLogger);
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/posts', postsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
