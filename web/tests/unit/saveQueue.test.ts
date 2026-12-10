import { JournalError } from '../../src/domain/errors';
import { localPendingStore, SaveQueue, type PendingSave } from '../../src/data/saveQueue';

describe('save queue (FR-006)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('saves taps straight away and marks them saved', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const q = new SaveQueue(save);
    q.queue({ day: '2026-12-10', fieldId: 'a', value: true });
    expect(q.status('2026-12-10', 'a')).toBe('saving');
    await vi.runAllTimersAsync();
    expect(save).toHaveBeenCalledWith({ day: '2026-12-10', fieldId: 'a', value: true });
    expect(q.status('2026-12-10', 'a')).toBe('saved');
    expect(q.hasUnsaved()).toBe(false);
  });

  it('waits 500 ms after the last keystroke for free text', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const q = new SaveQueue(save);
    q.queue({ day: 'd', fieldId: 't', value: 'H' }, { debounce: true });
    await vi.advanceTimersByTimeAsync(300);
    q.queue({ day: 'd', fieldId: 't', value: 'Hi' }, { debounce: true });
    await vi.advanceTimersByTimeAsync(300);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ day: 'd', fieldId: 't', value: 'Hi' });
  });

  it('keeps answers marked "not saved yet" while offline and saves them when back', async () => {
    let online = false;
    const save = vi.fn(async () => {
      if (!online) throw new JournalError('NETWORK');
    });
    const q = new SaveQueue(save, { retryDelaysMs: [1000] });
    q.queue({ day: 'd', fieldId: 'a', value: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(q.status('d', 'a')).toBe('not_saved_yet');
    expect(q.pendingValue('d', 'a')).toEqual({ value: true });
    expect(q.hasUnsaved()).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(q.status('d', 'a')).toBe('not_saved_yet');
    online = true;
    q.online();
    await vi.advanceTimersByTimeAsync(0);
    expect(q.status('d', 'a')).toBe('saved');
  });

  it('pauses on an expired session and saves after signing in again', async () => {
    let expired = true;
    const onSessionExpired = vi.fn();
    const save = vi.fn(async () => {
      if (expired) throw new JournalError('SESSION_EXPIRED');
    });
    const q = new SaveQueue(save, { onSessionExpired });
    q.queue({ day: 'd', fieldId: 't', value: 'kept' });
    await vi.advanceTimersByTimeAsync(0);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(q.pendingValue('d', 't')).toEqual({ value: 'kept' });
    expired = false;
    q.resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(q.hasUnsaved()).toBe(false);
  });

  it('does not mark a newer value as saved when an older save finishes', async () => {
    let release: () => void = () => {};
    const saves: PendingSave[] = [];
    const save = vi.fn(
      (s: PendingSave) =>
        new Promise<void>((resolve) => {
          saves.push(s);
          release = resolve;
        }),
    );
    const q = new SaveQueue(save);
    q.queue({ day: 'd', fieldId: 'a', value: true });
    q.queue({ day: 'd', fieldId: 'a', value: false });
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(q.status('d', 'a')).toBe('saving');
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(saves.map((s) => s.value)).toEqual([true, false]);
    expect(q.hasUnsaved()).toBe(false);
  });

  it('restores unsaved answers after a reload for the same account only', async () => {
    const store = localPendingStore('user-1');
    const failing = new SaveQueue(
      async () => {
        throw new JournalError('NETWORK');
      },
      { persist: store },
    );
    failing.queue({ day: 'd', fieldId: 'a', value: 'draft' });
    await vi.advanceTimersByTimeAsync(0);
    failing.dispose();

    expect(localPendingStore('user-2').load()).toEqual([]);
    const save = vi.fn().mockResolvedValue(undefined);
    const restored = new SaveQueue(save, { persist: localPendingStore('user-1') });
    expect(restored.pendingValue('d', 'a')).toEqual({ value: 'draft' });
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledWith({ day: 'd', fieldId: 'a', value: 'draft' });
    expect(localPendingStore('user-1').load()).toEqual([]);
  });
});
