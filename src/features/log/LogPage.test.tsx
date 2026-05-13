import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { LogPage } from './LogPage';
import { db } from '@/data/db';
import { todayKey } from '@/lib/date';

beforeEach(async () => {
  await db.dailyLogs.clear();
});

describe('LogPage', () => {
  it('disables save until form is dirty', () => {
    render(
      <MemoryRouter>
        <LogPage />
        <Toaster />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: /save today/i })).toBeDisabled();
  });

  it('saves a log and persists across remount', async () => {
    const { unmount } = render(
      <MemoryRouter>
        <LogPage />
        <Toaster />
      </MemoryRouter>,
    );

    // Make the form dirty by toggling sugar from 'none' → 'some'.
    fireEvent.click(screen.getByRole('radio', { name: 'Some' }));

    const save = screen.getByRole('button', { name: /save today/i });
    await waitFor(() => expect(save).not.toBeDisabled());
    fireEvent.click(save);

    await waitFor(async () => {
      expect(await db.dailyLogs.count()).toBe(1);
    });

    const [row] = await db.dailyLogs.toArray();
    expect(row.date).toBe(todayKey());
    expect(row.levers.sugar).toBe('some');
    expect(row.responses.energy).toBe(5);
    expect(row.createdAt).toBe(row.updatedAt);

    unmount();

    render(
      <MemoryRouter>
        <LogPage />
      </MemoryRouter>,
    );

    // Rehydration: pre-filled form is clean again.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /save today/i })).toBeDisabled(),
    );
  });

  it('upsert preserves createdAt and advances updatedAt', async () => {
    render(
      <MemoryRouter>
        <LogPage />
        <Toaster />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Some' }));
    fireEvent.click(screen.getByRole('button', { name: /save today/i }));
    await waitFor(async () => expect(await db.dailyLogs.count()).toBe(1));
    const [first] = await db.dailyLogs.toArray();

    await new Promise((r) => setTimeout(r, 5));

    fireEvent.click(screen.getByRole('radio', { name: 'A lot' }));
    const save = screen.getByRole('button', { name: /save today/i });
    await waitFor(() => expect(save).not.toBeDisabled());
    fireEvent.click(save);

    await waitFor(async () => {
      const [row] = await db.dailyLogs.toArray();
      expect(row.levers.sugar).toBe('a_lot');
      expect(row.createdAt).toBe(first.createdAt);
      expect(row.updatedAt).toBeGreaterThan(first.updatedAt);
    });
  });
});
