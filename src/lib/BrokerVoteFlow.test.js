import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { listPackages, getPackage } from '$lib/broker.js';
import { voteReceipt } from '$lib/voteReceipt.js';
import BrokerVoteFlow from './BrokerVoteFlow.svelte';

vi.mock('$stores/sessionManager.js', async () => {
  const { writable } = await import('svelte/store');
  return { user: writable({ userId: 'voter-1' }), config: writable({}), api: {} };
});
vi.mock('$lib/broker.js', () => ({ listPackages: vi.fn(), getPackage: vi.fn() }));

describe('BrokerVoteFlow', () => {
  it('keeps the receipt of a landed vote after it unmounts', async () => {
    const stalled = { id: 'p', status: 'awaiting-submission', merkleRoot: 'ab' };
    vi.mocked(listPackages).mockResolvedValue([stalled]);
    vi.mocked(getPackage).mockResolvedValue({
      package: { status: 'hydra-confirmed', hydraTxId: 'tx-1', ipfsCid: 'cid-1' },
    });
    const { unmount } = render(BrokerVoteFlow, { ballot: { _id: 'b', title: 'B' } });

    await fireEvent.click(screen.getByText('Submit Votes'));
    await fireEvent.click(await screen.findByText('Retry submission'));
    await vi.waitFor(() => expect(get(voteReceipt)).not.toBeNull());
    unmount();

    expect(get(voteReceipt)).toMatchObject({ open: true, hydraTxId: 'tx-1', ipfsCid: 'cid-1' });
  });
});
