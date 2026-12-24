import type {
  CreateRunResponse,
  DeleteRunResponse,
  Difficulty,
  FieldErrors,
  RunResponse,
  RunsListResponse,
  SampleBoardsResponse,
  StatsResponse,
} from './types';

const BASE = '/api';

export class ApiError extends Error {
  status: number;
  fieldErrors?: FieldErrors;

  constructor(message: string, status: number, fieldErrors?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseResponse<T>(res: Response, fallbackMessage: string): Promise<T> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const message =
      (typeof obj?.error === 'string' && obj.error) || `${fallbackMessage} (код ${res.status})`;
    const fieldErrors =
      obj?.fieldErrors && typeof obj.fieldErrors === 'object'
        ? (obj.fieldErrors as FieldErrors)
        : undefined;
    throw new ApiError(message, res.status, fieldErrors);
  }

  return data as T;
}

export const api = {
  async health() {
    const res = await fetch(`${BASE}/health`);
    return parseResponse<{ status: 'ok' }>(res, 'Сервер недоступен');
  },

  async listRuns(params: { difficulty?: Difficulty; search?: string } = {}) {
    const qs = new URLSearchParams();
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    if (params.search) qs.set('search', params.search);
    const url = `${BASE}/runs${qs.toString() ? `?${qs.toString()}` : ''}`;
    const res = await fetch(url);
    return parseResponse<RunsListResponse>(res, 'Не удалось загрузить список партий');
  },

  async getRun(id: string) {
    const res = await fetch(`${BASE}/runs/${encodeURIComponent(id)}`);
    return parseResponse<RunResponse>(res, 'Не удалось загрузить запись');
  },

  async createRun(payload: {
    title: string;
    difficulty: Difficulty;
    duration?: string;
    durationSeconds?: number;
    mistakes: number;
    initialBoard: string;
    notes?: string;
  }) {
    const res = await fetch(`${BASE}/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse<CreateRunResponse>(res, 'Не удалось сохранить партию');
  },

  async updateRun(
    id: string,
    payload: {
      title: string;
      difficulty: Difficulty;
      duration?: string;
      durationSeconds?: number;
      mistakes: number;
      initialBoard: string;
      notes?: string;
    }
  ) {
    const res = await fetch(`${BASE}/runs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse<CreateRunResponse>(res, 'Не удалось обновить партию');
  },

  async deleteRun(id: string) {
    const res = await fetch(`${BASE}/runs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return parseResponse<DeleteRunResponse>(res, 'Не удалось удалить запись');
  },

  async stats() {
    const res = await fetch(`${BASE}/stats`);
    return parseResponse<StatsResponse>(res, 'Не удалось загрузить статистику');
  },

  async sampleBoards() {
    const res = await fetch(`${BASE}/sample-boards`);
    return parseResponse<SampleBoardsResponse>(res, 'Не удалось загрузить примеры досок');
  },
};
