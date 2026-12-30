import { describe, it, expect } from 'vitest';
import { retryAction } from './retryPackage.js';

describe('retryAction', () => {
  it('drafts a new package for a failed one', () => {
    expect(retryAction('failed')).toBe('redraft');
  });

  it('calls /submit for a package awaiting submission', () => {
    expect(retryAction('awaiting-submission')).toBe('submit');
  });

  it('recognises a confirmed package whose response was lost', () => {
    expect(retryAction('hydra-confirmed')).toBe('confirmed');
  });

  it('does not draft again while a submission is being processed', () => {
    expect(retryAction('broker-submitted')).toBe('wait');
  });

  it('asks the server again when the status is unknown', () => {
    expect(retryAction(undefined)).toBe('check');
  });
});
