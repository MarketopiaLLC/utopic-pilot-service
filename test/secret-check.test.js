import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../src/server.js';

async function get(path) {
  const server = await start({ port: 0, host: '127.0.0.1' });
  try {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`);
    return { status: r.status, type: r.headers.get('content-type'), text: await r.text() };
  } finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check now answers 404 not_found', async () => {
  const r = await get('/secret-check');
  assert.equal(r.status, 404);
  assert.match(r.type, /application\/json/);
  assert.deepEqual(JSON.parse(r.text), { error: 'not_found' });
});

test('GET /healthz, GET / and GET /greet still answer as before', async () => {
  const h = await get('/healthz');
  assert.equal(h.status, 200);
  assert.equal(h.text, 'ok');

  const root = await get('/');
  assert.equal(root.status, 200);
  assert.deepEqual(JSON.parse(root.text), { service: 'utopic-pilot-service', message: 'Hello from the Utopic pilot service' });

  const g = await get('/greet?name=Ada');
  assert.equal(g.status, 200);
  assert.match(JSON.parse(g.text).greeting, /Ada/);
});
