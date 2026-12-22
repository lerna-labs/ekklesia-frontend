import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { user } from '$stores/sessionManager.js';
import { dismissVoteReceipt, showVoteReceipt, voteReceipt } from './voteReceipt.js';

vi.mock('$stores/sessionManager.js', async () => {
  const { writable } = await import('svelte/store');
  return { user: writable(null) };
});

beforeEach(() => user.set({ userId: 'voter-1' }));

describe('vote receipt', () => {
  it('holds only the values of the latest confirmation', () => {
    showVoteReceipt('b', { hydraTxId: 'tx-1', ipfsCid: 'cid-1', confirmedAt: 't1' });
    showVoteReceipt('b', { hydraTxId: 'tx-2' });

    expect(get(voteReceipt)).toMatchObject({ open: true, hydraTxId: 'tx-2' });
    expect(get(voteReceipt).ipfsCid).toBeUndefined();
    expect(get(voteReceipt).confirmedAt).toBeUndefined();
  });

  it('stays closed once dismissed, also when the session is refreshed', () => {
    showVoteReceipt('b', { hydraTxId: 'tx-1' });
    dismissVoteReceipt();
    user.set({ userId: 'voter-1' });

    expect(get(voteReceipt).open).toBe(false);
  });

  it('stays open when the session of the same voter is refreshed', () => {
    showVoteReceipt('b', { hydraTxId: 'tx-1' });
    user.set({ userId: 'voter-1' });

    expect(get(voteReceipt).open).toBe(true);
  });

  it.each([
    ['another voter signs in', { userId: 'voter-2' }],
    ['the voter is signed out', null],
  ])('is dropped when %s', (_name, next) => {
    showVoteReceipt('b', { hydraTxId: 'tx-1' });
    user.set(next);

    expect(get(voteReceipt)).toBeNull();
  });
});
