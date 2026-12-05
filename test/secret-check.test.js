import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/server.js';

async function check(secretPath) {
  const server = await start({ port: 0, host: '127.0.0.1', secretPath });
  try {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/secret-check`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /application\/json/);
    return { text: await r.text() };
  } finally { server.close(); server.closeAllConnections(); }
}

test('GET /secret-check reports present without exposing contents', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'secret-check-'));
  try {
    const file = join(dir, 'secret');
    await writeFile(file, 'super-secret-value-12345');
    const { text } = await check(file);
    assert.deepEqual(JSON.parse(text), { present: true });
    assert.ok(!text.includes('super-secret'));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('GET /secret-check reports absent for a missing file or a directory', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'secret-check-'));
  try {
    assert.deepEqual(JSON.parse((await check(join(dir, 'missing'))).text), { present: false });
    await mkdir(join(dir, 'sub'));
    assert.deepEqual(JSON.parse((await check(join(dir, 'sub'))).text), { present: false });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
