export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export interface SudokuRun {
  id: string;
  title: string;
  difficulty: Difficulty;
  durationSeconds: number;
  durationFormatted: string;
  mistakes: number;
  initialBoard: string; // 81 chars
  cluesCount: number;
  notes?: string;
  createdAt: string;
}

export interface Stats {
  totalRuns: number;
  flawlessRuns: number;
  flawlessRate: number; // percent
  bestTimeSeconds: number | null;
  bestTimeFormatted: string | null;
  averageTimeSeconds: number | null;
  averageTimeFormatted: string | null;
  byDifficulty: Record<Difficulty, { count: number; bestTimeSeconds: number | null; bestTimeFormatted: string | null }>
}

export interface RunsListResponse {
  runs: SudokuRun[];
  total: number;
  stats: Stats;
}

export interface RunResponse { run: SudokuRun }
export interface CreateRunResponse { run: SudokuRun; stats: Stats }
export interface DeleteRunResponse { deletedId: string; stats: Stats }
export interface StatsResponse { stats: Stats }

export interface SampleBoard { difficulty: Difficulty; title: string; initialBoard: string }
export interface SampleBoardsResponse { boards: SampleBoard[] }

export interface FieldErrors {
  _form?: string;
  title?: string;
  difficulty?: string;
  duration?: string;
  mistakes?: string;
  initialBoard?: string;
  notes?: string;
}

