import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { EMPTY_STATS, SAMPLE_RUN, SINGLE_RUN_STATS } from './fixtures';

let lastDifficulty = '';

const server = setupServer(
  http.get('/api/runs', ({ request }) => {
    const url = new URL(request.url);
    lastDifficulty = url.searchParams.get('difficulty') ?? '';
    const matched = lastDifficulty === 'hard';
    return HttpResponse.json({
      runs: matched ? [SAMPLE_RUN] : [],
      total: matched ? 1 : 0,
      stats: matched ? SINGLE_RUN_STATS : EMPTY_STATS,
    });
  })
);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  lastDifficulty = '';
});
afterAll(() => server.close());

it('отправляет выбранный фильтр сложности на сервер и обновляет журнал', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText('Пока нет партий. Запишите первую!');

  await user.click(screen.getByLabelText('Фильтр по сложности'));
  await user.click(screen.getByRole('option', { name: 'Сложная' }));

  await waitFor(() => {
    expect(lastDifficulty).toBe('hard');
  });
  expect(await screen.findByText('NYT Hard #412')).toBeInTheDocument();
});
