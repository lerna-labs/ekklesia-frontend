import { describe, it, expect } from 'vitest';
import {
  yesNoAbstainReadout,
  amountsFor,
  verdictState,
  verdictLabel,
  thresholdRule,
  shareVsThreshold,
  markerPercent,
  sortedOptions,
  thresholdOptionFor,
  answeredTotals,
  answeredBreakdown,
} from './yesNoAbstain.js';

const opt = (id, yes, no, abstain, extra = {}) => ({
  id,
  label: `Option ${id}`,
  yes: { count: yes, votingPower: yes * 1_000_000 },
  no: { count: no, votingPower: no * 1_000_000 },
  abstain: { count: abstain, votingPower: abstain * 1_000_000 },
  ...extra,
});

describe('yesNoAbstainReadout', () => {
  it('shares Yes and No of Yes + No', () => {
    const r = yesNoAbstainReadout({ yes: 30, no: 20, abstain: 50 });
    expect(r).toMatchObject({ yes: 30, no: 20, abstain: 50 });
    expect(r.yesShare).toBeCloseTo(0.6);
    expect(r.noShare).toBeCloseTo(0.4);
    expect(r.sideTaken).toBe(true);
  });

  it('keeps abstain out of the Yes/No ratio', () => {
    const a = yesNoAbstainReadout({ yes: 3, no: 1, abstain: 0 });
    const b = yesNoAbstainReadout({ yes: 3, no: 1, abstain: 1000 });
    expect(a.yesShare).toBe(b.yesShare);
    expect(a.yesShare).toBeCloseTo(0.75);
  });

  it('reports no side taken, not NaN, when Yes + No is zero', () => {
    const r = yesNoAbstainReadout({ yes: 0, no: 0, abstain: 7 });
    expect(r.sideTaken).toBe(false);
    expect(r.yesShare).toBeNull();
    expect(r.noShare).toBeNull();
  });

  it('has null shares when nobody answered', () => {
    const r = yesNoAbstainReadout({ yes: 0, no: 0, abstain: 0 });
    expect(r).toMatchObject({ yes: 0, no: 0, abstain: 0, sideTaken: false });
    expect(r.yesShare).toBeNull();
    expect(r.noShare).toBeNull();
  });

  it('tolerates missing input and non-numeric values', () => {
    expect(yesNoAbstainReadout(undefined)).toMatchObject({ yes: 0, no: 0, abstain: 0 });
    expect(yesNoAbstainReadout({ yes: 'x', no: 5 }).no).toBe(5);
  });
});

describe('amountsFor', () => {
  it('reads the chosen dimension', () => {
    const o = opt(1, 2, 1, 4);
    expect(amountsFor(o, 'count')).toEqual({ yes: 2, no: 1, abstain: 4 });
    expect(amountsFor(o, 'votingPower')).toEqual({
      yes: 2_000_000,
      no: 1_000_000,
      abstain: 4_000_000,
    });
  });

  it('yields zeros for a missing row', () => {
    expect(amountsFor(undefined, 'count')).toEqual({
      yes: undefined,
      no: undefined,
      abstain: undefined,
    });
    expect(yesNoAbstainReadout(amountsFor(undefined, 'count'))).toMatchObject({
      yes: 0,
      no: 0,
      abstain: 0,
    });
  });
});

describe('verdict', () => {
  it('maps the backend flag to a state and a label', () => {
    expect(verdictState(true)).toBe('reached');
    expect(verdictState(false)).toBe('not-reached');
    expect(verdictState(null)).toBeNull();
    expect(verdictState(undefined)).toBeNull();
    expect(verdictLabel('reached')).toBe('Threshold reached');
    expect(verdictLabel('not-reached')).toBe('Threshold not reached');
    expect(verdictLabel(null)).toBeNull();
  });
});

