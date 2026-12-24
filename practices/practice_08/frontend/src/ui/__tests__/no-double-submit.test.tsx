import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { EMPTY_STATS, SAMPLE_RUN, SINGLE_RUN_STATS } from './fixtures';

let postCount = 0;
let resolvePost: (() => void) | null = null;

const server = setupServer(
  http.get('/api/runs', () =>
    HttpResponse.json({
      runs: postCount > 0 ? [SAMPLE_RUN] : [],
      total: postCount > 0 ? 1 : 0,
      stats: postCount > 0 ? SINGLE_RUN_STATS : EMPTY_STATS,
    })
  ),
  http.post('/api/runs', async () => {
    postCount += 1;
    await new Promise<void>((resolve) => {
      resolvePost = resolve;
    });
    return HttpResponse.json({ run: SAMPLE_RUN, stats: SINGLE_RUN_STATS }, { status: 201 });
  })
);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  postCount = 0;
  resolvePost = null;
});
afterAll(() => server.close());

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText('Пока нет партий. Запишите первую!');
  await user.type(screen.getByLabelText(/Название/), 'NYT Hard #412');
  await user.type(screen.getByLabelText(/Время/), '12:30');
  await user.type(screen.getByLabelText('Строка 1, столбец 1'), '5');
}

it('исключает повторный запрос при двойном клике во время отправки формы', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillValidForm(user);

  const submitBtn = screen.getByRole('button', { name: 'Записать партию' });
  await user.dblClick(submitBtn);

  await waitFor(() => {
    expect(screen.getByRole('button', { name: /Сохранение/ })).toBeDisabled();
  });
  expect(postCount).toBe(1);

  resolvePost?.();
  const statuses = await screen.findAllByText('Партия добавлена в журнал.');
  expect(statuses.length).toBeGreaterThanOrEqual(1);
  expect(postCount).toBe(1);
});

it('исключает повторный запрос при повторном нажатии Enter во время отправки', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillValidForm(user);

  const durationInput = screen.getByLabelText(/Время/);
  await user.click(durationInput);
  await user.keyboard('{Enter}{Enter}');

  await waitFor(() => {
    expect(screen.getByRole('button', { name: /Сохранение/ })).toBeDisabled();
  });
  expect(postCount).toBe(1);

  resolvePost?.();
  const statuses = await screen.findAllByText('Партия добавлена в журнал.');
  expect(statuses.length).toBeGreaterThanOrEqual(1);
  expect(postCount).toBe(1);
});
