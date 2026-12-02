import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/server.js';

async function withServer(fn) {
  const server = await start({ port: 0, host: '127.0.0.1' });
  try { return await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); server.closeAllConnections(); }
}

test('GET /ping answers JSON {"pong": true}', () => withServer(async (base) => {
  const r = await fetch(`${base}/ping`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await r.json(), { pong: true });
}));
