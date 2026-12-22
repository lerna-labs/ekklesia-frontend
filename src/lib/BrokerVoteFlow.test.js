import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { user } from '$stores/sessionManager.js';
import { listPackages, getPackage, postSignature, postSubmit } from '$lib/broker.js';
import { getBallotDrafts, hydrateDrafts, saveProposalSelection } from '$lib/draftVotes.js';
import { saveSignerPreference } from '$lib/signerPreferences.js';
import { confirmationCounts, voteReceipt } from '$lib/voteReceipt.js';
import BrokerVoteFlow from './BrokerVoteFlow.svelte';

vi.mock('$stores/sessionManager.js', async () => {
  const { writable } = await import('svelte/store');
  return { user: writable(null), config: writable({}), api: {} };
});
vi.mock('$lib/broker.js', () => ({
  listPackages: vi.fn(),
  getPackage: vi.fn(),
  postSignature: vi.fn(),
  postSubmit: vi.fn(),
  toWitness: vi.fn(),
  merkleRootPayloadHex: (root) => root,
}));

const confirmed = { status: 'hydra-confirmed', hydraTxId: 'tx-1', ipfsCid: 'cid-1' };

// Opens the dialog on a package in `status`.
async function open(status) {
  vi.mocked(listPackages).mockResolvedValue([{ id: 'p', status, merkleRoot: 'ab' }]);
  const view = render(BrokerVoteFlow, { ballot: { _id: 'b', title: 'B' } });
  await fireEvent.click(screen.getByText('Submit Votes'));
  return view;
}

async function submitSignature() {
  // The dialog opens on the voter's remembered signing tool.
  saveSignerPreference({ kind: 'signer' });
  await open('awaiting-signatures');
  await fireEvent.input(await screen.findByPlaceholderText(/output from CardanoSigner/), {
    target: { value: '{"signature":"aa","key":"bb"}' },
  });
  await fireEvent.click(screen.getByText('Submit signature'));
}

async function retry() {
  vi.mocked(getPackage).mockResolvedValueOnce({ package: { status: 'awaiting-submission' } });
  await open('awaiting-submission');
  await fireEvent.click(await screen.findByText('Retry submission'));
}

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  voteReceipt.set(null);
  confirmationCounts.set({});
  user.set({ userId: 'voter-1' });
  hydrateDrafts();
});

describe('BrokerVoteFlow', () => {
  it('keeps the receipt of a landed vote after it unmounts', async () => {
    vi.mocked(getPackage).mockResolvedValue({ package: confirmed });
    const { unmount } = await open('awaiting-submission');

    await fireEvent.click(await screen.findByText('Retry submission'));
    await vi.waitFor(() => expect(get(voteReceipt)).not.toBeNull());
    unmount();

    expect(get(voteReceipt)).toMatchObject({ open: true, hydraTxId: 'tx-1', ipfsCid: 'cid-1' });
  });

  describe.each([
    ['a signature reply', postSignature, submitSignature, false],
    ['a lost signature reply', postSignature, submitSignature, true],
    ['a retry reply', postSubmit, retry, false],
    ['a lost retry reply', postSubmit, retry, true],
  ])('with %s still pending', (_name, request, submit, lost) => {
    async function reply(beforeReply) {
      let settle;
      vi.mocked(request).mockReturnValue(
        new Promise((resolve, reject) => {
          settle = () =>
            lost ? reject(new Error('offline')) : resolve({ submitted: true, package: confirmed });
        }),
      );
      await submit();
      await vi.waitFor(() => expect(request).toHaveBeenCalled());
      beforeReply();
      vi.mocked(getPackage).mockResolvedValue({ package: confirmed });
      settle();
      await new Promise((resolve) => setTimeout(resolve));
    }

    it('gives the same voter the receipt', async () => {
      saveProposalSelection('b', 'q', [1]);
      await reply(() => {});

      expect(get(voteReceipt)).toMatchObject({ open: true, hydraTxId: 'tx-1' });
      expect(get(confirmationCounts)).toEqual({ b: 1 });
      expect(getBallotDrafts('b')).toEqual({});
    });

    it.each([
      ['another voter', { userId: 'voter-2' }],
      ['nobody', null],
    ])('leaves %s alone', async (_who, next) => {
      await reply(() => {
        user.set(next);
        saveProposalSelection('b', 'q', [2]);
      });

      expect(get(voteReceipt)).toBeNull();
      expect(get(confirmationCounts)).toEqual({});
      if (next) expect(getBallotDrafts('b')).toHaveProperty('q');
      expect(screen.queryByText('Submitting to Hydra…')).toBeNull();
    });
  });
});
