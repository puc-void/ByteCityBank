import express, { NextFunction, Request, Response } from 'express';
import { decideController } from './controllers/decideController';
import { healthController } from './controllers/healthController';

export function createApp(): express.Express {
  const app = express();

  // CORS support so a separate frontend can connect cleanly
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Handle invalid JSON body -> 400 MALFORMED_JSON
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'MALFORMED_JSON' });
      return;
    }
    next(err);
  });

  app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      service: 'Night Watch',
      status: 'ok',
      endpoints: ['GET /health', 'POST /decide'],
    });
  });

  app.get('/health', healthController);
  app.post('/decide', (req, res, next) => {
    decideController(req, res).catch(next);
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 3000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`Night Watch backend listening on http://0.0.0.0:${port}`);
  });
}

