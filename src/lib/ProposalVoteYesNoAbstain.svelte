<script>
  import { Label } from '$lib/components/ui/label/index.js';
  import { toast } from 'svelte-sonner';
  import { lovelaceToAda } from './utils';
  import {
    draftsTree,
    submittedTree,
    saveProposalSelection,
    saveProposalAbstain,
    clearProposalDraft,
    draftHasSelection,
    draftIsAbstaining,
    revertProposalDraftToBaseline,
    isProposalDraftDivergent,
    getProposalBaseline,
  } from '$lib/draftVotes.js';
  import { isAbstainAllowed, YES_NO_ABSTAIN_CODES } from '$lib/voteSchema.js';
  import AbstainToggle from '$lib/AbstainToggle.svelte';
  import OptionDetails from '$lib/OptionDetails.svelte';

  let { proposal, ballot, disabled = false } = $props();

  const options = $derived(Array.isArray(proposal?.voteOptions) ? proposal.voteOptions : []);
  const canAbstain = $derived(isAbstainAllowed(proposal));

  // Buttons in the order Yes, No, Abstain. Abstain is hidden when the
  // question requires an answer.
  const CHOICES = [
    { word: 'Yes', code: YES_NO_ABSTAIN_CODES.YES },
    { word: 'No', code: YES_NO_ABSTAIN_CODES.NO },
    { word: 'Abstain', code: YES_NO_ABSTAIN_CODES.ABSTAIN },
  ];
  const choices = $derived(canAbstain ? CHOICES : CHOICES.filter((c) => c.word !== 'Abstain'));

  // Drafts are seeded from /mine by the page, so the form reads the drafts
  // store directly; see ProposalVoteLikert for why there is no fallback to
  // the submitted vote.
  const draft = $derived($draftsTree?.[ballot._id]?.[proposal._id] ?? null);

  const isAbstaining = $derived(draftIsAbstaining(draft));
  const hasSelection = $derived(draftHasSelection(draft));
  /** @type {import('$lib/voteSchema.js').SelectionEntry[]} */
  const entries = $derived(hasSelection ? draft.selection : []);
  const answeredCount = $derived(entries.length);

  function valueFor(optionId) {
    const e = entries.find((e) => e.option === optionId);
    return e ? e.value : null;
  }

  function answerOption(optionId, code) {
    if (disabled || isAbstaining) return;
    const current = valueFor(optionId);
    const other = entries.filter((e) => e.option !== optionId);
    // Clicking the selected button clears the answer for that option.
    const clearing = current === code;
    // Entries stay in option-declaration order so the wire payload is stable.
    const next = options
      .map((o) => {
        if (o.id === optionId) return clearing ? null : { option: optionId, value: code };
        return other.find((e) => e.option === o.id) ?? null;
      })
      .filter(Boolean);
    // An empty selection would delete the draft; write the cleared draft instead.
    const changed =
      next.length === 0
        ? clearProposalDraft(ballot._id, proposal._id)
        : saveProposalSelection(ballot._id, proposal._id, next);
    if (changed) toast.success(clearing ? 'Answer cleared' : 'Answer saved');
  }

  function onAbstain() {
    if (disabled) return;
    const changed = saveProposalAbstain(ballot._id, proposal._id);
    if (changed) toast.success('Recorded as abstaining');
  }

  function onResumeVoting() {
    if (disabled) return;
    clearProposalDraft(ballot._id, proposal._id);
  }

  function onClear() {
    if (disabled) return;
    const changed = clearProposalDraft(ballot._id, proposal._id);
    if (changed) toast.success('Vote cleared');
  }

  const canRevert = $derived.by(() => {
    void $submittedTree;
    void $draftsTree;
    if (getProposalBaseline(ballot._id, proposal._id) == null) return false;
    return isProposalDraftDivergent(ballot._id, proposal._id);
  });

  function onRevert() {
    if (disabled) return;
    const changed = revertProposalDraftToBaseline(ballot._id, proposal._id);
    if (changed) toast.success('Reverted to your submitted vote');
  }
</script>

<div class="relative">
  <div class="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
    <h3 class="text-base font-semibold">
      {hasSelection ? 'Your Answers' : 'Answer each option'}
    </h3>
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {#if ballot.voteWeighted && !disabled && ballot.votingPower}
        <span class="font-mono tabular-nums">
          Voting Power: {lovelaceToAda(ballot.votingPower)}
        </span>
      {/if}
      <span class="font-mono tabular-nums" aria-live="polite">
        Answered {isAbstaining ? 0 : answeredCount} of {options.length}
      </span>
    </div>
  </div>

  <p class="mb-2 text-xs text-muted-foreground">
    Answer each option on its own. Options you leave unanswered count neither way.
  </p>

  <div class={isAbstaining ? 'pointer-events-none opacity-50' : disabled ? 'opacity-60' : ''}>
    <ul class="divide-y divide-slate-100 border-t border-slate-100">
      {#each options as option (option.id)}
        {@const current = valueFor(option.id)}
        <li class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-2">
          <div class="min-w-0 flex-1">
            <div class="flex items-start gap-1.5">
              <Label class="leading-5">{option.label}</Label>
              <div class="shrink-0 pt-0.5">
                <OptionDetails {option} />
              </div>
            </div>
            {#if option.description}
              <p class="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {option.description}
              </p>
            {/if}
          </div>
          <div class="flex items-center gap-1" role="group" aria-label="Answer for {option.label}">
            {#each choices as choice (choice.code)}
              {@const selected = current === choice.code}
              <button
                type="button"
                class="rounded border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand
                  {selected
                  ? 'border-brand bg-brand-soft text-brand-soft-fg'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}"
                disabled={disabled || isAbstaining}
                onclick={() => answerOption(option.id, choice.code)}
                aria-pressed={selected}
                aria-label="{choice.word} for {option.label}"
              >
                {choice.word}
              </button>
            {/each}
          </div>
        </li>
      {/each}
    </ul>
  </div>

  <AbstainToggle
    {isAbstaining}
    {hasSelection}
    {canAbstain}
    {disabled}
    {canRevert}
    {onAbstain}
    {onResumeVoting}
    {onClear}
    {onRevert}
  />
</div>
