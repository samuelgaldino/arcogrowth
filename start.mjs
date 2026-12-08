// Entry point for hosts (such as Hostinger) that launch a JavaScript file directly.
import { register } from 'tsx/esm/api';

process.env.NODE_ENV = 'production';
register();

await import('./server.ts');
