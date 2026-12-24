import { DIFFICULTIES } from './sudoku.js';
import { formatDuration } from './validation.js';

/**
 * Computes overall and per-difficulty Sudoku run statistics.
 */
export function calculateStats(runs) {
  const totalRuns = runs.length;

  const byDifficulty = {};
  for (const level of DIFFICULTIES) {
    const levelRuns = runs.filter((r) => r.difficulty === level);
    const best =
      levelRuns.length > 0
        ? Math.min(...levelRuns.map((r) => r.durationSeconds))
        : null;

    byDifficulty[level] = {
      count: levelRuns.length,
      bestTimeSeconds: best,
      bestTimeFormatted: best !== null ? formatDuration(best) : null,
    };
  }

  if (totalRuns === 0) {
    return {
      totalRuns: 0,
      flawlessRuns: 0,
      flawlessRate: 0,
      bestTimeSeconds: null,
      bestTimeFormatted: null,
      averageTimeSeconds: null,
      averageTimeFormatted: null,
      byDifficulty,
    };
  }

  const flawlessRuns = runs.filter((r) => r.mistakes === 0).length;
  const flawlessRate = Math.round((flawlessRuns / totalRuns) * 100);
  const bestTimeSeconds = Math.min(...runs.map((r) => r.durationSeconds));
  const totalDuration = runs.reduce((acc, r) => acc + r.durationSeconds, 0);
  const averageTimeSeconds = Math.round(totalDuration / totalRuns);

  return {
    totalRuns,
    flawlessRuns,
    flawlessRate,
    bestTimeSeconds,
    bestTimeFormatted: formatDuration(bestTimeSeconds),
    averageTimeSeconds,
    averageTimeFormatted: formatDuration(averageTimeSeconds),
    byDifficulty,
  };
}
