import { describe, it, expect } from 'vitest';
import {
  VOTE_METHODS,
  YES_NO_ABSTAIN_CODES,
  yesNoAbstainWord,
  methodForProposal,
  draftIsComplete,
  incompleteDraftReason,
} from './voteSchema.js';

const proposal = (extra = {}) => ({
  voteType: 'yes-no-abstain',
  voteOptions: [{ id: 0 }, { id: 1 }, { id: 2 }],
  ...extra,
});
const sel = (...entries) => ({ kind: 'selection', selection: entries });
const e = (option, value) => ({ option, value });

describe('yes-no-abstain method', () => {
  it('resolves from voteType and exposes the codes', () => {
    expect(VOTE_METHODS.YES_NO_ABSTAIN).toBe('yes-no-abstain');
    expect(methodForProposal(proposal())).toBe('yes-no-abstain');
    expect(methodForProposal({ voteType: 'Yes-No-Abstain' })).toBe('yes-no-abstain');
    expect(YES_NO_ABSTAIN_CODES).toEqual({ NO: 0, YES: 1, ABSTAIN: 2 });
  });

  it('names the codes', () => {
    expect(yesNoAbstainWord(0)).toBe('No');
    expect(yesNoAbstainWord(1)).toBe('Yes');
    expect(yesNoAbstainWord(2)).toBe('Abstain');
    expect(yesNoAbstainWord(3)).toBeNull();
  });
});

describe('draftIsComplete for yes-no-abstain', () => {
  it('accepts any non-empty subset of valid answers', () => {
    expect(draftIsComplete(proposal(), sel(e(1, 1)))).toBe(true);
    expect(draftIsComplete(proposal(), sel(e(0, 0), e(2, 2)))).toBe(true);
    expect(draftIsComplete(proposal(), sel(e(0, 1), e(1, 0), e(2, 2)))).toBe(true);
  });

  it('rejects an empty selection', () => {
    expect(draftIsComplete(proposal(), sel())).toBe(false);
  });

  it('rejects an unknown code', () => {
    expect(draftIsComplete(proposal(), sel(e(0, 3)))).toBe(false);
    expect(draftIsComplete(proposal(), sel(e(0, -1)))).toBe(false);
    expect(draftIsComplete(proposal(), sel(e(0, '1')))).toBe(false);
  });

  it('rejects Abstain when an answer is required, allows Yes and No', () => {
    const required = proposal({ requireAnswer: true });
    expect(draftIsComplete(required, sel(e(0, 2)))).toBe(false);
    expect(draftIsComplete(required, sel(e(0, 1), e(1, 2)))).toBe(false);
    expect(draftIsComplete(required, sel(e(0, 1), e(1, 0)))).toBe(true);
  });

  it('keeps whole-question abstain and absent drafts complete', () => {
    expect(draftIsComplete(proposal(), { kind: 'abstain' })).toBe(true);
    expect(draftIsComplete(proposal(), null)).toBe(true);
  });
});

describe('incompleteDraftReason for yes-no-abstain', () => {
  it('is null for a complete draft', () => {
    expect(incompleteDraftReason(proposal(), sel(e(0, 1)))).toBeNull();
  });

  it('asks for at least one answer', () => {
    expect(incompleteDraftReason(proposal(), sel())).toBe('Answer at least one option');
  });

  it('explains Abstain under requireAnswer', () => {
    expect(incompleteDraftReason(proposal({ requireAnswer: true }), sel(e(0, 2)))).toMatch(
      /Abstain is not allowed/,
    );
  });

  it('explains an invalid code', () => {
    expect(incompleteDraftReason(proposal(), sel(e(0, 7)))).toBe(
      'Each answer must be Yes, No or Abstain',
    );
  });
});

describe('other methods are unchanged', () => {
  it('still requires one pick for single-choice and every option for likert', () => {
    const sc = { voteType: 'single-choice', voteOptions: [{ id: 1 }, { id: 2 }, { id: 3 }] };
    expect(draftIsComplete(sc, { kind: 'selection', selection: [1] })).toBe(true);
    expect(draftIsComplete(sc, { kind: 'selection', selection: [1, 2] })).toBe(false);
    const lk = { voteType: 'likert', voteOptions: [{ id: 1 }, { id: 2 }] };
    expect(incompleteDraftReason(lk, sel(e(1, 3)))).toBe('Rated 1 of 2 options');
  });
});
