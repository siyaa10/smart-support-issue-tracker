import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/api.routes.js';
import { pool } from './db/pool.js';

dotenv.config();

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Mount API routes
app.use('/api', apiRoutes);

// Root fallback
app.get('/', (req, res) => {
  res.json({
    name: 'Smart Support & Issue Tracking Platform API',
    version: '1.0.0',
    documentation: '/api/health',
    status: 'running',
  });
});

// Centralized error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[API Unhandled Error]:', err);
  res.status(500).json({
    statusCode: 500,
    error: 'Internal Server Error',
    message: err.message || 'An unexpected error occurred',
    timestamp: new Date().toISOString(),
  });
});

async function startServer(): Promise<void> {
  try {
    const client = await pool.connect();
    const dbVerRes = await client.query('SELECT version();');
    console.log('[Database] Connected to PostgreSQL successfully:', dbVerRes.rows[0].version.split(',')[0]);
    client.release();

    app.listen(port, () => {
      console.log(`[Server] Smart Support Issue Tracker API running on http://localhost:${port}`);
      console.log(`[Server] Health check: http://localhost:${port}/api/health`);
    });
  } catch (error) {
    console.error('[Server] Failed to connect to PostgreSQL on startup:', error);
    process.exit(1);
  }
}

startServer();
