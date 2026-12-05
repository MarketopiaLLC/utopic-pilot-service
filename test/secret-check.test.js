import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { start } from '../src/server.js';

async function check(secretPath) {
  const server = await start({ port: 0, host: '127.0.0.1', secretPath });
  try {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/secret-check`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /application\/json/);
    return await r.text();
  } finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check reports present without exposing contents', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-check-'));
  const file = path.join(dir, 'secret');
  fs.writeFileSync(file, 'TOP-SECRET-VALUE');
  try {
    const text = await check(file);
    assert.deepEqual(JSON.parse(text), { present: true });
    assert.ok(!text.includes('TOP-SECRET-VALUE'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('GET /secret-check reports absent when the file is missing', async () => {
  const missing = path.join(os.tmpdir(), 'secret-check-does-not-exist', 'nope');
  assert.deepEqual(JSON.parse(await check(missing)), { present: false });
});
