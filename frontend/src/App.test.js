import { render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve([]),
    })
  );
});

test('renders app header', async () => {
  render(<App />);
  expect(screen.getByText(/Ticket Management/i)).toBeInTheDocument();
});