describe('threshold wording', () => {
  it('words the yes-no-abstain rule with the share and the basis', () => {
    const t = { numerator: 1, denominator: 2 };
    expect(thresholdRule(t, 'count', { kind: 'yes-no-abstain' }, 0.625)).toBe(
      'Yes: 62.5% of Yes and No votes (threshold: above 50%, Abstain not counted).',
    );
    expect(thresholdRule(t, 'votingPower', { kind: 'yes-no-abstain' }, 0.4)).toBe(
      'Yes: 40% of Yes and No voting power (threshold: above 50%, Abstain not counted).',
    );
  });

  it('words the choice rule with the option label and the share', () => {
    expect(
      thresholdRule(
        { numerator: 2, denominator: 3 },
        'votingPower',
        { kind: 'choice', label: 'Yes' },
        4 / 7,
      ),
    ).toBe(
      'Yes: 57.14% of voting power cast for an option (threshold: above 66.67%, Abstain not counted).',
    );
    expect(
      thresholdRule({ numerator: 1, denominator: 2 }, 'count', { kind: 'choice', label: 'B' }, 1),
    ).toBe('B: 100% of votes cast for an option (threshold: above 50%, Abstain not counted).');
  });

  it('prints a share equal to the threshold the same as it', () => {
    expect(
      thresholdRule({ numerator: 2, denominator: 3 }, 'count', { kind: 'yes-no-abstain' }, 2 / 3),
    ).toBe('Yes: 66.67% of Yes and No votes (threshold: above 66.67%, Abstain not counted).');
  });

  it('prints the share and threshold at one precision on both sides of 2/3 and 1/3', () => {
    expect(
      thresholdRule(
        { numerator: 2, denominator: 3 },
        'count',
        { kind: 'yes-no-abstain' },
        20001 / 30001,
      ),
    ).toBe('Yes: 66.668% of Yes and No votes (threshold: above 66.667%, Abstain not counted).');
    expect(
      thresholdRule(
        { numerator: 1, denominator: 3 },
        'count',
        { kind: 'yes-no-abstain' },
        10000 / 30001,
      ),
    ).toBe('Yes: 33.332% of Yes and No votes (threshold: above 33.333%, Abstain not counted).');
  });

  it('says no one took a side when the share is null or absent', () => {
    const t = { numerator: 1, denominator: 2 };
    const want = 'B: no one took a side (threshold: above 50%, Abstain not counted).';
    expect(thresholdRule(t, 'count', { kind: 'choice', label: 'B' }, null)).toBe(want);
    expect(thresholdRule(t, 'count', { kind: 'choice', label: 'B' })).toBe(want);
  });

  it('has no rule without a valid threshold', () => {
    expect(thresholdRule(null, 'count', { kind: 'yes-no-abstain' }, 0.5)).toBeNull();
  });

  it('draws the marker only on the basis dimension', () => {
    const t = { numerator: 1, denominator: 2 };
    expect(markerPercent(t, 'votingPower', 'votingPower')).toBe(50);
    expect(markerPercent(t, 'votingPower', 'count')).toBeNull();
    expect(markerPercent({ numerator: 2, denominator: 4 }, 'count', 'count')).toBe(50);
    expect(markerPercent({ numerator: 1, denominator: 0 }, 'count', 'count')).toBeNull();
    expect(markerPercent({ numerator: 0, denominator: 1 }, 'count', 'count')).toBe(0);
    expect(markerPercent(null, 'count', 'count')).toBeNull();
  });
});

describe('sortedOptions', () => {
  const options = [opt(1, 1, 3, 0), opt(2, 0, 0, 5), opt(3, 3, 1, 0), opt(4, 3, 1, 9)];

  it('keeps declaration order for option mode and does not mutate', () => {
    const copy = [...options];
    expect(sortedOptions(options, 'option', 'count').map((o) => o.id)).toEqual([1, 2, 3, 4]);
    expect(options).toEqual(copy);
  });

  it('sorts by Yes share, no-side options last, ties in declaration order', () => {
    expect(sortedOptions(options, 'yes', 'count').map((o) => o.id)).toEqual([3, 4, 1, 2]);
  });

  it('follows the dimension', () => {
    const a = {
      ...opt(1, 0, 0, 0),
      yes: { count: 9, votingPower: 1 },
      no: { count: 1, votingPower: 9 },
    };
    const b = {
      ...opt(2, 0, 0, 0),
      yes: { count: 1, votingPower: 9 },
      no: { count: 9, votingPower: 1 },
    };
    expect(sortedOptions([b, a], 'yes', 'count').map((o) => o.id)).toEqual([1, 2]);
    expect(sortedOptions([a, b], 'yes', 'votingPower').map((o) => o.id)).toEqual([2, 1]);
  });

  it('copes with a missing list', () => {
    expect(sortedOptions(undefined, 'yes', 'count')).toEqual([]);
  });
});

