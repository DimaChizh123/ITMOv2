import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import type { SudokuRun } from '../api/types';
import { DESIGN_TOKENS } from '../theme';
import { Icon } from './Icons';
import { getDifficultyMeta } from './validation';

const DATE_FORMAT = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
});

function SudokuBoardPreview({ board }: { board: string }) {
  const normalized = board.replace(/\s+/g, '').replace(/\./g, '0').padEnd(81, '0').slice(0, 81);
  const cells = normalized.split('');

  return (
    <Box
      role="region"
      aria-label="Начальная доска судоку 9 на 9"
      sx={{
        mx: 'auto',
        display: 'grid',
        width: '100%',
        maxWidth: 342,
        aspectRatio: '1 / 1',
        gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
        gridTemplateRows: 'repeat(9, minmax(0, 1fr))',
        overflow: 'hidden',
        borderRadius: '6px',
        border: `2px solid ${DESIGN_TOKENS.ink}`,
        bgcolor: DESIGN_TOKENS.surface,
      }}
    >
      {cells.map((cell, i) => {
        const row = Math.floor(i / 9);
        const col = i % 9;
        const shaded = (Math.floor(row / 3) + Math.floor(col / 3)) % 2 === 1;
        const isGiven = /[1-9]/.test(cell);

        return (
          <Box
            key={i}
            sx={{
              boxSizing: 'border-box',
              minWidth: 0,
              minHeight: 0,
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
              fontFamily: DESIGN_TOKENS.fontMono,
              fontSize: { xs: '0.9rem', sm: '1rem' },
              fontWeight: 600,
              color: isGiven ? DESIGN_TOKENS.rust : DESIGN_TOKENS.ink,
              bgcolor: isGiven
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
            }}
          >
            {isGiven ? cell : ''}
          </Box>
        );
      })}
    </Box>
  );
}

interface RunDialogProps {
  open: boolean;
  run: SudokuRun | null;
  deleting: boolean;
  onClose: () => void;
  onEdit: (run: SudokuRun) => void;
  onDelete: (run: SudokuRun) => void;
}

export function RunDialog({
  open,
  run,
  deleting,
  onClose,
  onEdit,
  onDelete,
}: RunDialogProps) {
  const [view, setView] = useState<'summary' | 'board' | 'delete'>('summary');

  useEffect(() => {
    if (open) {
      setView('summary');
    }
  }, [open, run?.id]);

  const diffMeta = run ? getDifficultyMeta(run.difficulty) : null;

  return (
    <Dialog
      open={open}
      onClose={deleting ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="run-dialog-title"
    >
      <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        {run && (
          <>
            <Box
              sx={{
                mb: 2,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, color: DESIGN_TOKENS.rust }}
                >
                  {DATE_FORMAT.format(new Date(run.createdAt))}
                </Typography>
                <Typography
                  id="run-dialog-title"
                  variant="h5"
                  component="h2"
                  sx={{ mt: 0.5, wordBreak: 'break-word' }}
                >
                  {run.title}
                </Typography>
              </Box>
              <Button
                type="button"
                variant="outlined"
                aria-label="Закрыть"
                disabled={deleting}
                onClick={onClose}
                sx={{ minWidth: 44, px: 1.25 }}
              >
                <Icon name="close" size={18} />
              </Button>
            </Box>

            {view === 'delete' ? (
              <Stack spacing={2.5}>
                <Typography variant="body1">
                  Удалить эту партию? Результат исчезнет из журнала и сводки.
                </Typography>
                <Stack direction="row" spacing={1.5} flexWrap="wrap">
                  <Button
                    type="button"
                    variant="contained"
                    disabled={deleting}
                    startIcon={
                      deleting ? <CircularProgress size={16} color="inherit" /> : undefined
                    }
                    onClick={() => onDelete(run)}
                  >
                    {deleting ? 'Удаление…' : 'Удалить партию'}
                  </Button>
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={deleting}
                    onClick={() => setView('summary')}
                  >
                    Отмена
                  </Button>
                </Stack>
              </Stack>
            ) : (
              <>
                <Stack
                  direction="row"
                  spacing={1}
                  role="group"
                  aria-label="Раздел карточки"
                  sx={{ mb: 2.5 }}
                >
                  {(['summary', 'board'] as const).map((tab) => {
                    const active = view === tab;
                    return (
                      <Button
                        key={tab}
                        type="button"
                        variant="outlined"
                        aria-pressed={active}
                        onClick={() => setView(tab)}
                        sx={{
                          bgcolor: active ? DESIGN_TOKENS.rustTint : 'transparent',
                          color: active ? DESIGN_TOKENS.rust : DESIGN_TOKENS.ink,
                          borderColor: active ? DESIGN_TOKENS.heroBorder : DESIGN_TOKENS.line,
                          '&:hover': {
                            bgcolor: active ? DESIGN_TOKENS.rustTint : DESIGN_TOKENS.paper,
                          },
                        }}
                      >
                        {tab === 'summary' ? 'Сводка' : 'Доска'}
                      </Button>
                    );
                  })}
                </Stack>

                {view === 'board' ? (
                  <Stack spacing={1.5}>
                    <SudokuBoardPreview board={run.initialBoard} />
                    <Typography variant="body2" textAlign="center">
                      Исходных цифр на доске:{' '}
                      <Box component="span" sx={{ fontFamily: DESIGN_TOKENS.fontMono, fontWeight: 600 }}>
                        {run.cluesCount} / 81
                      </Box>
                    </Typography>
                  </Stack>
                ) : (
                  <Stack spacing={2.5}>
                    <Box
                      component="dl"
                      sx={{
                        m: 0,
                        display: 'grid',
                        gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' },
                        gap: 1.25,
                      }}
                    >
                      {[
                        { label: 'Сложность', value: diffMeta?.label ?? run.difficulty, mono: false },
                        { label: 'Время', value: run.durationFormatted, mono: true },
                        { label: 'Ошибки', value: String(run.mistakes), mono: true },
                      ].map((item) => (
                        <Box
                          key={item.label}
                          sx={{
                            borderRadius: '10px',
                            bgcolor: DESIGN_TOKENS.paper,
                            p: 1.5,
                          }}
                        >
                          <Typography component="dt" variant="body2">
                            {item.label}
                          </Typography>
                          <Typography
                            component="dd"
                            sx={{
                              m: 0,
                              mt: 0.5,
                              fontWeight: 600,
                              fontFamily: item.mono ? DESIGN_TOKENS.fontMono : DESIGN_TOKENS.fontSans,
                            }}
                          >
                            {item.value}
                          </Typography>
                        </Box>
                      ))}
                    </Box>

                    <Box>
                      <Typography variant="subtitle2" component="h3" sx={{ fontWeight: 600 }}>
                        Заметка
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          mt: 0.5,
                          wordBreak: 'break-word',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {run.notes || 'Нет заметки.'}
                      </Typography>
                    </Box>
                  </Stack>
                )}

                <Divider sx={{ my: 2.5 }} />

                <Stack direction="row" spacing={1.5} flexWrap="wrap">
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<Icon name="edit" size={16} />}
                    onClick={() => onEdit(run)}
                  >
                    Редактировать
                  </Button>
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<Icon name="trash" size={16} />}
                    onClick={() => setView('delete')}
                    sx={{ color: DESIGN_TOKENS.rust }}
                  >
                    Удалить
                  </Button>
                </Stack>
              </>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
