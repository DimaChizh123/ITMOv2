import { randomUUID } from 'node:crypto';
import { DIFFICULTIES, SAMPLE_BOARDS } from './sudoku.js';
import { calculateStats } from './stats.js';
import { validateCreateRunPayload } from './validation.js';

const MAX_BODY_BYTES = 64 * 1024;

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, statusCode, data) {
  setCorsHeaders(res);
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('Размер запроса превышает допустимый лимит');
        err.statusCode = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Некорректный JSON в теле запроса');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

export function createApp({ storage }) {
  return async function handleRequest(req, res) {
    try {
      setCorsHeaders(res);

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
      const pathname = url.pathname.replace(/\/+$/, '') || '/';

      // GET /api/health
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, { status: 'ok' });
        return;
      }

      // GET /api/sample-boards
      if (req.method === 'GET' && pathname === '/api/sample-boards') {
        sendJson(res, 200, { boards: SAMPLE_BOARDS });
        return;
      }

      // GET /api/stats
      if (req.method === 'GET' && pathname === '/api/stats') {
        const allRuns = await storage.getAll();
        sendJson(res, 200, { stats: calculateStats(allRuns) });
        return;
      }

      // GET /api/runs
      if (req.method === 'GET' && pathname === '/api/runs') {
        const allRuns = await storage.getAll();
        const difficultyParam = url.searchParams.get('difficulty')?.trim().toLowerCase() ?? '';
        const searchParam = url.searchParams.get('search')?.trim().toLowerCase() ?? '';

        if (difficultyParam && !DIFFICULTIES.includes(difficultyParam)) {
          sendJson(res, 400, {
            error: `Некорректный фильтр сложности. Допустимые значения: ${DIFFICULTIES.join(', ')}`,
          });
          return;
        }

        let filtered = allRuns;
        if (difficultyParam) {
          filtered = filtered.filter((r) => r.difficulty === difficultyParam);
        }
        if (searchParam) {
          filtered = filtered.filter(
            (r) =>
              r.title.toLowerCase().includes(searchParam) ||
              r.notes.toLowerCase().includes(searchParam),
          );
        }

        sendJson(res, 200, {
          runs: filtered,
          total: filtered.length,
          stats: calculateStats(allRuns),
        });
        return;
      }

      // POST /api/runs
      if (req.method === 'POST' && pathname === '/api/runs') {
        const body = await readJsonBody(req);
        const validation = validateCreateRunPayload(body);

        if (!validation.valid) {
          sendJson(res, 400, {
            error: 'Проверьте правильность заполнения формы',
            fieldErrors: validation.fieldErrors,
          });
          return;
        }

        const existingRuns = await storage.getAll();
        const maxNum = existingRuns.reduce((max, item) => {
          const m = /^Партия №(\d+)$/.exec(item.title);
          return m ? Math.max(max, Number(m[1])) : max;
        }, existingRuns.length);
        const generatedTitle = `Партия №${maxNum + 1}`;

        const run = {
          id: randomUUID(),
          ...validation.data,
          title: validation.data.title || generatedTitle,
          createdAt: new Date().toISOString(),
        };

        await storage.create(run);
        const allRuns = await storage.getAll();

        sendJson(res, 201, {
          run,
          stats: calculateStats(allRuns),
        });
        return;
      }

      // Routes with /api/runs/:id
      const runMatch = /^\/api\/runs\/([^/]+)$/.exec(pathname);
      if (runMatch) {
        const id = decodeURIComponent(runMatch[1]);

        if (req.method === 'GET') {
          const run = await storage.getById(id);
          if (!run) {
            sendJson(res, 404, { error: 'Запись партии не найдена' });
            return;
          }
          sendJson(res, 200, { run });
          return;
        }

        if (req.method === 'PUT') {
          const existing = await storage.getById(id);
          if (!existing) {
            sendJson(res, 404, { error: 'Запись партии не найдена' });
            return;
          }

          const body = await readJsonBody(req);
          const validation = validateCreateRunPayload(body);
          if (!validation.valid) {
            sendJson(res, 400, {
              error: 'Проверьте правильность заполнения формы',
              fieldErrors: validation.fieldErrors,
            });
            return;
          }

          const updated = await storage.updateById(id, (prev) => ({
            ...prev,
            ...validation.data,
            title: validation.data.title || prev.title,
          }));
          const allRuns = await storage.getAll();

          sendJson(res, 200, {
            run: updated,
            stats: calculateStats(allRuns),
          });
          return;
        }

        if (req.method === 'DELETE') {
          const deleted = await storage.deleteById(id);
          if (!deleted) {
            sendJson(res, 404, { error: 'Запись партии не найдена' });
            return;
          }
          const allRuns = await storage.getAll();
          sendJson(res, 200, {
            deletedId: id,
            stats: calculateStats(allRuns),
          });
          return;
        }
      }

      sendJson(res, 404, { error: 'Маршрут не найден' });
    } catch (err) {
      const statusCode = err?.statusCode ?? 500;
      const message =
        statusCode >= 500
          ? 'Внутренняя ошибка сервера. Попробуйте позже.'
          : err.message;
      if (statusCode >= 500) {
        console.error('[server error]', err);
      }
      sendJson(res, statusCode, { error: message });
    }
  };
}
