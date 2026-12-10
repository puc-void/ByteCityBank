import express, { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { decideController } from './controllers/decideController';
import { healthController } from './controllers/healthController';

export function createApp(): express.Express {
  const app = express();

  // CORS support so an external frontend can also connect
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

  app.get('/health', healthController);
  app.get('/decide', (_req: Request, res: Response) => {
    res.status(200).json({
      info: 'Night Watch decision endpoint. Send a POST /decide request with an event JSON body.',
    });
  });
  app.post('/decide', (req, res, next) => {
    decideController(req, res).catch(next);
  });

  // Serve the unified frontend dashboard on / (works in both src/ and dist/)
  const publicDir = path.resolve(__dirname, '../public');
  app.use(express.static(publicDir));

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 3000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`Night Watch backend listening on http://0.0.0.0:${port}`);
  });
}

