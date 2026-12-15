import { describe, it, expect } from 'vitest';
import {
  acceptedCredentialsOf,
  credentialLabel,
  isNetworkMismatch,
  voterCredentialFromId,
} from './utils.js';

const eligible = (voterId, list) =>
  acceptedCredentialsOf({ acceptedCredentials: list }).includes(voterCredentialFromId(voterId));

describe('stake credential gate', () => {
  it('matches the exact prefix against the ballot list', () => {
    expect(eligible('stake1abc', ['stake'])).toBe(true);
    expect(eligible('stake1abc', ['stake_test'])).toBe(false);
    expect(eligible('stake_test1abc', ['stake_test'])).toBe(true);
    expect(eligible('stake_test1abc', ['stake'])).toBe(false);
  });

  it('leaves drep and pool unchanged', () => {
    expect(voterCredentialFromId('drep1abc')).toBe('drep');
    expect(voterCredentialFromId('pool1abc')).toBe('pool');
  });

  it('labels both stake prefixes Stakeholder', () => {
    expect(credentialLabel(voterCredentialFromId('stake1abc'))).toBe('Stakeholder');
    expect(credentialLabel(voterCredentialFromId('stake_test1abc'))).toBe('Stakeholder');
    expect(credentialLabel('stake_test')).toBe('Stakeholder');
  });
});

describe('network mismatch', () => {
  it('flags a testnet voter against a mainnet-only list', () => {
    expect(isNetworkMismatch(['stake'], 'stake_test')).toBe(true);
  });

  it('flags a mainnet voter against a testnet-only list', () => {
    expect(isNetworkMismatch(['stake_test'], 'stake')).toBe(true);
  });

  it('does not flag an exact match', () => {
    expect(isNetworkMismatch(['stake_test'], 'stake_test')).toBe(false);
    expect(isNetworkMismatch(['stake', 'stake_test'], 'stake')).toBe(false);
  });

  it('does not flag drep, pool or an unrelated list', () => {
    expect(isNetworkMismatch(['stake'], 'drep')).toBe(false);
    expect(isNetworkMismatch(['stake_test'], 'pool')).toBe(false);
    expect(isNetworkMismatch(['drep'], 'stake_test')).toBe(false);
  });
});
