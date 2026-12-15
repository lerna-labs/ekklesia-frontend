<script>
  import { formatPercent, lovelaceToAdaCompact } from '$lib/utils.js';
  import {
    yesNoAbstainReadout,
    amountsFor,
    verdictState,
    verdictLabel,
    markerPercent,
    thresholdRule,
  } from './yesNoAbstain.js';

  /**
   * Yes / No / Abstain readout for one option. `option` is an entry of the
   * backend's `yesNoAbstain.options`; `dimension` picks headcount or voting
   * power for the amounts and the bar. The verdict is the backend's and
   * applies to `basis`; the marker is drawn only on that basis.
   */
  let { option, threshold = null, basis = 'count', dimension = 'count' } = $props();

  const power = $derived(dimension === 'votingPower');
  const readout = $derived(yesNoAbstainReadout(amountsFor(option, dimension)));
  const state = $derived(threshold ? verdictState(option?.thresholdReached) : null);
  const label = $derived(verdictLabel(state));
  const marker = $derived(markerPercent(threshold, basis, dimension));
  const rule = $derived(
    thresholdRule(threshold, basis, { kind: 'yes-no-abstain' }, option?.yesShare?.[basis]),
  );

  const amount = (v) => (power ? lovelaceToAdaCompact(v) : String(v));
  const pct = (share) => formatPercent(share * 100, 0);
</script>

<div>
  <div class="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
    <span class="truncate text-sm font-medium">{option.label}</span>
    {#if label}
      <span
        class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider {state ===
        'reached'
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-slate-100 text-slate-700'}"
      >
        {label}
      </span>
    {/if}
  </div>
  {#if readout.sideTaken}
    <div
      class="relative flex h-2.5 w-full overflow-hidden rounded bg-slate-100"
      role="img"
      aria-label="{option.label}: Yes {pct(readout.yesShare)}, No {pct(readout.noShare)}{marker !==
      null
        ? `, threshold ${Number(marker.toFixed(2))}%`
        : ''}"
    >
      <div class="h-full bg-emerald-500" style="width: {readout.yesShare * 100}%;"></div>
      <div class="h-full bg-rose-500" style="width: {readout.noShare * 100}%;"></div>
      {#if marker !== null}
        <div
          class="absolute inset-y-0 w-0.5 bg-slate-900"
          style="left: {marker}%;"
          aria-hidden="true"
        ></div>
      {/if}
    </div>
    <div class="mt-1 text-xs">
      <span class="font-semibold">Yes {pct(readout.yesShare)}</span>
      <span aria-hidden="true">·</span>
      <span class="font-semibold">No {pct(readout.noShare)}</span>
      <span class="text-muted-foreground">of those who took a side</span>
    </div>
  {:else}
    <div class="text-xs text-muted-foreground">No one has taken a side (Yes or No) yet.</div>
  {/if}
  <div class="font-mono text-[10px] tabular-nums text-muted-foreground">
    Yes {amount(readout.yes)} · No {amount(readout.no)} · Abstain {amount(readout.abstain)}
  </div>
  {#if rule}
    <div class="mt-0.5 text-[10px] text-muted-foreground">{rule}</div>
  {/if}
</div>
