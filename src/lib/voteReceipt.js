import { writable } from 'svelte/store';
import { user } from '$stores/sessionManager.js';

/**
 * The receipt of the last vote confirmed in this tab. It lives outside the
 * component that submitted the vote, which can unmount as soon as it lands.
 */
export const voteReceipt = writable(null);

// `{ [ballotId]: n }`, rising with each confirmation on that ballot.
export const confirmationCounts = writable({});

let voterId = null;

export function showVoteReceipt(ballotId, { hydraTxId, ipfsCid, confirmedAt }) {
  voteReceipt.set({ open: true, hydraTxId, ipfsCid, confirmedAt });
  confirmationCounts.update((counts) => ({ ...counts, [ballotId]: (counts[ballotId] ?? 0) + 1 }));
}

export function dismissVoteReceipt() {
  voteReceipt.update((receipt) => receipt && { ...receipt, open: false });
}

// A receipt belongs to the voter who cast the vote.
user.subscribe((u) => {
  const id = u?.userId ?? null;
  if (id !== voterId) voteReceipt.set(null);
  voterId = id;
});
