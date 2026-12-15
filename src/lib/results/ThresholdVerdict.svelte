<script>
  import { verdictState, verdictLabel, thresholdRule } from './yesNoAbstain.js';

  /**
   * Verdict chip and rule line for one option of a choice question.
   * `thresholdResult` is the backend's group-level object and `entry` is its
   * `options` entry for the option; the verdict and the share it was decided on are
   * the backend's and are not recomputed here.
   */
  let { entry, thresholdResult, label } = $props();

  const state = $derived(entry ? verdictState(entry.thresholdReached) : null);
  const rule = $derived(
    thresholdRule(
      thresholdResult?.threshold,
      thresholdResult?.basis,
      { kind: 'choice', label },
      entry?.share?.[thresholdResult?.basis],
      entry?.thresholdReached,
    ),
  );
</script>

{#if state}
  <div class="mt-1 pl-[1.125rem]">
    <span
      class="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider {state ===
      'reached'
        ? 'bg-emerald-100 text-emerald-800'
        : 'bg-slate-100 text-slate-700'}"
    >
      {verdictLabel(state)}
    </span>
    {#if rule}
      <div class="mt-0.5 text-[10px] text-muted-foreground">{rule}</div>
    {/if}
  </div>
{/if}
