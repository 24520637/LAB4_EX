import express from 'express';
import { resolve } from 'node:path';
import { applyAction, createDeck } from '../shared/deck.js';
import { Session } from './session.js';

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const actions = new Set(['left', 'right', 'undo', 'reset']);

function sendSnapshot(res, { queue, history, revision }) {
  res.json({ queue, history, revision });
}

export function createApp({ staticDir } = {}) {
  const app = express();
  app.disable('x-powered-by');

  const api = express.Router();
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use(express.json({ limit: '8kb' }));
  api.param('id', (_req, res, next, id) => {
    if (!uuid.test(id)) return res.status(400).json({ error: 'Invalid session ID.' });
    next();
  });

  api.put('/sessions/:id', async (req, res) => {
    const id = req.params.id.toLowerCase();
    const snapshot = await Session.findOneAndUpdate(
      { _id: id },
      { $setOnInsert: { ...createDeck(), revision: 0 } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ).lean();
    sendSnapshot(res, snapshot);
  });

  api.post('/sessions/:id/actions', async (req, res) => {
    const { action, revision } = req.body ?? {};
    if (!actions.has(action) || !Number.isSafeInteger(revision) || revision < 0) {
      return res.status(400).json({ error: 'Invalid action or revision.' });
    }

    const id = req.params.id.toLowerCase();
    const snapshot = await Session.findById(id).lean();
    if (!snapshot) return res.status(404).json({ error: 'Session not found.' });
    if (snapshot.revision !== revision) {
      return res.status(409).json({ error: 'This session changed. Reload the deck to continue.' });
    }

    const next = applyAction(snapshot, action);
    if (!next) return res.status(409).json({ error: 'That action is no longer available.' });

    const saved = await Session.findOneAndUpdate(
      { _id: id, revision },
      { $set: next, $inc: { revision: 1 } },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    if (!saved) return res.status(409).json({ error: 'This session changed. Reload the deck to continue.' });
    sendSnapshot(res, saved);
  });

  api.use((_req, res) => res.status(404).json({ error: 'API route not found.' }));
  api.use((error, _req, res, _next) => {
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ error: 'Invalid request data.' });
    }
    console.error('Session request failed:', error.name);
    res.status(500).json({ error: 'The server could not save the session.' });
  });
  app.use('/api', api);
  if (staticDir) app.use(express.static(resolve(staticDir)));

  return app;
}
