import assert from 'node:assert/strict';
import test from 'node:test';
import { newDb } from 'pg-mem';
import { storeImage } from './images';

async function database() {
  const adapter = newDb().adapters.createPg();
  const db = new adapter.Pool();
  await db.query('CREATE TABLE image_assets (id TEXT PRIMARY KEY, mime_type TEXT, content_base64 TEXT, remote_url TEXT)');
  return db;
}
const file = { mimetype: 'image/png', buffer: Buffer.from([137,80,78,71,13,10,26,10]) };

test('external outage preserves the original bytes in persistent storage', async () => {
  const db = await database();
  const url = await storeImage(file, db, 'test-key', async () => { throw new Error('timeout'); });
  const result = await db.query('SELECT * FROM image_assets WHERE id = $1', [url.split('/').pop()]);
  assert.deepEqual(Buffer.from(result.rows[0].content_base64, 'base64'), file.buffer);
  assert.equal(result.rows[0].mime_type, 'image/png');
  assert.match(url, /^\/api\/images\/[a-f0-9-]{36}$/);
  await db.end();
});
test('successful ImgBB upload retains the original URL, not the display thumbnail', async () => {
  const db = await database();
  await storeImage(file, db, 'test-key', async (_url, options) => {
    assert.equal(options?.method, 'POST');
    assert.ok(options?.body instanceof FormData);
    return Response.json({success:true,data:{url:'https://i.ibb.co/test/original.png',display_url:'https://i.ibb.co/test/small.png'}});
  });
  assert.equal((await db.query('SELECT remote_url FROM image_assets')).rows[0].remote_url, 'https://i.ibb.co/test/original.png');
  await db.end();
});
test('storage failure is reported instead of claiming a successful temporary upload', async () => {
  let contacted = false;
  await assert.rejects(storeImage(file, {query:async()=>{throw new Error('database offline');}}, 'test-key', async()=>{contacted=true;return Response.json({});}), /database offline/);
  assert.equal(contacted, false);
});
test('active image formats are rejected', async () => {
  await assert.rejects(storeImage({buffer:Buffer.from('<svg/>'),mimetype:'image/svg+xml'}, {query:async()=>{throw new Error('must not write');}}), /Envie uma imagem/);
});
