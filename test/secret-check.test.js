import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/server.js';

async function withServer(secretPath, fn) {
  const server = await start({ port: 0, host: '127.0.0.1', secretPath });
  try { return await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check reports present without exposing contents', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'secret-check-'));
  const file = join(dir, 'secret');
  writeFileSync(file, 'super-secret-value');
  try {
    await withServer(file, async (base) => {
      const r = await fetch(`${base}/secret-check`);
      assert.equal(r.status, 200);
      const text = await r.text();
      assert.deepEqual(JSON.parse(text), { present: true });
      assert.ok(!text.includes('super-secret-value'));
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('GET /secret-check reports absent when the file is missing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'secret-check-'));
  try {
    await withServer(join(dir, 'missing'), async (base) => {
      assert.deepEqual(await (await fetch(`${base}/secret-check`)).json(), { present: false });
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
