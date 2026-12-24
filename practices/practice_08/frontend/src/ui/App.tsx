import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Container,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import { ApiError, api } from '../api/client';
import type { Difficulty, FieldErrors, Stats, SudokuRun } from '../api/types';
import { DESIGN_TOKENS } from '../theme';
import { BoardEditor } from './BoardEditor';
import { HeroArt, Icon, type IconName } from './Icons';
import { RunDialog } from './RunDialog';
import { StatsCards } from './StatsCards';
import {
  BLANK_BOARD,
  DIFFICULTY_OPTIONS,
  getDifficultyMeta,
  type RunFormValues,
  validateRunForm,
} from './validation';

type SortOption = 'recent' | 'old' | 'fast' | 'errors';

const DATE_FORMAT = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
});

const INITIAL_FORM: RunFormValues = {
  title: '',
  difficulty: 'medium',
  duration: '',
  mistakes: '0',
  initialBoard: BLANK_BOARD,
  notes: '',
};

function PanelHeading({
  icon,
  title,
  subtitle,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 40,
          height: 40,
          borderRadius: '12px',
          bgcolor: DESIGN_TOKENS.rustTint,
          color: DESIGN_TOKENS.rust,
          flexShrink: 0,
        }}
      >
        <Icon name={icon} size={20} />
      </Box>
      <Box>
        <Typography variant="h6" component="h2" sx={{ lineHeight: 1.2 }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      </Box>
    </Box>
  );
}

