import crypto from 'node:crypto';
import { hasValidImageMagicBytes } from './security';

export const supportedImageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);
type ImageFile = { buffer: Buffer; mimetype: string };
type Database = { query: (sql: string, params?: any[]) => Promise<any> };

export async function storeImage(file: ImageFile, db: Database, key?: string, request = fetch) {
  if (!supportedImageTypes.has(file.mimetype) || file.buffer.length > 5 * 1024 * 1024) {
    throw new Error('Envie uma imagem PNG, JPEG, WebP, GIF ou AVIF de até 5 MB.');
  }
  if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
    throw new Error('O conteúdo do arquivo não corresponde a uma imagem válida.');
  }
  const id = crypto.randomUUID();
  // The original survives deployments and external image-host outages.
  await db.query('INSERT INTO image_assets (id, mime_type, content_base64) VALUES ($1, $2, $3)', [id, file.mimetype, file.buffer.toString('base64')]);
  if (key) {
    try {
      const body = new FormData();
      body.append('key', key);
      body.append('image', file.buffer.toString('base64'));
      const response = await request('https://api.imgbb.com/1/upload', {
        method: 'POST', body, signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error('ImgBB unavailable');
      const result = await response.json();
      const remoteUrl = result?.data?.url;
      if (!result.success || !remoteUrl) throw new Error('Invalid ImgBB response');
      const parsed = new URL(remoteUrl);
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'i.ibb.co') throw new Error('Invalid image host');
      await db.query('UPDATE image_assets SET remote_url = $1 WHERE id = $2', [remoteUrl, id]);
    } catch {
      console.warn('ImgBB indisponível; imagem original preservada no banco.');
    }
  }
  return `/api/images/${id}`;
}
