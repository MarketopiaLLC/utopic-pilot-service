import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { start } from '../src/server.js';

async function withServer(secretPath, fn) {
  const server = await start({ port: 0, host: '127.0.0.1', secretPath });
  try { return await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check is true when the file exists, without exposing contents', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-check-'));
  const file = path.join(dir, 'secret');
  fs.writeFileSync(file, 'TOP-SECRET-VALUE');
  try {
    await withServer(file, async (base) => {
      const r = await fetch(`${base}/secret-check`);
      assert.equal(r.status, 200);
      assert.match(r.headers.get('content-type'), /application\/json/);
      const text = await r.text();
      assert.deepEqual(JSON.parse(text), { present: true });
      assert.ok(!text.includes('TOP-SECRET-VALUE'));
    });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('GET /secret-check is false when the file is missing', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-check-'));
  try {
    await withServer(path.join(dir, 'missing'), async (base) => {
      assert.deepEqual(await (await fetch(`${base}/secret-check`)).json(), { present: false });
    });
    // a directory is not a readable secret file
    await withServer(dir, async (base) => {
      assert.deepEqual(await (await fetch(`${base}/secret-check`)).json(), { present: false });
    });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
