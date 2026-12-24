import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { EMPTY_STATS } from './fixtures';

const server = setupServer(
  http.get('/api/runs', () => HttpResponse.json({ runs: [], total: 0, stats: EMPTY_STATS })),
  http.post('/api/runs', () =>
    HttpResponse.json(
      {
        error: 'Проверьте правильность заполнения формы',
        fieldErrors: {
          initialBoard: 'Конфликт на доске: цифра 5 повторяется в строке 1',
        },
      },
      { status: 400 }
    )
  )
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('проверяет обязательные поля: время, ошибки и непустую начальную доску', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText('Пока нет партий. Запишите первую!');

  const mistakesInput = screen.getByLabelText(/Ошибки/);
  await user.clear(mistakesInput);
  await user.click(screen.getByRole('button', { name: 'Записать партию' }));

  expect(
    await screen.findByText('Укажите время решения в формате ММ:СС (например, 08:24)')
  ).toBeInTheDocument();
  expect(
    screen.getByText('Укажите количество ошибок (0, если без ошибок)')
  ).toBeInTheDocument();
  expect(
    screen.getByText('Впишите хотя бы одну цифру в начальную доску')
  ).toBeInTheDocument();
});

it('проверяет некорректный формат времени и диапазон ошибок', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText('Пока нет партий. Запишите первую!');

  await user.type(screen.getByLabelText(/Время/), '08:99');
  const mistakesInput = screen.getByLabelText(/Ошибки/);
  await user.clear(mistakesInput);
  await user.type(mistakesInput, '150');
  await user.type(screen.getByLabelText('Строка 1, столбец 1'), '5');

  await user.click(screen.getByRole('button', { name: 'Записать партию' }));

  expect(
    await screen.findByText(/Неверный формат времени: используйте ММ:СС/)
  ).toBeInTheDocument();
  expect(
    screen.getByText('Количество ошибок должно быть целым числом от 0 до 99')
  ).toBeInTheDocument();
});

it('показывает серверную ошибку конфликта на доске и НЕ стирает введённые данные', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText('Пока нет партий. Запишите первую!');

  await user.type(screen.getByLabelText(/Название/), 'Конфликтная доска');
  await user.type(screen.getByLabelText(/Время/), '05:10');
  await user.type(screen.getByLabelText('Строка 1, столбец 1'), '5');
  await user.type(screen.getByLabelText('Строка 1, столбец 2'), '5');

  await user.click(screen.getByRole('button', { name: 'Записать партию' }));

  expect(
    await screen.findByText('Конфликт на доске: цифра 5 повторяется в строке 1')
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/Название/)).toHaveValue('Конфликтная доска');
  expect(screen.getByLabelText(/Время/)).toHaveValue('05:10');
  expect(screen.getByLabelText('Строка 1, столбец 1')).toHaveValue('5');
  expect(screen.getByLabelText('Строка 1, столбец 2')).toHaveValue('5');
});
