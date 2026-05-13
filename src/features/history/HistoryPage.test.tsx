import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HistoryPage } from './HistoryPage';
import { db } from '@/data/db';
import { dailyLogRepo } from '@/data/repositories/dailyLogRepo';
import { emptyLevers, emptyResponses } from '@/data/types';
import { todayKey } from '@/lib/date';

beforeEach(async () => {
  await db.dailyLogs.clear();
});

describe('HistoryPage', () => {
  it('renders a colored cell for a logged day', async () => {
    const today = todayKey();
    await dailyLogRepo.upsert(today, emptyLevers(), {
      ...emptyResponses(),
      energy: 10,
      mood: 5,
    });

    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      const btn = screen.getByLabelText(/, logged$/);
      expect(btn.className).toMatch(/majorelle-blue/);
    });
  });

  it('opens detail sheet when a logged day is tapped', async () => {
    const user = userEvent.setup();
    const today = todayKey();
    await dailyLogRepo.upsert(today, emptyLevers(), emptyResponses());

    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    );

    const todayBtn = await screen.findByLabelText(/, logged$/);
    await user.click(todayBtn);

    expect(await screen.findByText(/Edit this day/)).toBeInTheDocument();
  });
});
