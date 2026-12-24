export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];

export const SAMPLE_BOARDS = [
  {
    difficulty: 'easy',
    title: 'Классическое судоку #1 (Лёгкий)',
    initialBoard:
      '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
  },
  {
    difficulty: 'medium',
    title: 'Вечерняя партия #14 (Средний)',
    initialBoard:
      '000260701680070090190004500820100040004602900050003028009300074040050036703018000',
  },
  {
    difficulty: 'hard',
    title: 'NYT Hard #412 (Сложный)',
    initialBoard:
      '000000907000420180000705026100904000050000040000507009920108000034059000507000000',
  },
  {
    difficulty: 'expert',
    title: 'Экспертная сетка #7 (Эксперт)',
    initialBoard:
      '800000000003600000070090200050007000000045700000100030001000068008500010090000400',
  },
];

/**
 * Strips whitespace and converts '.' placeholders to '0'.
 */
export function normalizeBoard(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.replace(/\s+/g, '').replace(/\./g, '0');
}

/**
 * Validates an 81-cell initial Sudoku board (digits 0-9 or '.').
 * Checks length, allowed characters, non-empty board, and absence of conflicts
 * in rows, columns, and 3x3 boxes.
 */
export function validateSudokuBoard(raw) {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return {
      valid: false,
      error: 'Введите изначальную доску (81 символ: цифры 0-9 или точки)',
    };
  }

  const stripped = raw.replace(/\s+/g, '');

  if (!/^[0-9.]+$/.test(stripped)) {
    return {
      valid: false,
      error: 'Доска может содержать только цифры 0-9, точки (.) и пробелы/переносы строк',
    };
  }

  if (stripped.length !== 81) {
    return {
      valid: false,
      error: `Изначальная доска должна содержать ровно 81 клетку (сейчас: ${stripped.length})`,
    };
  }

  const normalized = stripped.replace(/\./g, '0');
  let cluesCount = 0;

  // Check rows
  for (let row = 0; row < 9; row++) {
    const seen = new Set();
    for (let col = 0; col < 9; col++) {
      const ch = normalized[row * 9 + col];
      if (ch === '0') continue;
      cluesCount++;
      if (seen.has(ch)) {
        return {
          valid: false,
          error: `Конфликт на доске: цифра ${ch} повторяется в строке ${row + 1}`,
        };
      }
      seen.add(ch);
    }
  }

  if (cluesCount === 0) {
    return {
      valid: false,
      error: 'Доска не может быть полностью пустой — укажите хотя бы одну исходную цифру',
    };
  }

  // Check columns
  for (let col = 0; col < 9; col++) {
    const seen = new Set();
    for (let row = 0; row < 9; row++) {
      const ch = normalized[row * 9 + col];
      if (ch === '0') continue;
      if (seen.has(ch)) {
        return {
          valid: false,
          error: `Конфликт на доске: цифра ${ch} повторяется в столбце ${col + 1}`,
        };
      }
      seen.add(ch);
    }
  }

  // Check 3x3 boxes
  for (let boxRow = 0; boxRow < 3; boxRow++) {
    for (let boxCol = 0; boxCol < 3; boxCol++) {
      const seen = new Set();
      const boxNumber = boxRow * 3 + boxCol + 1;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const ch = normalized[(boxRow * 3 + r) * 9 + (boxCol * 3 + c)];
          if (ch === '0') continue;
          if (seen.has(ch)) {
            return {
              valid: false,
              error: `Конфликт на доске: цифра ${ch} повторяется в блоке 3×3 №${boxNumber}`,
            };
          }
          seen.add(ch);
        }
      }
    }
  }

  return {
    valid: true,
    normalized,
    cluesCount,
  };
}
