// Pure selectors for the yes-no-abstain method and for the threshold verdict
// the backend attaches to results. The verdict itself (`thresholdReached`) is
// computed by the backend; nothing here re-decides it, this module only reads
// it and derives shares and wording for display.

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** @typedef {'count' | 'votingPower'} Dimension */
/** @typedef {{ numerator: number, denominator: number }} Threshold */

/**
 * Readout for one option from its Yes, No and Abstain amounts (headcount or
 * voting power). Yes and No are shares of Yes + No and Abstain is excluded
 * from that ratio. Shares are null when Yes + No is zero.
 * @param {{ yes?: number, no?: number, abstain?: number }} amounts
 */
export function yesNoAbstainReadout(amounts) {
  const yes = num(amounts?.yes);
  const no = num(amounts?.no);
  const abstain = num(amounts?.abstain);
  const decided = yes + no;
  return {
    yes,
    no,
    abstain,
    sideTaken: decided > 0,
    yesShare: decided > 0 ? yes / decided : null,
    noShare: decided > 0 ? no / decided : null,
  };
}

/**
 * Amounts of one backend option row on the chosen dimension.
 * @param {object} option an entry of `yesNoAbstain.options`
 * @param {Dimension} dimension
 */
export function amountsFor(option, dimension) {
  return {
    yes: option?.yes?.[dimension],
    no: option?.no?.[dimension],
    abstain: option?.abstain?.[dimension],
  };
}

/**
 * Display state of a threshold verdict: 'reached', 'not-reached' or null when
 * the question carries no threshold (the backend sends null) or the field is
 * absent.
 * @param {boolean | null | undefined} thresholdReached
 * @returns {'reached' | 'not-reached' | null}
 */
export function verdictState(thresholdReached) {
  if (thresholdReached === true) return 'reached';
  if (thresholdReached === false) return 'not-reached';
  return null;
}

/** @param {'reached' | 'not-reached' | null} state */
export function verdictLabel(state) {
  if (state === 'reached') return 'Threshold reached';
  if (state === 'not-reached') return 'Threshold not reached';
  return null;
}

/**
 * The threshold as a percentage (0 to 100), or null when it is missing or
 * malformed.
 * @param {Threshold | null | undefined} threshold
 * @returns {number | null}
 */
function thresholdPercent(threshold) {
  const n = Number(threshold?.numerator);
  const d = Number(threshold?.denominator);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0 || n < 0) return null;
  return (n / d) * 100;
}

function percentText(p, decimals = 2) {
  return `${Number(p.toFixed(decimals))}%`;
}

/**
 * A share (fraction, 0 to 1) as percentage text at the precision of the
 * threshold it sits beside (up to two decimals). A share that is not equal to
 * the threshold never prints the same as it: it gets more decimals, up to
 * eight, until the texts differ.
 * @param {number} share
 * @param {Threshold | null | undefined} [threshold]
 */
export function shareText(share, threshold) {
  const pct = Number(share) * 100;
  let text = percentText(pct);
  const p = thresholdPercent(threshold);
  if (p === null) return text;
  const same = (a, b) => Math.abs(a - b) < 1e-9;
  if (same(pct, p)) return text;
  for (let d = 3; d <= 8 && text === percentText(p); d++) text = percentText(pct, d);
  return text;
}

/**
 * One-line statement of the share the verdict was decided on and the rule it
 * was held to, or null without a valid threshold. `share` is the backend's
 * share on its basis, as a fraction (0 to 1), or null when nobody took a
 * side. `subject` is the thing measured: 'Yes' for the yes-no-abstain method,
 * an option label for a choice question.
 * @param {Threshold | null | undefined} threshold
 * @param {'votingPower' | 'count'} basis
 * @param {{ kind: 'yes-no-abstain' } | { kind: 'choice', label: string }} subject
 * @param {number | null | undefined} share
 */
export function thresholdRule(threshold, basis, subject, share) {
  const p = thresholdPercent(threshold);
  if (p === null) return null;
  const unit = basis === 'votingPower' ? 'voting power' : 'votes';
  const name = subject.kind === 'choice' ? subject.label : 'Yes';
  const of = subject.kind === 'choice' ? `${unit} cast for an option` : `Yes and No ${unit}`;
  const rule = `threshold: above ${percentText(p)}, Abstain not counted`;
  if (share === null || share === undefined || !Number.isFinite(Number(share))) {
    return `${name}: no one took a side (${rule}).`;
  }
  return `${name}: ${shareText(share, threshold)} of ${of} (${rule}).`;
}

/**
 * Whether the threshold marker may be drawn for the dimension being shown.
 * The verdict is evaluated on the backend's basis only, so a marker on the
 * other dimension's bar would suggest a test that was not applied.
 * @param {Threshold | null | undefined} threshold
 * @param {'votingPower' | 'count'} basis
 * @param {Dimension} dimension
 */
export function markerPercent(threshold, basis, dimension) {
  return basis === dimension ? thresholdPercent(threshold) : null;
}

/**
 * Options in display order. 'option' keeps the backend (declaration) order;
 * 'yes' sorts by Yes share on the dimension, highest first, options with no
 * side taken last, ties in declaration order.
 * @param {object[]} options entries of `yesNoAbstain.options`
 * @param {'option' | 'yes'} mode
 * @param {Dimension} dimension
 */
export function sortedOptions(options, mode, dimension) {
  const list = Array.isArray(options) ? [...options] : [];
  if (mode !== 'yes') return list;
  const share = (o) => yesNoAbstainReadout(amountsFor(o, dimension)).yesShare;
  return list
    .map((o, i) => ({ o, i, s: share(o) }))
    .sort((a, b) => {
      if (a.s === null && b.s === null) return a.i - b.i;
      if (a.s === null) return 1;
      if (b.s === null) return -1;
      return b.s - a.s || a.i - b.i;
    })
    .map((x) => x.o);
}

/**
 * The verdict entry for a choice result row, matched by option id, or null.
 * @param {{ options?: Array<{ id: unknown }> } | null | undefined} thresholdResult
 * @param {unknown} rowId
 */
export function thresholdOptionFor(thresholdResult, rowId) {
  const options = thresholdResult?.options;
  if (!Array.isArray(options)) return null;
  return options.find((o) => String(o?.id) === String(rowId)) ?? null;
}

/**
 * Totals a group card shows as active voters and voting power for a
 * yes-no-abstain group.
 * @param {{ answered?: { count?: number, votingPower?: number } } | null | undefined} yesNoAbstain
 */
export function answeredTotals(yesNoAbstain) {
  return {
    voters: num(yesNoAbstain?.answered?.count),
    power: num(yesNoAbstain?.answered?.votingPower),
  };
}

/**
 * Voters (and their voting power) who answered at least one option. The
 * backend's `answered` also includes whole-question abstainers, so those are
 * taken out; `declined` is the whole-question abstainers.
 * @param {{ answered?: object, questionAbstain?: object } | null | undefined} yesNoAbstain
 */
export function answeredBreakdown(yesNoAbstain) {
  const part = (key) => {
    const total = num(yesNoAbstain?.answered?.[key]);
    const declined = num(yesNoAbstain?.questionAbstain?.[key]);
    return { answeredOptions: Math.max(0, total - declined), declined };
  };
  const c = part('count');
  const v = part('votingPower');
  return {
    answeredOptions: { count: c.answeredOptions, votingPower: v.answeredOptions },
    declined: { count: c.declined, votingPower: v.declined },
  };
}
