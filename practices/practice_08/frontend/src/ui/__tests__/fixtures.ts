import type { SampleBoard, Stats, SudokuRun } from '../../api/types';

export const VALID_BOARD =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

export const EMPTY_STATS: Stats = {
  totalRuns: 0,
  flawlessRuns: 0,
  flawlessRate: 0,
  bestTimeSeconds: null,
  bestTimeFormatted: null,
  averageTimeSeconds: null,
  averageTimeFormatted: null,
  byDifficulty: {
    easy: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
    medium: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
    hard: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
    expert: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
  },
};

export const SAMPLE_RUN: SudokuRun = {
  id: 'run-1',
  title: 'NYT Hard #412',
  difficulty: 'hard',
  durationSeconds: 750,
  durationFormatted: '12:30',
  mistakes: 0,
  initialBoard: VALID_BOARD,
  cluesCount: 30,
  notes: 'Решил без ошибок',
  createdAt: '2026-12-24T05:30:00.000Z',
};

export const SINGLE_RUN_STATS: Stats = {
  totalRuns: 1,
  flawlessRuns: 1,
  flawlessRate: 100,
  bestTimeSeconds: 750,
  bestTimeFormatted: '12:30',
  averageTimeSeconds: 750,
  averageTimeFormatted: '12:30',
  byDifficulty: {
    easy: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
    medium: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
    hard: { count: 1, bestTimeSeconds: 750, bestTimeFormatted: '12:30' },
    expert: { count: 0, bestTimeSeconds: null, bestTimeFormatted: null },
  },
};

export const SAMPLE_BOARDS: SampleBoard[] = [
  {
    difficulty: 'easy',
    title: 'Классическое судоку #1 (Лёгкий)',
    initialBoard: VALID_BOARD,
  },
  {
    difficulty: 'hard',
    title: 'NYT Hard #412',
    initialBoard: VALID_BOARD,
  },
];
