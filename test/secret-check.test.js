import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/server.js';

async function withServer(secretPath, fn) {
  const server = await start({ port: 0, host: '127.0.0.1', secretPath });
  try { return await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check reports present without exposing contents', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'secret-check-'));
  try {
    const path = join(dir, 'secret');
    await writeFile(path, 'super-secret-value');
    await withServer(path, async (base) => {
      const r = await fetch(`${base}/secret-check`);
      assert.equal(r.status, 200);
      assert.match(r.headers.get('content-type'), /application\/json/);
      const text = await r.text();
      assert.deepEqual(JSON.parse(text), { present: true });
      assert.ok(!text.includes('super-secret-value'));
    });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('GET /secret-check reports absent for a missing file or a directory', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'secret-check-'));
  try {
    await withServer(join(dir, 'missing'), async (base) => {
      assert.deepEqual(await (await fetch(`${base}/secret-check`)).json(), { present: false });
    });
    const sub = join(dir, 'sub');
    await mkdir(sub);
    await withServer(sub, async (base) => {
      assert.deepEqual(await (await fetch(`${base}/secret-check`)).json(), { present: false });
    });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
