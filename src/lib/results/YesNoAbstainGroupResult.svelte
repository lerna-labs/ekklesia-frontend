<script>
  import GroupCardShell from './GroupCardShell.svelte';
  import YesNoAbstainReadout from './YesNoAbstainReadout.svelte';
  import { sortedOptions, answeredBreakdown } from './yesNoAbstain.js';
  import { lovelaceToAda } from '$lib/utils.js';

  /**
   * Per-group results for the yes-no-abstain method, read from the backend's
   * `group.yesNoAbstain` for provisional, final and certified results alike.
   * Each option shows its Yes/No bar, the threshold verdict when the question
   * has a threshold, and Yes, No and Abstain amounts.
   */
  let { group, ballot } = $props();

  const data = $derived(group?.yesNoAbstain ?? null);
  const hasVotes = $derived(group.activeVoters > 0);
  const hasWeight = $derived(!!ballot?.voteWeighted);
  const basis = $derived(data?.basis === 'votingPower' ? 'votingPower' : 'count');
  const threshold = $derived(data?.threshold ?? null);
  const breakdown = $derived(answeredBreakdown(data));

  // The toggle starts on the basis the verdict is computed on.
  let chosenDimension = $state(null);
  const dimension = $derived(hasWeight ? (chosenDimension ?? basis) : 'count');
  let sortMode = $state('option');
  const options = $derived(sortedOptions(data?.options, sortMode, dimension));

  const toggleBase = 'rounded px-2 py-0.5 font-medium uppercase tracking-wider transition-colors';
  const toggleOn = 'bg-white text-slate-800 shadow-sm';
  const toggleOff = 'text-slate-500 hover:text-slate-700';
</script>

<GroupCardShell {group} {ballot}>
  {#snippet visualization()}
    {#if hasVotes}
      <div class="flex flex-col justify-center gap-1 text-xs text-muted-foreground md:h-full">
        <div>
          <span class="font-mono tabular-nums">{breakdown.answeredOptions.count}</span>
          voter{breakdown.answeredOptions.count === 1 ? '' : 's'} answered at least one option
        </div>
        {#if hasWeight}
          <div class="font-mono tabular-nums">
            {lovelaceToAda(breakdown.answeredOptions.votingPower)} voting power
          </div>
        {/if}
        {#if breakdown.declined.count > 0}
          <div>
            <span class="font-mono tabular-nums">{breakdown.declined.count}</span>
            declined the whole question
            {#if hasWeight}
              <span class="font-mono tabular-nums">
                ({lovelaceToAda(breakdown.declined.votingPower)} voting power)
              </span>
            {/if}
          </div>
        {/if}
      </div>
    {:else}
      <div
        class="flex items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center md:h-full"
      >
        <p class="text-xs text-muted-foreground">No votes cast yet in this group.</p>
      </div>
    {/if}
  {/snippet}

  {#snippet details()}
    {#if hasVotes && data}
      <div
        class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2 text-[11px]"
      >
        <div class="inline-flex items-center gap-2 text-[10px] text-muted-foreground">
          <span class="font-medium uppercase tracking-wider">Sort by</span>
          <div class="inline-flex rounded-md bg-slate-100 p-0.5">
            <button
              type="button"
              class="{toggleBase} {sortMode === 'option' ? toggleOn : toggleOff}"
              aria-pressed={sortMode === 'option'}
              onclick={() => (sortMode = 'option')}
            >
              Option order
            </button>
            <button
              type="button"
              class="{toggleBase} {sortMode === 'yes' ? toggleOn : toggleOff}"
              aria-pressed={sortMode === 'yes'}
              onclick={() => (sortMode = 'yes')}
            >
              Yes share
            </button>
          </div>
        </div>
        {#if hasWeight}
          <div class="inline-flex items-center gap-2 text-[10px] text-muted-foreground">
            <span class="font-medium uppercase tracking-wider">Show</span>
            <div class="inline-flex rounded-md bg-slate-100 p-0.5">
              <button
                type="button"
                class="{toggleBase} {dimension === 'count' ? toggleOn : toggleOff}"
                aria-pressed={dimension === 'count'}
                onclick={() => (chosenDimension = 'count')}
              >
                Voters
              </button>
              <button
                type="button"
                class="{toggleBase} {dimension === 'votingPower' ? toggleOn : toggleOff}"
                aria-pressed={dimension === 'votingPower'}
                onclick={() => (chosenDimension = 'votingPower')}
              >
                Voting power
              </button>
            </div>
          </div>
        {/if}
      </div>
      <ul class="space-y-4">
        {#each options as option (option.id)}
          <li class="border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
            <YesNoAbstainReadout {option} {threshold} {basis} {dimension} />
          </li>
        {/each}
      </ul>
      <p class="mt-3 text-[10px] italic text-muted-foreground">
        Voters who skipped an option count neither way on it. Abstain, including declining the whole
        question, is shown but is not part of the Yes and No shares.
      </p>
    {/if}
  {/snippet}
</GroupCardShell>