export default function App() {
  // Runs & stats state
  const [runs, setRuns] = useState<SudokuRun[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filter & sort
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | Difficulty>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  // Form state
  const [form, setForm] = useState<RunFormValues>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // Dialog & notifications
  const [selectedRun, setSelectedRun] = useState<SudokuRun | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const loadRuns = useCallback(
    async (filterOverride?: 'all' | Difficulty) => {
      const activeDiff = filterOverride !== undefined ? filterOverride : difficultyFilter;
      setLoading(true);
      setLoadError(null);
      try {
        const data = await api.listRuns({
          difficulty: activeDiff === 'all' ? undefined : activeDiff,
        });
        setRuns(data.runs);
        setStats(data.stats);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Не удалось загрузить список партий';
        setLoadError(message);
      } finally {
        setLoading(false);
      }
    },
    [difficultyFilter]
  );

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  const sortedRuns = useMemo(() => {
    const copy = [...runs];
    copy.sort((a, b) => {
      if (sortBy === 'fast') return a.durationSeconds - b.durationSeconds;
      if (sortBy === 'errors') return a.mistakes - b.mistakes;
      if (sortBy === 'old') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return copy;
  }, [runs, sortBy]);

  function updateField<K extends keyof RunFormValues>(field: K, value: RunFormValues[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (submitError) {
      setSubmitError(null);
    }
  }

  function resetForm() {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setSubmitError(null);
  }

  function notifySuccess(msg: string) {
    setStatusMessage(msg);
    setSnackbarOpen(true);
  }

  async function submitForm() {
    if (submittingRef.current) {
      return;
    }

    const clientErrors = validateRunForm(form);
    if (Object.keys(clientErrors).length > 0) {
      setFormErrors(clientErrors);
      setSubmitError('Проверьте правильность заполнения формы');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormErrors({});
    setSubmitError(null);

    try {
      const payload = {
        title: form.title.trim(),
        difficulty: form.difficulty,
        duration: form.duration.trim(),
        mistakes: Number(form.mistakes),
        initialBoard: form.initialBoard,
        notes: form.notes.trim() || undefined,
      };

      const saved = editingId
        ? await api.updateRun(editingId, payload)
        : await api.createRun(payload);

      setStats(saved.stats);
      const nextFilter =
        difficultyFilter !== 'all' && difficultyFilter !== payload.difficulty
          ? 'all'
          : difficultyFilter;
      if (nextFilter !== difficultyFilter) {
        setDifficultyFilter('all');
      }

      notifySuccess(editingId ? 'Изменения сохранены.' : 'Партия добавлена в журнал.');
      setEditingId(null);
      setForm({ ...INITIAL_FORM, difficulty: payload.difficulty });
      await loadRuns(nextFilter);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFormErrors(err.fieldErrors);
      }
      const message = err instanceof Error ? err.message : 'Не удалось сохранить партию';
      setSubmitError(message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await submitForm();
  }

  function handleStartEdit(run: SudokuRun) {
    setSelectedRun(null);
    setEditingId(run.id);
    setForm({
      title: run.title,
      difficulty: run.difficulty,
      duration: run.durationFormatted,
      mistakes: String(run.mistakes),
      initialBoard: run.initialBoard,
      notes: run.notes ?? '',
    });
    setFormErrors({});
    setSubmitError(null);
    titleInputRef.current?.focus();
  }

  async function handleDeleteRun(run: SudokuRun) {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await api.deleteRun(run.id);
      setStats(res.stats);
      if (editingId === run.id) {
        resetForm();
      }
      setSelectedRun(null);
      notifySuccess('Партия удалена.');
      await loadRuns();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось удалить запись';
      setLoadError(message);
      setSelectedRun(null);
    } finally {
      setDeleting(false);
    }
  }

  const todayFormatted = useMemo(() => DATE_FORMAT.format(new Date()), []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Header */}
      <AppBar
        position="static"
        color="transparent"
        elevation={0}
        sx={{
          bgcolor: DESIGN_TOKENS.headerBg,
          border: 0,
          borderBottom: `1px solid ${DESIGN_TOKENS.line}`,
          borderRadius: 0,
        }}
      >
        <Toolbar disableGutters sx={{ minHeight: 68 }}>
          <Container
            maxWidth="lg"
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              px: { xs: 2, sm: 3, lg: 4 },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <Box
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 36,
                  height: 36,
                  borderRadius: '10px',
                  bgcolor: DESIGN_TOKENS.rust,
                  color: '#ffffff',
                }}
              >
                <Icon name="grid" size={19} />
              </Box>
              <Typography
                variant="subtitle1"
                component="span"
                sx={{ fontSize: { xs: '1rem', sm: '1.125rem' }, fontWeight: 700, letterSpacing: '-0.02em' }}
              >
                Sudoku Run Log
                <Box component="span" sx={{ color: DESIGN_TOKENS.rust }}>
                  .
                </Box>
              </Typography>
            </Box>

            <Chip
              variant="outlined"
              icon={<Icon name="calendar" size={15} />}
              label={todayFormatted}
              sx={{
                bgcolor: DESIGN_TOKENS.surface,
                borderColor: DESIGN_TOKENS.line,
                color: DESIGN_TOKENS.muted,
                fontWeight: 500,
                px: 0.5,
                '& .MuiChip-icon': { color: DESIGN_TOKENS.muted, ml: 0.75 },
              }}
            />
          </Container>
        </Toolbar>
      </AppBar>

      {/* Main content */}
      <Container
        maxWidth="lg"
        component="main"
        sx={{ px: { xs: 2, sm: 3, lg: 4 }, pt: { xs: 3, lg: 4 }, pb: 4.5, flex: 1 }}
      >
        {/* Hero banner */}
        <Paper
          component="section"
          sx={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            minHeight: 212,
            overflow: 'hidden',
            borderRadius: '22px',
            borderColor: DESIGN_TOKENS.heroBorder,
            bgcolor: DESIGN_TOKENS.heroBg,
            px: { xs: 2.5, sm: 4.5, lg: 5.5 },
            py: 4,
          }}
        >
          <HeroArt />
          <Box sx={{ position: 'relative', maxWidth: { xs: '100%', md: '64%' } }}>
            <Typography
              sx={{
                mb: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                fontSize: '0.84rem',
                fontWeight: 600,
                letterSpacing: '0.14em',
                color: DESIGN_TOKENS.heroEyebrow,
              }}
            >
              <Box
                component="span"
                sx={{ display: 'inline-block', width: 24, height: '1px', bgcolor: 'currentColor' }}
              />
              ЛИЧНЫЙ ТРЕКЕР СУДОКУ
            </Typography>
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '2.25rem', sm: '3.2rem', lg: '4.1rem' },
                color: DESIGN_TOKENS.heroHeading,
              }}
            >
              Sudoku Run Log
              <Box component="span" sx={{ color: DESIGN_TOKENS.rust }}>
                .
              </Box>
            </Typography>
            <Typography
              sx={{
                mt: 1.5,
                maxWidth: 460,
                fontSize: '1rem',
                lineHeight: 1.6,
                color: DESIGN_TOKENS.heroText,
              }}
            >
              Записывайте партии, следите за прогрессом и побивайте личные рекорды.
            </Typography>
          </Box>
        </Paper>

        {/* Summary metrics */}
        <Box sx={{ mt: 2.5 }}>
          <StatsCards stats={stats} />
        </Box>

        {/* Two-column body */}
        <Box
          sx={{
            mt: 2.5,
            display: 'grid',
            alignItems: 'start',
            gap: 2.5,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '1.09fr 1fr' },
          }}
        >
          {/* Left: Form */}
          <Paper
            component="section"
            aria-label="Форма партии"
            sx={{ p: { xs: 2, sm: 3 }, minWidth: 0 }}
          >
            <Box sx={{ mb: 2.5 }}>
              <PanelHeading
                icon={editingId ? 'edit' : 'plus'}
                title={editingId ? 'Редактирование партии' : 'Новая партия'}
                subtitle={
                  editingId
                    ? 'Сохраните изменения в журнале.'
                    : 'Добавьте результат решения судоку.'
                }
              />
            </Box>

            <Box
              component="form"
              noValidate
              onSubmit={handleFormSubmit}
              sx={{ display: 'grid', gap: 2 }}
            >
              <TextField
                id="run-title"
                inputRef={titleInputRef}
                label="Название · необязательно"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Например, утреннее судоку (иначе сгенерируется само)"
                fullWidth
                inputProps={{ maxLength: 120 }}
                error={Boolean(formErrors.title)}
                helperText={formErrors.title}
              />

              <Box
                sx={{
                  display: 'grid',
                  gap: 1.5,
                  gridTemplateColumns: { xs: '1fr', sm: '1.3fr 1fr 0.8fr' },
                }}
              >
                <TextField
                  id="run-difficulty"
                  select
                  label="Сложность"
                  value={form.difficulty}
                  onChange={(e) => updateField('difficulty', e.target.value as Difficulty)}
                  error={Boolean(formErrors.difficulty)}
                  helperText={formErrors.difficulty}
                >
                  {DIFFICULTY_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  id="run-duration"
                  label="Время (ММ:СС)"
                  value={form.duration}
                  onChange={(e) => updateField('duration', e.target.value)}
                  placeholder="08:24"
                  required
                  inputProps={{
                    maxLength: 8,
                    style: { fontFamily: DESIGN_TOKENS.fontMono },
                  }}
                  error={Boolean(formErrors.duration)}
                  helperText={formErrors.duration}
                />

                <TextField
                  id="run-mistakes"
                  label="Ошибки"
                  type="number"
                  value={form.mistakes}
                  onChange={(e) => updateField('mistakes', e.target.value)}
                  required
                  inputProps={{
                    min: 0,
                    max: 99,
                    step: 1,
                    style: { fontFamily: DESIGN_TOKENS.fontMono },
                  }}
                  error={Boolean(formErrors.mistakes)}
                  helperText={formErrors.mistakes}
                />
              </Box>

              <BoardEditor
                board={form.initialBoard}
                onChange={(board) => updateField('initialBoard', board)}
                disabled={submitting}
                error={formErrors.initialBoard}
              />

              <TextField
                id="run-notes"
                label="Заметка · необязательно"
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Что запомнилось в этой партии?"
                multiline
                minRows={2}
                inputProps={{ maxLength: 500 }}
                error={Boolean(formErrors.notes)}
                helperText={formErrors.notes}
              />

              {submitError && (
                <Alert
                  severity="error"
                  action={
                    Object.keys(formErrors).length === 0 ? (
                      <Button
                        type="button"
                        color="inherit"
                        size="small"
                        onClick={() => void submitForm()}
                      >
                        Повторить
                      </Button>
                    ) : undefined
                  }
                >
                  {submitError}
                </Alert>
              )}

              <Stack direction="row" spacing={1.25} flexWrap="wrap">
                <Button
                  type="submit"
                  variant="contained"
                  disabled={submitting}
                  startIcon={
                    submitting ? <CircularProgress size={16} color="inherit" /> : undefined
                  }
                  endIcon={!submitting ? <Icon name="arrow" size={18} /> : undefined}
                  sx={{ flexGrow: 1 }}
                >
                  {submitting
                    ? 'Сохранение…'
                    : editingId
                      ? 'Сохранить изменения'
                      : 'Записать партию'}
                </Button>

                {editingId && (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={submitting}
                    onClick={resetForm}
                  >
                    Отмена
                  </Button>
                )}
              </Stack>

              <Typography
                role="status"
                aria-live="polite"
                variant="body2"
                sx={{
                  color: DESIGN_TOKENS.successText,
                  fontWeight: 500,
                  minHeight: statusMessage ? 'auto' : 0,
                  ...(statusMessage
                    ? {}
                    : {
                        position: 'absolute',
                        width: 1,
                        height: 1,
                        overflow: 'hidden',
                        clip: 'rect(0 0 0 0)',
                      }),
                }}
              >
                {statusMessage}
              </Typography>
            </Box>
          </Paper>

          {/* Right: Journal */}
          <Paper
            component="section"
            aria-label="Журнал партий"
            sx={{ p: { xs: 2, sm: 3 }, minWidth: 0 }}
          >
            <Box
              sx={{
                mb: 2.5,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 1,
              }}
            >
              <PanelHeading
                icon="list"
                title="Журнал партий"
                subtitle="История ваших результатов."
              />
              <Chip
                size="small"
                label={sortedRuns.length}
                aria-label={`Показано записей: ${sortedRuns.length}`}
                sx={{
                  mt: 0.5,
                  bgcolor: DESIGN_TOKENS.paper,
                  color: DESIGN_TOKENS.muted,
                  fontFamily: DESIGN_TOKENS.fontMono,
                  fontWeight: 600,
                }}
              />
            </Box>

            <Box
              sx={{
                mb: 2,
                display: 'grid',
                gap: 1.25,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              <TextField
                id="filter-difficulty"
                select
                size="small"
                label="Фильтр по сложности"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'all' | Difficulty)}
              >
                <MenuItem value="all">Все сложности</MenuItem>
                {DIFFICULTY_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                id="sort-runs"
                select
                size="small"
                label="Сортировка партий"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
              >
                <MenuItem value="recent">Сначала новые</MenuItem>
                <MenuItem value="old">Сначала старые</MenuItem>
                <MenuItem value="fast">Лучшее время</MenuItem>
                <MenuItem value="errors">Меньше ошибок</MenuItem>
              </TextField>
            </Box>

            {loading ? (
              <Stack
                role="status"
                aria-live="polite"
                alignItems="center"
                justifyContent="center"
                spacing={1.5}
                sx={{ py: 6 }}
              >
                <CircularProgress size={28} />
                <Typography variant="body2">Загрузка партий…</Typography>
              </Stack>
            ) : loadError ? (
              <Alert
                severity="error"
                action={
                  <Button
                    type="button"
                    color="inherit"
                    size="small"
                    onClick={() => void loadRuns()}
                  >
                    Повторить попытку
                  </Button>
                }
              >
                {loadError}
              </Alert>
            ) : sortedRuns.length === 0 ? (
              <Box
                sx={{
                  borderRadius: '12px',
                  border: `1px dashed ${DESIGN_TOKENS.line}`,
                  px: 2,
                  py: 4.5,
                  textAlign: 'center',
                }}
              >
                <Typography variant="body2">
                  {difficultyFilter !== 'all'
                    ? 'Нет партий с такой сложностью.'
                    : 'Пока нет партий. Запишите первую!'}
                </Typography>
              </Box>
            ) : (
              <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                {sortedRuns.map((run) => {
                  const diffMeta = getDifficultyMeta(run.difficulty);
                  return (
                    <Card
                      key={run.id}
                      component="li"
                      sx={{
                        borderRadius: '12px',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease',
                        '&:hover': {
                          borderColor: '#ce9e8d',
                          bgcolor: '#fffaf6',
                        },
                      }}
                    >
                      <CardActionArea
                        aria-haspopup="dialog"
                        onClick={() => setSelectedRun(run)}
                        sx={{
                          p: { xs: 1.5, sm: 1.75 },
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1.5,
                        }}
                      >
                        <Box sx={{ minWidth: 0, flexGrow: 1, flexBasis: '9rem' }}>
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 700, wordBreak: 'break-word', color: DESIGN_TOKENS.ink }}
                          >
                            {run.title}
                          </Typography>
                          <Box
                            sx={{
                              mt: 0.75,
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: 1,
                            }}
                          >
                            <Chip
                              size="small"
                              label={diffMeta.label}
                              sx={{
                                height: 22,
                                borderRadius: '6px',
                                bgcolor: diffMeta.bg,
                                color: diffMeta.color,
                                fontWeight: 600,
                                fontSize: '0.75rem',
                              }}
                            />
                            <Typography variant="body2" sx={{ fontSize: '0.84rem' }}>
                              {DATE_FORMAT.format(new Date(run.createdAt))}
                            </Typography>
                          </Box>
                        </Box>

                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: { xs: 1.5, sm: 2 },
                            flexShrink: 0,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.75,
                              fontFamily: DESIGN_TOKENS.fontMono,
                              fontSize: '0.875rem',
                              fontWeight: 600,
                              color: DESIGN_TOKENS.ink,
                            }}
                          >
                            <Icon name="clock" size={15} />
                            {run.durationFormatted}
                          </Box>

                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.5,
                              fontFamily: DESIGN_TOKENS.fontMono,
                              fontSize: '0.875rem',
                              fontWeight: 500,
                              color: run.mistakes > 0 ? DESIGN_TOKENS.rust : DESIGN_TOKENS.muted,
                            }}
                          >
                            <Icon name="alert" size={15} />
                            <Box
                              component="span"
                              sx={{
                                position: 'absolute',
                                width: 1,
                                height: 1,
                                overflow: 'hidden',
                                clip: 'rect(0 0 0 0)',
                              }}
                            >
                              Ошибок:{' '}
                            </Box>
                            {run.mistakes}
                          </Box>

                          <Box sx={{ color: DESIGN_TOKENS.muted }}>
                            <Icon name="right" size={16} />
                          </Box>
                        </Box>
                      </CardActionArea>
                    </Card>
                  );
                })}
              </Stack>
            )}
          </Paper>
        </Box>

        {/* Footer */}
        <Box
          component="footer"
          sx={{
            mt: 4,
            pt: 2,
            borderTop: `1px solid ${DESIGN_TOKENS.line}`,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography variant="body2">Sudoku Run Log</Typography>
          <Typography variant="body2">Данные сохраняются на сервере</Typography>
        </Box>
      </Container>

      <RunDialog
        open={Boolean(selectedRun)}
        run={selectedRun}
        deleting={deleting}
        onClose={() => setSelectedRun(null)}
        onEdit={handleStartEdit}
        onDelete={(run) => void handleDeleteRun(run)}
      />

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3500}
        onClose={() => setSnackbarOpen(false)}
      >
        <Alert severity="success" onClose={() => setSnackbarOpen(false)}>
          {statusMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}
