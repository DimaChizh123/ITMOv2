import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';
import { SAMPLE_RUN, SINGLE_RUN_STATS } from './fixtures';

let shouldFail = true;

const server = setupServer(
  http.get('/api/runs', () => {
    if (shouldFail) {
      return HttpResponse.json({ error: 'Сервер временно недоступен' }, { status: 500 });
    }
    return HttpResponse.json({ runs: [SAMPLE_RUN], total: 1, stats: SINGLE_RUN_STATS });
  })
);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  shouldFail = true;
});
afterAll(() => server.close());

it('показывает ошибку загрузки списка и позволяет повторить попытку', async () => {
  const user = userEvent.setup();
  render(<App />);

  expect(await screen.findByText('Сервер временно недоступен')).toBeInTheDocument();

  shouldFail = false;
  await user.click(screen.getByRole('button', { name: 'Повторить попытку' }));

  expect(await screen.findByText('NYT Hard #412')).toBeInTheDocument();
});
