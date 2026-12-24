import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createFileStorage } from './storage.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '127.0.0.1';
const DATA_FILE = process.env.DATA_FILE ?? join(__dirname, '..', 'data', 'runs.json');

const storage = createFileStorage(DATA_FILE);
const app = createApp({ storage });
const server = createServer(app);

server.listen(PORT, HOST, () => {
  console.log(`Sudoku Run Log API listening on http://${HOST}:${PORT}`);
  console.log(`Storage file: ${DATA_FILE}`);
});
