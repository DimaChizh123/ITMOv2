import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SAMPLE_BOARDS, validateSudokuBoard } from '../src/sudoku.js';
import { formatDuration, parseDuration, validateCreateRunPayload } from '../src/validation.js';
import { createFileStorage } from '../src/storage.js';
import { createApp } from '../src/app.js';

const VALID_BOARD = SAMPLE_BOARDS[0].initialBoard;

test('sudoku validator accepts all sample boards and normalizes dots/whitespace', () => {
  for (const sample of SAMPLE_BOARDS) {
    const res = validateSudokuBoard(sample.initialBoard);
    assert.equal(res.valid, true, `Sample board "${sample.title}" should be valid: ${res.error}`);
    assert.equal(res.normalized.length, 81);
    assert.ok(res.cluesCount >= 17);
  }

  const multilineWithDots = [
    '53..7....',
    '6..195...',
    '.98....6.',
    '8...6...3',
    '4..8.3..1',
    '7...2...6',
    '.6....28.',
    '...419..5',
    '....8..79',
  ].join('\n');

  const res = validateSudokuBoard(multilineWithDots);
  assert.equal(res.valid, true);
  assert.equal(res.normalized, VALID_BOARD);
  assert.equal(res.cluesCount, 30);
});

test('sudoku validator catches length, character, empty, row, column and box conflicts', () => {
  assert.equal(validateSudokuBoard('').valid, false);
  assert.equal(validateSudokuBoard('12345').valid, false);
  assert.equal(validateSudokuBoard('A' + VALID_BOARD.slice(1)).valid, false);
  assert.equal(validateSudokuBoard('0'.repeat(81)).valid, false);

  // Row conflict: two 5s in row 1
  const rowConflict = '55' + '0'.repeat(79);
  const rowRes = validateSudokuBoard(rowConflict);
  assert.equal(rowRes.valid, false);
  assert.match(rowRes.error, /строке 1/);

  // Column conflict: two 5s in column 1 (row 1 col 1 and row 2 col 1)
  const colArr = '0'.repeat(81).split('');
  colArr[0] = '5';
  colArr[9] = '5';
  const colRes = validateSudokuBoard(colArr.join(''));
  assert.equal(colRes.valid, false);
  assert.match(colRes.error, /столбце 1/);

  // 3x3 box conflict: two 5s in box 1 (row 1 col 1 and row 2 col 2)
  const boxArr = '0'.repeat(81).split('');
  boxArr[0] = '5';
  boxArr[10] = '5';
  const boxRes = validateSudokuBoard(boxArr.join(''));
  assert.equal(boxRes.valid, false);
  assert.match(boxRes.error, /блоке 3×3 №1/);
});

test('duration parsing and formatting work correctly', () => {
  assert.deepEqual(parseDuration('08:45'), { valid: true, seconds: 525 });
  assert.deepEqual(parseDuration('1:05:12'), { valid: true, seconds: 3912 });
  assert.deepEqual(parseDuration(undefined, 120), { valid: true, seconds: 120 });

  assert.equal(parseDuration('00:00').valid, false);
  assert.equal(parseDuration('05:75').valid, false);
  assert.equal(parseDuration('abc').valid, false);
  assert.equal(parseDuration(undefined, -5).valid, false);

  assert.equal(formatDuration(525), '08:45');
  assert.equal(formatDuration(3912), '1:05:12');
});

test('payload validation catches too-long title and invalid required fields', () => {
  const res = validateCreateRunPayload({
    title: 'A'.repeat(121),
    difficulty: 'impossible',
    duration: '00:00',
    mistakes: -1,
    initialBoard: '123',
  });
  assert.equal(res.valid, false);
  assert.ok(res.fieldErrors.title);
  assert.ok(res.fieldErrors.difficulty);
  assert.ok(res.fieldErrors.duration);
  assert.ok(res.fieldErrors.mistakes);
  assert.ok(res.fieldErrors.initialBoard);
});

