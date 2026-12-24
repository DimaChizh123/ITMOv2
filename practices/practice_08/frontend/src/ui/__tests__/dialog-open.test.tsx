import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { SAMPLE_RUN, SINGLE_RUN_STATS } from './fixtures';

const server = setupServer(
  http.get('/api/runs', () =>
    HttpResponse.json({ runs: [SAMPLE_RUN], total: 1, stats: SINGLE_RUN_STATS })
  ),
  http.put('/api/runs/:id', async ({ request }) => {
    const body = (await request.json()) as { title: string };
    return HttpResponse.json({
      run: { ...SAMPLE_RUN, title: body.title },
      stats: SINGLE_RUN_STATS,
    });
  })
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('открывает диалог партии, переключает Сводку/Доску и закрывает диалог', async () => {
  const user = userEvent.setup();
  render(<App />);

  const cardBtn = await screen.findByRole('button', { name: /NYT Hard #412/ });
  await user.click(cardBtn);

  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('NYT Hard #412')).toBeInTheDocument();
  expect(within(dialog).getByText('Решил без ошибок')).toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Доска' }));
  expect(
    within(dialog).getByRole('region', { name: 'Начальная доска судоку 9 на 9' })
  ).toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Закрыть' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

it('открывает подтверждение удаления и позволяет отменить, а также перейти в редактирование', async () => {
  const user = userEvent.setup();
  render(<App />);

  const cardBtn = await screen.findByRole('button', { name: /NYT Hard #412/ });
  await user.click(cardBtn);

  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));
  expect(
    within(dialog).getByText('Удалить эту партию? Результат исчезнет из журнала и сводки.')
  ).toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Отмена' }));
  expect(within(dialog).getByRole('button', { name: 'Редактировать' })).toBeInTheDocument();

  await user.click(within(dialog).getByRole('button', { name: 'Редактировать' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  expect(screen.getByText('Редактирование партии')).toBeInTheDocument();
  expect(screen.getByLabelText(/Название/)).toHaveValue('NYT Hard #412');
});
