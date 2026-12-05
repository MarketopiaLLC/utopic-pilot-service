import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/server.js';

async function withServer(fn) {
  const server = await start({ port: 0, host: '127.0.0.1' });
  try { await fn(`http://127.0.0.1:${server.address().port}`); }
  finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check is retired and answers 404 not_found', () => withServer(async (base) => {
  const r = await fetch(`${base}/secret-check`);
  assert.equal(r.status, 404);
  assert.match(r.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await r.json(), { error: 'not_found' });
}));

test('other routes (/healthz, /, /greet) still answer as before', () => withServer(async (base) => {
  const h = await fetch(`${base}/healthz`);
  assert.equal(h.status, 200);
  assert.equal(await h.text(), 'ok');
  const root = await fetch(`${base}/`);
  assert.equal(root.status, 200);
  assert.deepEqual(await root.json(), { service: 'utopic-pilot-service', message: 'Hello from the Utopic pilot service' });
  const g = await fetch(`${base}/greet?name=Ada`);
  assert.equal(g.status, 200);
  assert.deepEqual(await g.json(), { greeting: 'Hello, Ada!' });
}));
