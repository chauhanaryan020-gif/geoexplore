import axios from 'axios';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { checkDatabaseHealth } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import favoritesRoutes from './routes/favoritesRoutes.js';
import placesRoutes from './routes/placesRoutes.js';
import recommendationsRoutes from './routes/recommendationsRoutes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', async (_req, res) => {
  const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  let mysqlStatus = 'down';
  let aiStatus = 'down';

  try {
    await checkDatabaseHealth();
    mysqlStatus = 'ok';
  } catch {
    mysqlStatus = 'down';
  }

  try {
    const resp = await axios.get(`${aiUrl}/health`, { timeout: 2000 });
    if (resp.data?.status === 'ok') aiStatus = 'ok';
  } catch {
    aiStatus = 'down';
  }

  res.status(mysqlStatus === 'ok' ? 200 : 503).json({
    status: mysqlStatus === 'ok' && aiStatus === 'ok' ? 'ok' : 'degraded',
    services: {
      node: 'ok',
      mysql: mysqlStatus,
      python_ai: aiStatus,
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/recommendations', recommendationsRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error.',
  });
});

export default app;
