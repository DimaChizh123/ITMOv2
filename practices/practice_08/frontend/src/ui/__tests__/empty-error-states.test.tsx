import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { EMPTY_STATS, SAMPLE_RUN, SINGLE_RUN_STATS } from './fixtures';

const server = setupServer(
  http.get('/api/runs', () => HttpResponse.json({ runs: [], total: 0, stats: EMPTY_STATS }))
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('показывает состояние загрузки, затем пустые данные', async () => {
  let resolveLoad: (() => void) | null = null;
  server.use(
    http.get('/api/runs', async () => {
      await new Promise<void>((resolve) => {
        resolveLoad = resolve;
      });
      return HttpResponse.json({ runs: [], total: 0, stats: EMPTY_STATS });
    })
  );

  render(<App />);
  expect(screen.getByText('Загрузка партий…')).toBeInTheDocument();

  await waitFor(() => {
    expect(resolveLoad).not.toBeNull();
  });
  resolveLoad!();

  expect(await screen.findByText('Пока нет партий. Запишите первую!')).toBeInTheDocument();
  expect(screen.getByLabelText('Показано записей: 0')).toBeInTheDocument();
});

it('отображает успешный список партий и карточки сводки', async () => {
  server.use(
    http.get('/api/runs', () =>
      HttpResponse.json({ runs: [SAMPLE_RUN], total: 1, stats: SINGLE_RUN_STATS })
    )
  );

  render(<App />);
  expect(await screen.findByText('NYT Hard #412')).toBeInTheDocument();

  const summary = screen.getByRole('region', { name: 'Сводка по партиям' });
  expect(within(summary).getByText('1')).toBeInTheDocument();
  expect(within(summary).getAllByText('12:30').length).toBe(2);
  expect(within(summary).getByText('0%')).toBeInTheDocument();
});

it('при ошибке сервера 500 при сохранении показывает сообщение и сохраняет ввод пользователя', async () => {
  const user = userEvent.setup();
  server.use(
    http.post('/api/runs', () =>
      HttpResponse.json({ error: 'Внутренняя ошибка сервера. Попробуйте позже.' }, { status: 500 })
    )
  );

  render(<App />);
  await screen.findByText('Пока нет партий. Запишите первую!');

  await user.type(screen.getByLabelText(/Название/), 'Важная партия');
  await user.type(screen.getByLabelText(/Время/), '07:15');
  await user.type(screen.getByLabelText('Строка 1, столбец 1'), '8');

  await user.click(screen.getByRole('button', { name: 'Записать партию' }));

  expect(
    await screen.findByText('Внутренняя ошибка сервера. Попробуйте позже.')
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
  expect(screen.getByLabelText(/Название/)).toHaveValue('Важная партия');
  expect(screen.getByLabelText(/Время/)).toHaveValue('07:15');
  expect(screen.getByLabelText('Строка 1, столбец 1')).toHaveValue('8');
});
