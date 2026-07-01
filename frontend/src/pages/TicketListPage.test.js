import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { api } from '../api/client';
import TicketListPage from './TicketListPage';

jest.mock('../api/client', () => ({
  api: {
    getTickets: jest.fn(),
  },
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <TicketListPage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  api.getTickets.mockResolvedValue([]);
});

afterEach(() => {
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
  jest.clearAllMocks();
});

test('loads tickets on mount', async () => {
  renderPage();

  await waitFor(() => {
    expect(api.getTickets).toHaveBeenCalledWith({
      q: undefined,
      status: undefined,
    });
  });
});

test('debounces search input before calling API', async () => {
  renderPage();

  await waitFor(() => expect(api.getTickets).toHaveBeenCalledTimes(1));

  const search = screen.getByPlaceholderText(/search title or description/i);
  fireEvent.change(search, { target: { value: 'login' } });

  expect(api.getTickets).toHaveBeenCalledTimes(1);

  act(() => {
    jest.advanceTimersByTime(300);
  });

  await waitFor(() => {
    expect(api.getTickets).toHaveBeenLastCalledWith({
      q: 'login',
      status: undefined,
    });
  });
});

test('refetches immediately when status filter changes', async () => {
  renderPage();

  await waitFor(() => expect(api.getTickets).toHaveBeenCalledTimes(1));

  fireEvent.change(screen.getByLabelText(/status/i), { target: { value: 'Open' } });

  await waitFor(() => {
    expect(api.getTickets).toHaveBeenLastCalledWith({
      q: undefined,
      status: 'Open',
    });
  });
});
