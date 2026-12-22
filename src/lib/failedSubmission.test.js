import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';

vi.mock('$stores/sessionManager.js', async () => {
  const { writable } = await import('svelte/store');
  return { user: writable({ userId: 'voter-1' }), api: {} };
});

import {
  clearProposalDraft,
  divergentBallotChangeCount,
  draftsTree,
  getProposalBaseline,
  getProposalDraft,
  revertBallotDraftsToBaseline,
  saveProposalSelection,
  seedBallotFromMine,
} from './draftVotes.js';
import { mineToProposalAnnotations } from './broker.js';

const yes = { selection: [1] };
const no = { selection: [2] };
const draft = (v) => ({ kind: 'selection', ...v });
const pkg = (status, votes, extra = {}) => ({
  packageId: 'pkg-' + status,
  status,
  nonce: 1,
  createdAt: '2026-01-01T00:00:00Z',
  votes,
  ...extra,
});
const mine = (confirmed, ...inFlight) => ({
  confirmed: confirmed ? { nonce: 0, votes: confirmed } : null,
  inFlight,
});

beforeEach(() => {
  localStorage.clear();
  draftsTree.set({});
});

describe('a failed package', () => {
  it('becomes an unsubmitted draft with no baseline', () => {
    const payload = mine(null, pkg('failed', { p1: yes }));
    seedBallotFromMine('b', payload);

    expect(getProposalDraft('b', 'p1')).toEqual(draft(yes));
    expect(getProposalBaseline('b', 'p1')).toBeNull();
    expect(divergentBallotChangeCount('b')).toBe(1);
    expect(mineToProposalAnnotations(payload).p1).toEqual({ failedDraft: draft(yes) });
  });

  it('leaves the confirmed vote as the baseline', () => {
    seedBallotFromMine('b', mine({ p1: yes, p2: yes }));
    const payload = mine({ p1: yes, p2: yes }, pkg('failed', { p1: no, p2: yes }));
    seedBallotFromMine('b', payload);

    expect(getProposalDraft('b', 'p1')).toEqual(draft(no));
    expect(getProposalBaseline('b', 'p1')).toEqual(draft(yes));
    expect(divergentBallotChangeCount('b')).toBe(1);
    const annotations = mineToProposalAnnotations(payload);
    expect(annotations.p1).toEqual({
      voterVote: yes,
      voterVoteStatus: 'confirmed',
      failedDraft: draft(no),
    });
    expect(annotations.p2).toEqual({ voterVote: yes, voterVoteStatus: 'confirmed' });
  });

  it('keeps a removed vote removed', () => {
    seedBallotFromMine('b', mine({ p1: yes, p2: yes }, pkg('failed', { p2: yes })));

    expect(getProposalDraft('b', 'p1')).toEqual({ kind: 'cleared' });
    expect(getProposalDraft('b', 'p2')).toEqual(draft(yes));
  });

  it('does not overwrite a newer local draft', () => {
    saveProposalSelection('b', 'p1', [3]);
    seedBallotFromMine('b', mine({ p1: yes }, pkg('failed', { p1: no })));

    expect(getProposalDraft('b', 'p1')).toEqual(draft({ selection: [3] }));
  });

  it('does not undo a Clear of the failed draft', () => {
    const payload = mine(null, pkg('failed', { p1: yes }));
    seedBallotFromMine('b', payload);
    clearProposalDraft('b', 'p1');
    seedBallotFromMine('b', payload);

    expect(getProposalDraft('b', 'p1')).toBeNull();
    expect(get(draftsTree).b).toBeUndefined();
  });

  it('does not undo a Clear of a confirmed vote', () => {
    seedBallotFromMine('b', mine({ p1: yes }));
    clearProposalDraft('b', 'p1');
    seedBallotFromMine('b', mine({ p1: yes }, pkg('failed', { p1: no })));

    expect(getProposalDraft('b', 'p1')).toEqual({ kind: 'cleared' });
  });

  it('does not return after the voter discards it', () => {
    const payload = mine({ p1: yes }, pkg('failed', { p1: no }));
    seedBallotFromMine('b', payload);
    revertBallotDraftsToBaseline('b');
    seedBallotFromMine('b', payload);

    expect(getProposalDraft('b', 'p1')).toEqual(draft(yes));
  });

  it('is ignored when a newer package reuses its nonce', () => {
    const payload = mine(
      null,
      pkg('failed', { p1: yes }),
      pkg('awaiting-signatures', { p1: no }, { createdAt: '2026-01-02T00:00:00Z' }),
    );
    seedBallotFromMine('b', payload);

    expect(getProposalDraft('b', 'p1')).toEqual(draft(no));
    expect(getProposalBaseline('b', 'p1')).toEqual(draft(no));
    expect(mineToProposalAnnotations(payload).p1).toEqual({
      voterVote: no,
      voterVoteStatus: 'in-flight',
    });
  });
});

describe('a package awaiting signatures', () => {
  it('stays in the baseline and in flight', () => {
    const payload = mine({ p1: yes }, pkg('awaiting-signatures', { p1: no }));
    seedBallotFromMine('b', payload);

    expect(getProposalDraft('b', 'p1')).toEqual(draft(no));
    expect(getProposalBaseline('b', 'p1')).toEqual(draft(no));
    expect(divergentBallotChangeCount('b')).toBe(0);
    expect(mineToProposalAnnotations(payload).p1).toEqual({
      voterVote: no,
      voterVoteStatus: 'in-flight',
    });
  });
});
