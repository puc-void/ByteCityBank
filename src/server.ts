import express, { NextFunction, Request, Response } from 'express';
import { decideController } from './controllers/decideController';
import { healthController } from './controllers/healthController';

export function createApp(): express.Express {
  const app = express();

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
  app.post('/decide', (req, res, next) => {
    decideController(req, res).catch(next);
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 3000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Night Watch backend listening on port ${port}`);
  });
}