test('HTTP API full CRUD, filtering, stats, and persistence', async () => {
  const tempDir = await mkdtemp(join(tmpdir(), 'sudoku-api-test-'));
  const dataFile = join(tempDir, 'runs.json');
  const storage = createFileStorage(dataFile);
  const server = createServer(createApp({ storage }));

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { status: 'ok' });

    // 2. Sample boards
    const sampleRes = await fetch(`${baseUrl}/api/sample-boards`);
    assert.equal(sampleRes.status, 200);
    const sampleData = await sampleRes.json();
    assert.equal(sampleData.boards.length, 4);

    // 3. Initial empty list
    const emptyRes = await fetch(`${baseUrl}/api/runs`);
    assert.equal(emptyRes.status, 200);
    const emptyData = await emptyRes.json();
    assert.deepEqual(emptyData.runs, []);
    assert.equal(emptyData.total, 0);
    assert.equal(emptyData.stats.totalRuns, 0);
    assert.equal(emptyData.stats.bestTimeSeconds, null);

    // 4. POST invalid payload -> 400 with fieldErrors
    const badRes = await fetch(`${baseUrl}/api/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'A'.repeat(121),
        difficulty: 'hard',
        duration: '99:99',
        mistakes: 0,
        initialBoard: '55' + '0'.repeat(79),
      }),
    });
    assert.equal(badRes.status, 400);
    const badData = await badRes.json();
    assert.ok(badData.error);
    assert.ok(badData.fieldErrors.title);
    assert.ok(badData.fieldErrors.duration);
    assert.ok(badData.fieldErrors.initialBoard);

    // 5. POST valid run #1
    const createRes1 = await fetch(`${baseUrl}/api/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'NYT Hard #412',
        difficulty: 'hard',
        duration: '12:30',
        mistakes: 0,
        initialBoard: VALID_BOARD,
        notes: 'Решил без ошибок',
      }),
    });
    assert.equal(createRes1.status, 201);
    const created1 = await createRes1.json();
    assert.equal(created1.run.title, 'NYT Hard #412');
    assert.equal(created1.run.durationSeconds, 750);
    assert.equal(created1.run.durationFormatted, '12:30');
    assert.equal(created1.run.cluesCount, 30);
    assert.equal(created1.stats.totalRuns, 1);
    assert.equal(created1.stats.flawlessRate, 100);
    assert.equal(created1.stats.bestTimeFormatted, '12:30');

    // 6. POST valid run #2 with blank title -> auto-generated title "Партия №2"
    const createRes2 = await fetch(`${baseUrl}/api/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: '   ',
        difficulty: 'easy',
        duration: '04:30',
        mistakes: 2,
        initialBoard: SAMPLE_BOARDS[1].initialBoard,
      }),
    });
    assert.equal(createRes2.status, 201);
    const created2 = await createRes2.json();
    assert.equal(created2.run.title, 'Партия №2');
    assert.equal(created2.stats.totalRuns, 2);
    assert.equal(created2.stats.flawlessRuns, 1);
    assert.equal(created2.stats.flawlessRate, 50);
    assert.equal(created2.stats.bestTimeFormatted, '04:30');
    assert.equal(created2.stats.averageTimeFormatted, '08:30');

    // 7. Filter by difficulty & search
    const filterRes = await fetch(`${baseUrl}/api/runs?difficulty=hard&search=NYT`);
    assert.equal(filterRes.status, 200);
    const filterData = await filterRes.json();
    assert.equal(filterData.runs.length, 1);
    assert.equal(filterData.runs[0].id, created1.run.id);
    assert.equal(filterData.stats.totalRuns, 2);

    // 8. GET by id
    const getOneRes = await fetch(`${baseUrl}/api/runs/${created1.run.id}`);
    assert.equal(getOneRes.status, 200);
    const getOneData = await getOneRes.json();
    assert.equal(getOneData.run.initialBoard, VALID_BOARD);

    // 8b. PUT update by id
    const updateRes = await fetch(`${baseUrl}/api/runs/${created1.run.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'NYT Hard #412 (обновлено)',
        difficulty: 'expert',
        duration: '11:00',
        mistakes: 1,
        initialBoard: VALID_BOARD,
        notes: 'Улучшил время',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updatedData = await updateRes.json();
    assert.equal(updatedData.run.title, 'NYT Hard #412 (обновлено)');
    assert.equal(updatedData.run.difficulty, 'expert');
    assert.equal(updatedData.run.durationFormatted, '11:00');
    assert.equal(updatedData.stats.flawlessRuns, 0);

    // 9. DELETE by id
    const delRes = await fetch(`${baseUrl}/api/runs/${created1.run.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    const delData = await delRes.json();
    assert.equal(delData.deletedId, created1.run.id);
    assert.equal(delData.stats.totalRuns, 1);

    // 10. Deleting missing id -> 404
    const delMissingRes = await fetch(`${baseUrl}/api/runs/${created1.run.id}`, {
      method: 'DELETE',
    });
    assert.equal(delMissingRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(tempDir, { recursive: true, force: true });
  }
});
