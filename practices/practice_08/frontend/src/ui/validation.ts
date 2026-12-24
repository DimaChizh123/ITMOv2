import type { Difficulty, FieldErrors } from '../api/types';

export const BLANK_BOARD = '0'.repeat(81);

export const DIFFICULTY_OPTIONS: {
  value: Difficulty;
  label: string;
  bg: string;
  color: string;
}[] = [
  { value: 'easy', label: 'Лёгкая', bg: '#e7efe1', color: '#3b5835' },
  { value: 'medium', label: 'Средняя', bg: '#f8eed6', color: '#70501c' },
  { value: 'hard', label: 'Сложная', bg: '#fae5de', color: '#8e361f' },
  { value: 'expert', label: 'Эксперт', bg: '#ede6f5', color: '#604279' },
];

export function getDifficultyMeta(difficulty: Difficulty) {
  return (
    DIFFICULTY_OPTIONS.find((item) => item.value === difficulty) ?? {
      value: difficulty,
      label: difficulty,
      bg: '#f8f7f3',
      color: '#615e55',
    }
  );
}

export interface RunFormValues {
  title: string;
  difficulty: Difficulty;
  duration: string;
  mistakes: string;
  initialBoard: string;
  notes: string;
}

export function validateRunForm(values: RunFormValues): FieldErrors {
  const errors: FieldErrors = {};

  // 1. Title (optional; auto-generated on server if blank)
  const title = values.title.trim();
  if (title.length > 120) {
    errors.title = 'Название не должно превышать 120 символов';
  }

  // 2. Duration
  const duration = values.duration.trim();
  if (!duration) {
    errors.duration = 'Укажите время решения в формате ММ:СС (например, 08:24)';
  } else {
    const mmss = /^(\d{1,3}):([0-5]\d)$/.exec(duration);
    const hhmmss = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(duration);
    if (!mmss && !hhmmss) {
      errors.duration = 'Неверный формат времени: используйте ММ:СС (например, 08:24) или ЧЧ:ММ:СС';
    } else {
      const totalSeconds = mmss
        ? Number(mmss[1]) * 60 + Number(mmss[2])
        : Number(hhmmss![1]) * 3600 + Number(hhmmss![2]) * 60 + Number(hhmmss![3]);
      if (totalSeconds <= 0 || totalSeconds > 86400) {
        errors.duration = 'Время решения должно быть больше 00:00 и не превышать 24 часа';
      }
    }
  }

  // 3. Mistakes
  const rawMistakes = values.mistakes.trim();
  if (rawMistakes === '') {
    errors.mistakes = 'Укажите количество ошибок (0, если без ошибок)';
  } else {
    const num = Number(rawMistakes);
    if (!Number.isInteger(num) || num < 0 || num > 99) {
      errors.mistakes = 'Количество ошибок должно быть целым числом от 0 до 99';
    }
  }

  // 4. Initial Sudoku board
  const strippedBoard = values.initialBoard.replace(/\s+/g, '');
  if (!strippedBoard || strippedBoard === BLANK_BOARD) {
    errors.initialBoard = 'Впишите хотя бы одну цифру в начальную доску';
  } else if (!/^[0-9.]+$/.test(strippedBoard)) {
    errors.initialBoard = 'Доска может содержать только цифры 0–9 и точки (.)';
  } else if (strippedBoard.length !== 81) {
    errors.initialBoard = `Изначальная доска должна содержать ровно 81 клетку (сейчас: ${strippedBoard.length})`;
  } else if (!/[1-9]/.test(strippedBoard)) {
    errors.initialBoard = 'Впишите хотя бы одну цифру в начальную доску';
  }

  // 5. Notes
  if (values.notes.trim().length > 500) {
    errors.notes = 'Заметка не должна превышать 500 символов';
  }

  return errors;
}
