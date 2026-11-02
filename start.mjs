// Entry point for hosts that launch a JavaScript file directly.
import { register } from 'node:module';
process.env.NODE_ENV ??= 'production';
register('tsx/esm', import.meta.url);
await import('./server.ts');
