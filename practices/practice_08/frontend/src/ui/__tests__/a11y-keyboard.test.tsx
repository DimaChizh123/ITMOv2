import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { SAMPLE_RUN, SINGLE_RUN_STATS } from './fixtures';

const server = setupServer(
  http.get('/api/runs', () =>
    HttpResponse.json({ runs: [SAMPLE_RUN], total: 1, stats: SINGLE_RUN_STATS })
  )
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('поля доступны по подписям, сетка 9×9 управляется стрелками, диалог открывается по Enter и закрывается по Escape', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText('NYT Hard #412');

  // Подписи полей формы
  expect(screen.getByLabelText(/Название/)).toBeInTheDocument();
  expect(screen.getByLabelText('Сложность')).toBeInTheDocument();
  expect(screen.getByLabelText(/Время/)).toBeInTheDocument();
  expect(screen.getByLabelText(/Ошибки/)).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Сетка судоку 9 на 9' })).toBeInTheDocument();
  expect(screen.getByLabelText(/Заметка/)).toBeInTheDocument();

  // Навигация стрелками внутри сетки судоку
  const firstCell = screen.getByLabelText('Строка 1, столбец 1');
  await user.click(firstCell);
  await user.keyboard('{ArrowRight}');
  expect(screen.getByLabelText('Строка 1, столбец 2')).toHaveFocus();

  // Открытие диалога клавишей Enter и закрытие по Escape
  const cardBtn = screen.getByRole('button', { name: /NYT Hard #412/ });
  act(() => {
    cardBtn.focus();
  });
  expect(cardBtn).toHaveFocus();
  await user.keyboard('{Enter}');

  expect(await screen.findByRole('dialog')).toBeInTheDocument();
  await user.keyboard('{Escape}');

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
