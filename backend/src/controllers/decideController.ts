import { Request, Response } from 'express';
import { logDecisionAsync } from '../db/neonClient';
import { sessionManager } from '../services/sessionManager';
import { BaseEvent } from '../types';
import { validateEventStructure } from '../validators/requestValidator';

export async function decideController(req: Request, res: Response): Promise<void> {
  const validationError = validateEventStructure(req.body);
  if (validationError) {
    res.status(validationError.status).json({ error: validationError.error });
    return;
  }

  const event = req.body as BaseEvent;
  const result = await sessionManager.handleEvent(event);

  logDecisionAsync(event, result);
  res.status(result.status).json(result.body);
}

