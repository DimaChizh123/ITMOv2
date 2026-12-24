import { DIFFICULTIES, validateSudokuBoard } from './sudoku.js';

const MAX_DURATION_SECONDS = 24 * 60 * 60; // 24 hours
const MAX_MISTAKES = 99;
const MAX_TITLE_LENGTH = 120;
const MAX_NOTES_LENGTH = 500;

/**
 * Formats seconds into MM:SS (or H:MM:SS if >= 1 hour).
 */
export function formatDuration(totalSeconds) {
  if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '00:00';
  }
  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Parses either a duration string ("MM:SS" or "HH:MM:SS") or numeric durationSeconds.
 */
export function parseDuration(duration, durationSeconds) {
  if (durationSeconds !== undefined && durationSeconds !== null && durationSeconds !== '') {
    const num = Number(durationSeconds);
    if (!Number.isInteger(num) || num <= 0 || num > MAX_DURATION_SECONDS) {
      return {
        valid: false,
        error: 'Время должно быть целым числом секунд от 1 до 86400',
      };
    }
    return { valid: true, seconds: num };
  }

  if (typeof duration !== 'string' || duration.trim().length === 0) {
    return {
      valid: false,
      error: 'Укажите время решения в формате мм:сс (например, 08:45)',
    };
  }

  const trimmed = duration.trim();
  const mmss = /^(\d{1,3}):([0-5]\d)$/.exec(trimmed);
  if (mmss) {
    const minutes = Number(mmss[1]);
    const seconds = Number(mmss[2]);
    const total = minutes * 60 + seconds;
    if (total <= 0 || total > MAX_DURATION_SECONDS) {
      return {
        valid: false,
        error: 'Время решения должно быть больше 00:00 и не превышать 24 часа',
      };
    }
    return { valid: true, seconds: total };
  }

  const hhmmss = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(trimmed);
  if (hhmmss) {
    const hours = Number(hhmmss[1]);
    const minutes = Number(hhmmss[2]);
    const seconds = Number(hhmmss[3]);
    const total = hours * 3600 + minutes * 60 + seconds;
    if (total <= 0 || total > MAX_DURATION_SECONDS) {
      return {
        valid: false,
        error: 'Время решения должно быть больше 00:00 и не превышать 24 часа',
      };
    }
    return { valid: true, seconds: total };
  }

  return {
    valid: false,
    error: 'Неверный формат времени: используйте мм:сс (например, 08:45) или чч:мм:сс',
  };
}

/**
 * Validates payload for POST /api/runs.
 */
export function validateCreateRunPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      fieldErrors: {
        _form: 'Тело запроса должно быть JSON-объектом',
      },
    };
  }

  const fieldErrors = {};

  // 1. Title
  const rawTitle = typeof payload.title === 'string' ? payload.title.trim() : '';
  if (rawTitle.length === 0) {
    fieldErrors.title = 'Введите название или источник головоломки';
  } else if (rawTitle.length > MAX_TITLE_LENGTH) {
    fieldErrors.title = `Название не должно превышать ${MAX_TITLE_LENGTH} символов`;
  }

  // 2. Difficulty
  const difficulty = typeof payload.difficulty === 'string' ? payload.difficulty.trim().toLowerCase() : '';
  if (!DIFFICULTIES.includes(difficulty)) {
    fieldErrors.difficulty = `Выберите сложность: ${DIFFICULTIES.join(', ')}`;
  }

  // 3. Duration
  const parsedDuration = parseDuration(payload.duration, payload.durationSeconds);
  if (!parsedDuration.valid) {
    fieldErrors.duration = parsedDuration.error;
  }

  // 4. Mistakes
  let mistakes = null;
  if (payload.mistakes === undefined || payload.mistakes === null || payload.mistakes === '') {
    fieldErrors.mistakes = 'Укажите количество ошибок (0, если без ошибок)';
  } else {
    const num = Number(payload.mistakes);
    if (!Number.isInteger(num) || num < 0 || num > MAX_MISTAKES) {
      fieldErrors.mistakes = `Количество ошибок должно быть целым числом от 0 до ${MAX_MISTAKES}`;
    } else {
      mistakes = num;
    }
  }

  // 5. Initial Sudoku board
  const boardCheck = validateSudokuBoard(payload.initialBoard);
  if (!boardCheck.valid) {
    fieldErrors.initialBoard = boardCheck.error;
  }

  // 6. Notes (optional)
  let notes = '';
  if (payload.notes !== undefined && payload.notes !== null) {
    if (typeof payload.notes !== 'string') {
      fieldErrors.notes = 'Заметка должна быть строкой';
    } else {
      notes = payload.notes.trim();
      if (notes.length > MAX_NOTES_LENGTH) {
        fieldErrors.notes = `Заметка не должна превышать ${MAX_NOTES_LENGTH} символов`;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { valid: false, fieldErrors };
  }

  return {
    valid: true,
    data: {
      title: rawTitle,
      difficulty,
      durationSeconds: parsedDuration.seconds,
      durationFormatted: formatDuration(parsedDuration.seconds),
      mistakes,
      initialBoard: boardCheck.normalized,
      cluesCount: boardCheck.cluesCount,
      notes,
    },
  };
}
