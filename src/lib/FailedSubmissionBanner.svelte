<script>
  import { TriangleAlert } from 'lucide-svelte';
  import { loggedIn } from '$stores/sessionManager.js';
  import {
    draftsTree,
    submittedTree,
    divergentBallotChangeCount,
    failedSubmission,
  } from '$lib/draftVotes.js';

  /**
   * Tells the voter their latest vote package failed. `mine` is the
   * `/v1/votes/:ballotId/mine` payload. `proposalsHref` is set on pages
   * without a Submit button.
   */
  let { ballot, mine, proposalsHref = null } = $props();

  const failed = $derived($loggedIn ? failedSubmission(mine) : null);
  const hasConfirmedVote = $derived(Object.keys(mine?.confirmed?.votes ?? {}).length > 0);
  const canResubmit = $derived.by(() => {
    void $draftsTree;
    void $submittedTree;
    return ballot.status === 'live' && divergentBallotChangeCount(ballot._id) > 0;
  });
</script>

{#if failed}
  <div
    class="mt-4 flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    role="status"
  >
    <TriangleAlert class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
    <div class="flex-1">
      <div class="font-semibold">Your last submission did not go through</div>
      <p class="mt-1">
        {hasConfirmedVote
          ? 'Your changes are not recorded yet. Your earlier confirmed vote still counts.'
          : 'Your vote is not recorded yet.'}
        {#if canResubmit}
          {#if proposalsHref}
            Submit again from the <a class="underline" href={proposalsHref}>proposal list</a>.
          {:else}
            Submit again to record your choices.
          {/if}
        {/if}
      </p>
    </div>
  </div>
{/if}
