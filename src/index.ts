import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import linksRouter from './routes/links';
import redirectRouter from './routes/redirect';

// DB singleton is initialised on import (tables created, pragmas set)
import './db';

const app = express();
const PORT = parseInt(process.env.PORT ?? '3000', 10);

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());

// ─── API routes ─────────────────────────────────────────────────────────────
app.use('/api/links', linksRouter);

// ─── Redirect route ──────────────────────────────────────────────────────────
app.use('/', redirectRouter);

// ─── 404 catch-all ───────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// ─── Global error handler ────────────────────────────────────────────────────
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ error: message });
});

// ─── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🔗 Shortlink API running at http://localhost:${PORT}`);
  console.log(`   POST   /api/links          – create a link`);
  console.log(`   GET    /api/links          – list all links`);
  console.log(`   GET    /api/links/:code    – get link details + visits`);
  console.log(`   PUT    /api/links/:code    – update link`);
  console.log(`   DELETE /api/links/:code    – delete link`);
  console.log(`   GET    /:code              – redirect to original URL`);
});

export default app;
