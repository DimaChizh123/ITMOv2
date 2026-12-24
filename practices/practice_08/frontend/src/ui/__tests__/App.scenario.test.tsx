import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import type { Stats, SudokuRun } from '../../api/types';
import { EMPTY_STATS, SINGLE_RUN_STATS, VALID_BOARD } from './fixtures';

let storedRuns: SudokuRun[] = [];
let storedStats: Stats = EMPTY_STATS;

const server = setupServer(
  http.get('/api/runs', () =>
    HttpResponse.json({
      runs: storedRuns,
      total: storedRuns.length,
      stats: storedStats,
    })
  ),
  http.post('/api/runs', async ({ request }) => {
    const body = (await request.json()) as {
      title: string;
      difficulty: SudokuRun['difficulty'];
      duration: string;
      mistakes: number;
      initialBoard: string;
      notes?: string;
    };

    const created: SudokuRun = {
      id: 'created-1',
      title: body.title.trim() || `Партия №${storedRuns.length + 1}`,
      difficulty: body.difficulty,
      durationSeconds: 504,
      durationFormatted: body.duration,
      mistakes: body.mistakes,
      initialBoard: body.initialBoard,
      cluesCount: body.initialBoard.replace(/0/g, '').length,
      notes: body.notes ?? '',
      createdAt: '2026-12-24T06:00:00.000Z',
    };

    storedRuns = [created, ...storedRuns];
    storedStats = {
      ...SINGLE_RUN_STATS,
      bestTimeSeconds: 504,
      bestTimeFormatted: '08:24',
      averageTimeSeconds: 504,
      averageTimeFormatted: '08:24',
      flawlessRuns: body.mistakes === 0 ? 1 : 0,
      flawlessRate: body.mistakes === 0 ? 100 : 0,
    };

    return HttpResponse.json({ run: created, stats: storedStats }, { status: 201 });
  }),
  http.delete('/api/runs/:id', ({ params }) => {
    storedRuns = storedRuns.filter((r) => r.id !== params.id);
    storedStats = EMPTY_STATS;
    return HttpResponse.json({ deletedId: String(params.id), stats: storedStats });
  })
);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  storedRuns = [];
  storedStats = EMPTY_STATS;
});
afterAll(() => server.close());

it('проходит полный пользовательский сценарий: пустой журнал → запись партии с автоназванием → просмотр доски → удаление', async () => {
  const user = userEvent.setup();
  render(<App />);

  // 1. Исходное пустое состояние
  expect(await screen.findByText('Пока нет партий. Запишите первую!')).toBeInTheDocument();

  // 2. Оставляем название пустым (автогенерация), заполняем время, ошибки, доску и заметку
  await user.type(screen.getByLabelText(/Время/), '08:24');
  const mistakesInput = screen.getByLabelText(/Ошибки/);
  await user.clear(mistakesInput);
  await user.type(mistakesInput, '0');

  const firstCell = screen.getByLabelText('Строка 1, столбец 1');
  await user.click(firstCell);
  await user.paste(VALID_BOARD);
  expect(screen.getByText('30 / 81')).toBeInTheDocument();

  await user.type(screen.getByLabelText(/Заметка/), 'Чистое решение');

  // 3. Отправляем форму
  await user.click(screen.getByRole('button', { name: 'Записать партию' }));

  // 4. Видимый результат: статус, карточка с автоназванием «Партия №1», обновлённая сводка и очищенная форма
  const statuses = await screen.findAllByText('Партия добавлена в журнал.');
  expect(statuses.length).toBeGreaterThanOrEqual(1);
  expect(await screen.findByText('Партия №1')).toBeInTheDocument();
  expect(screen.getByLabelText('Показано записей: 1')).toBeInTheDocument();
  expect(screen.getByLabelText(/Время/)).toHaveValue('');
  expect(screen.getByText('0 / 81')).toBeInTheDocument();

  // 5. Открываем диалог партии, переключаемся на вкладку «Доска» и проверяем сетку 9x9
  await user.click(screen.getByRole('button', { name: /Партия №1/ }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Чистое решение')).toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Доска' }));
  expect(
    within(dialog).getByRole('region', { name: 'Начальная доска судоку 9 на 9' })
  ).toBeInTheDocument();

  // 6. Удаляем партию через подтверждение в диалоге и возвращаемся к пустому состоянию
  await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));
  expect(
    within(dialog).getByText('Удалить эту партию? Результат исчезнет из журнала и сводки.')
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Удалить партию' }));

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  expect(await screen.findByText('Пока нет партий. Запишите первую!')).toBeInTheDocument();
});