describe('thresholdOptionFor', () => {
  const tr = {
    options: [
      { id: 1, thresholdReached: true },
      { id: '2', thresholdReached: false },
    ],
  };

  it('matches by id across number and string', () => {
    expect(thresholdOptionFor(tr, '1').thresholdReached).toBe(true);
    expect(thresholdOptionFor(tr, 2).thresholdReached).toBe(false);
  });

  it('is null for the abstain row, an unknown id or an absent result', () => {
    expect(thresholdOptionFor(tr, 'abstain')).toBeNull();
    expect(thresholdOptionFor(tr, 9)).toBeNull();
    expect(thresholdOptionFor(null, 1)).toBeNull();
    expect(thresholdOptionFor({}, 1)).toBeNull();
  });
});

describe('answeredTotals', () => {
  it('reads the answered voters and power', () => {
    expect(answeredTotals({ answered: { count: 4, votingPower: 9_000_000 } })).toEqual({
      voters: 4,
      power: 9_000_000,
    });
    expect(answeredTotals(null)).toEqual({ voters: 0, power: 0 });
  });
});

describe('answeredBreakdown', () => {
  it('takes whole-question abstainers out of the answered total', () => {
    const data = {
      answered: { count: 5, votingPower: 9_000_000 },
      questionAbstain: { count: 2, votingPower: 4_000_000 },
    };
    expect(answeredBreakdown(data)).toEqual({
      answeredOptions: { count: 3, votingPower: 5_000_000 },
      declined: { count: 2, votingPower: 4_000_000 },
    });
  });

  it('is zero without data and never negative', () => {
    expect(answeredBreakdown(null).answeredOptions).toEqual({ count: 0, votingPower: 0 });
    expect(
      answeredBreakdown({ answered: { count: 1 }, questionAbstain: { count: 3 } }).answeredOptions
        .count,
    ).toBe(0);
  });
});

describe('shareVsThreshold', () => {
  const half = { numerator: 1, denominator: 2 };
  const text = (share, threshold, reached) => shareVsThreshold(share, threshold, reached);

  it('adds decimals until a share near the threshold reads differently', () => {
    expect(text(500001 / 1000000, half).share).toBe('50.0001%');
    expect(text(499999 / 1000000, half).share).toBe('49.9999%');
    expect(text(500001 / 1000000, half).threshold).toBe('50%');
    expect(text(1001 / 2000, half).share).toBe('50.05%');
    expect(text(999 / 2000, half).share).toBe('49.95%');
  });

  it('prints the threshold at the shared precision', () => {
    expect(text(20001 / 30001, { numerator: 2, denominator: 3 })).toEqual({
      share: '66.668%',
      threshold: '66.667%',
    });
    expect(text(10000 / 30001, { numerator: 1, denominator: 3 })).toEqual({
      share: '33.332%',
      threshold: '33.333%',
    });
  });

  it('prints a share equal to the threshold the same as it', () => {
    expect(text(2 / 3, { numerator: 2, denominator: 3 })).toEqual({
      share: '66.67%',
      threshold: '66.67%',
    });
    expect(text(0.5, half).share).toBe('50%');
  });

  it('keeps two decimals for an ordinary share or without a threshold', () => {
    expect(text(0.625, half).share).toBe('62.5%');
    expect(text(4 / 7, half).share).toBe('57.14%');
    expect(text(0.500001, null)).toEqual({ share: '50%', threshold: null });
  });

  it('takes its side from the verdict when the texts cannot be told apart', () => {
    const near = 0.5 + 1e-11;
    expect(text(near, half, true).share).toBe('just above 50%');
    expect(text(near, half, false).share).toBe('50%');
    expect(text(0.5, half, true).share).toBe('just above 50%');
    expect(text(0.5, half, false).share).toBe('50%');
  });
});
