import { execFile } from 'node:child_process';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server/app.js';
import { createDeck, getScore } from '../shared/deck.js';

let mongo;
let server;
let url;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = `http://127.0.0.1:${server.address().port}/api/sessions`;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await mongo?.stop();
});

const open = id => fetch(`${url}/${id}`, { method: 'PUT' });
const perform = (id, action, revision) => fetch(`${url}/${id}/actions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ action, revision }),
});

test('MongoDB restores ordered queue, history and undo after reconnect', async () => {
  const id = randomUUID();
  const initial = await (await open(id)).json();
  assert.deepEqual(initial, { ...createDeck(), revision: 0 });
  assert.equal((await perform(id, 'right', 0)).status, 200);
  assert.equal((await perform(id, 'left', 1)).status, 200);

  await mongoose.disconnect();
  await mongoose.connect(mongo.getUri());
  const restored = await (await open(id)).json();
  assert.equal(restored.revision, 2);
  assert.deepEqual(restored.queue, initial.queue.slice(2));
  assert.equal(getScore(restored.history), 1);
  const undo = await (await perform(id, 'undo', 2)).json();
  assert.deepEqual(undo.queue, initial.queue.slice(1));
  assert.equal(getScore(undo.history), 2);
  const reset = await (await perform(id, 'reset', 3)).json();
  assert.deepEqual(reset, { ...createDeck(), revision: 4 });
});

test('simultaneous actions consume exactly one card at a given revision', async () => {
  const id = randomUUID();
  const opened = await Promise.all([open(id), open(id)]);
  assert.deepEqual(opened.map(response => response.status), [200, 200]);
  await Promise.all(opened.map(response => response.json()));
  const actions = await Promise.all([perform(id, 'right', 0), perform(id, 'left', 0)]);
  assert.deepEqual(actions.map(response => response.status).sort(), [200, 409]);
  await Promise.all(actions.map(response => response.json()));
  const latest = await (await open(id)).json();
  assert.equal(latest.revision, 1);
  assert.equal(latest.history.length, 1);
  assert.deepEqual(latest.queue, createDeck().queue.slice(1));
});

test('API handles invalid requests, empty undo and unknown sessions', async () => {
  const id = randomUUID();
  assert.equal((await open('bad-id')).status, 400);
  assert.equal((await perform(id, 'left', 0)).status, 404);
  await open(id);
  assert.equal((await perform(id, 'bogus', 0)).status, 400);
  assert.equal((await perform(id, 'right', '0')).status, 400);
  assert.equal((await perform(id, 'undo', 0)).status, 409);
  assert.deepEqual(await (await open(id)).json(), { ...createDeck(), revision: 0 });
});

test('production entry point requires MONGODB_URI from the environment', async () => {
  const env = { ...process.env };
  delete env.MONGODB_URI;
  const entry = fileURLToPath(new URL('../server/index.js', import.meta.url));
  await assert.rejects(
    promisify(execFile)(process.execPath, [entry], { env, timeout: 10_000 }),
    error => error.code === 1 && error.stderr.includes('Set MONGODB_URI'),
  );
});
