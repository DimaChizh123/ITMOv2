import { useRef, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { DESIGN_TOKENS } from '../theme';
import { BLANK_BOARD } from './validation';

interface BoardEditorProps {
  board: string;
  onChange: (board: string) => void;
  disabled?: boolean;
  error?: string;
}

export function BoardEditor({
  board,
  onChange,
  disabled = false,
  error,
}: BoardEditorProps) {
  const [active, setActive] = useState(0);
  const cells = useRef<(HTMLInputElement | null)[]>([]);

  const normalized = board.length === 81 ? board : BLANK_BOARD;
  const filled = normalized.replace(/0/g, '').length;

  function setCell(index: number, digit: string) {
    onChange(normalized.slice(0, index) + digit + normalized.slice(index + 1));
  }

  return (
    <Box
      component="fieldset"
      sx={{
        minWidth: 0,
        border: 0,
        p: 0,
        m: 0,
      }}
    >
      <Typography
        component="legend"
        variant="body2"
        sx={{
          fontWeight: 600,
          color: error ? DESIGN_TOKENS.rust : DESIGN_TOKENS.ink,
          mb: 1,
          px: 0,
        }}
      >
        Начальная доска *
      </Typography>

      <Box
        sx={{
          borderRadius: '12px',
          border: `1px solid ${error ? DESIGN_TOKENS.rust : DESIGN_TOKENS.line}`,
          bgcolor: DESIGN_TOKENS.paper,
          px: { xs: 1, sm: 2 },
          py: 1.5,
        }}
      >
        <Typography id="board-help" variant="body2" sx={{ mb: 1.5 }}>
          Впишите цифры 1–9 в нужные клетки или вставьте строку из 81 символа. Остальные оставьте пустыми.
        </Typography>

        <Box
          role="group"
          aria-label="Сетка судоку 9 на 9"
          aria-describedby="board-help"
          sx={{
            mx: 'auto',
            display: 'grid',
            width: '100%',
            maxWidth: 410,
            aspectRatio: '1 / 1',
            gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(9, minmax(0, 1fr))',
            overflow: 'hidden',
            borderRadius: '6px',
            border: `2px solid ${DESIGN_TOKENS.ink}`,
            bgcolor: DESIGN_TOKENS.surface,
          }}
        >
          {[...normalized].map((digit, i) => {
            const row = Math.floor(i / 9);
            const col = i % 9;
            const shaded = (Math.floor(row / 3) + Math.floor(col / 3)) % 2 === 1;
            const hasDigit = digit !== '0';

            return (
              <Box
                key={i}
                component="input"
                ref={(node: HTMLInputElement | null) => {
                  cells.current[i] = node;
                }}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                disabled={disabled}
                aria-label={`Строка ${row + 1}, столбец ${col + 1}`}
                tabIndex={i === active ? 0 : -1}
                value={hasDigit ? digit : ''}
                sx={{
                  boxSizing: 'border-box',
                  minWidth: 0,
                  minHeight: 0,
                  width: '100%',
                  height: '100%',
                  p: 0,
                  border: 0,
                  borderRadius: 0,
                  textAlign: 'center',
                  lineHeight: 1,
                  fontFamily: DESIGN_TOKENS.fontMono,
                  fontSize: { xs: '0.9rem', sm: '1rem' },
                  fontWeight: 600,
                  caretColor: DESIGN_TOKENS.rust,
                  color: hasDigit ? DESIGN_TOKENS.rust : DESIGN_TOKENS.ink,
                  bgcolor: hasDigit
                    ? DESIGN_TOKENS.rustTint
                    : shaded
                      ? '#f8f5ef'
                      : DESIGN_TOKENS.surface,
                  borderRight:
                    col === 8
                      ? 'none'
                      : col % 3 === 2
                        ? `2px solid ${DESIGN_TOKENS.ink}`
                        : `1px solid ${DESIGN_TOKENS.line}`,
                  borderBottom:
                    row === 8
                      ? 'none'
                      : row % 3 === 2
                        ? `2px solid ${DESIGN_TOKENS.ink}`
                        : `1px solid ${DESIGN_TOKENS.line}`,
                  '&:hover:not(:disabled)': {
                    bgcolor: DESIGN_TOKENS.rustTint,
                  },
                  '&:focus': {
                    bgcolor: DESIGN_TOKENS.rustTint,
                    outline: `2px solid ${DESIGN_TOKENS.rust}`,
                    outlineOffset: '-2px',
                    position: 'relative',
                    zIndex: 1,
                  },
                }}
                onFocus={(e: React.FocusEvent<HTMLInputElement>) => {
                  setActive(i);
                  e.currentTarget.select();
                }}
                onPaste={(e: React.ClipboardEvent<HTMLInputElement>) => {
                  const pasted = e.clipboardData.getData('text').replace(/\s+/g, '');
                  if (pasted.length === 81 && /^[0-9.]+$/.test(pasted)) {
                    e.preventDefault();
                    onChange(pasted.replace(/\./g, '0'));
                  }
                }}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const val = e.target.value;
                  if (!val) {
                    setCell(i, '0');
                  } else if (
                    /^[0-9.]+$/.test(val.replace(/\s+/g, '')) &&
                    val.replace(/\s+/g, '').length === 81
                  ) {
                    onChange(val.replace(/\s+/g, '').replace(/\./g, '0'));
                  } else if (/[0-9]$/.test(val)) {
                    setCell(i, val.slice(-1));
                  }
                }}
                onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    return;
                  }
                  if (e.key === 'Backspace' || e.key === 'Delete') {
                    e.preventDefault();
                    setCell(i, '0');
                    return;
                  }
                  const next =
                    e.key === 'ArrowRight' && col < 8
                      ? i + 1
                      : e.key === 'ArrowLeft' && col > 0
                        ? i - 1
                        : e.key === 'ArrowDown' && row < 8
                          ? i + 9
                          : e.key === 'ArrowUp' && row > 0
                            ? i - 9
                            : null;
                  if (next !== null) {
                    e.preventDefault();
                    cells.current[next]?.focus();
                  }
                }}
              />
            );
          })}
        </Box>

        <Box
          sx={{
            mt: 1.5,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography variant="body2">
            Заполнено:{' '}
            <Box component="span" sx={{ fontFamily: DESIGN_TOKENS.fontMono, fontWeight: 600 }}>
              {filled} / 81
            </Box>
          </Typography>

          <Button
            type="button"
            variant="text"
            size="small"
            disabled={disabled || filled === 0}
            onClick={() => {
              onChange(BLANK_BOARD);
              cells.current[0]?.focus();
            }}
            sx={{
              minHeight: 36,
              px: 1.25,
              color: DESIGN_TOKENS.muted,
            }}
          >
            Очистить
          </Button>
        </Box>
      </Box>

      {error && (
        <Typography
          role="alert"
          variant="caption"
          sx={{ display: 'block', mt: 0.75, color: DESIGN_TOKENS.rust, fontWeight: 500 }}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
}
