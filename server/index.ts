import path from 'node:path';
import { createApp } from './app.ts';

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const distDir = path.resolve(process.cwd(), 'dist');

const app = createApp(distDir);

app.listen(port, host, () => {
  console.log(`Klipra full-stack server running at http://${host}:${port}/`);
});
