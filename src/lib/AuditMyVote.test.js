import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { user } from '$stores/sessionManager.js';
import { listPackages } from '$lib/broker.js';
import { dismissVoteReceipt, showVoteReceipt } from '$lib/voteReceipt.js';
import AuditMyVote from './AuditMyVote.svelte';

vi.mock('$stores/sessionManager.js', async () => {
  const { writable } = await import('svelte/store');
  return { loggedIn: writable(true), user: writable(null), config: writable({}) };
});
vi.mock('$lib/broker.js', () => ({ listPackages: vi.fn() }));

const ballot = { _id: 'b', source: 'hydra' };
const confirmed = (hydraTxId) => ({ status: 'hydra-confirmed', hydraTxId });

beforeEach(() => {
  vi.mocked(listPackages).mockReset();
  user.set({ userId: 'voter-1' });
});

describe('AuditMyVote', () => {
  it('shows a first vote once it is confirmed, without other lookups', async () => {
    vi.mocked(listPackages)
      .mockResolvedValueOnce([])
      .mockResolvedValue([confirmed('tx-1')]);
    render(AuditMyVote, { ballot });
    await tick();
    expect(listPackages).toHaveBeenCalledOnce();
    expect(screen.queryByText('Audit my vote')).toBeNull();

    showVoteReceipt('b', { hydraTxId: 'tx-1' });
    expect(await screen.findByText('tx-1')).toBeTruthy();

    dismissVoteReceipt();
    showVoteReceipt('other-ballot', { hydraTxId: 'tx-9' });
    await tick();
    expect(listPackages).toHaveBeenCalledTimes(2);
  });

  it('ignores an older lookup that answers last', async () => {
    let answerFirst;
    vi.mocked(listPackages)
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValue([confirmed('tx-new')]);
    render(AuditMyVote, { ballot });
    await tick();

    showVoteReceipt('b', { hydraTxId: 'tx-new' });
    expect(await screen.findByText('tx-new')).toBeTruthy();

    answerFirst([confirmed('tx-old')]);
    await new Promise((resolve) => setTimeout(resolve));
    expect(screen.queryByText('tx-old')).toBeNull();
    expect(screen.getByText('tx-new')).toBeTruthy();
  });

  it('does not show one voter the packages of another', async () => {
    vi.mocked(listPackages)
      .mockResolvedValueOnce([confirmed('tx-1')])
      .mockReturnValue(new Promise(() => {}));
    render(AuditMyVote, { ballot });
    expect(await screen.findByText('tx-1')).toBeTruthy();

    user.set({ userId: 'voter-2' });
    await tick();
    expect(screen.queryByText('tx-1')).toBeNull();
  });
});
