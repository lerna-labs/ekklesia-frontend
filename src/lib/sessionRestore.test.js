import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { invalidateAll } from '$app/navigation';
import { loggedIn, user, logout } from '$stores/sessionManager.js';
import { saveCalidusID, saveDrepIdHex } from '$lib/calidusCache.js';
import { load } from '../routes/+layout.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

// Stubs the backend; `session` answers every /api/v0/session and /dashboard/ read.
function backend(session) {
  return vi.fn(async (url) => {
    if (url === '/health') return json({ networkId: 0 });
    if (url === '/api/v1/config') return json({});
    return session(url);
  });
}

const signedIn = (userId) => backend(() => json({ userId }));
const methodsUsed = (fetch) => fetch.mock.calls.map(([, options]) => options?.method ?? 'GET');

beforeEach(() => {
  localStorage.clear();
  loggedIn.set(false);
  user.set(null);
  vi.mocked(invalidateAll).mockClear();
  vi.unstubAllGlobals();
});

describe('session restore on layout load', () => {
  it('restores a signed-in voter on reload', async () => {
    await load({ fetch: signedIn('stake_test1abc') });

    expect(get(loggedIn)).toBe(true);
    expect(get(user).voterId).toBe('stake_test1abc');
  });

  it('restores the cached Calidus and DRep signing IDs', async () => {
    saveCalidusID('pool1abc', 'calidus1abc');
    await load({ fetch: signedIn('pool1abc') });
    expect(get(user).calidusID).toBe('calidus1abc');

    saveDrepIdHex('drep1abc', '22ab');
    await load({ fetch: signedIn('drep1abc') });
    expect(get(user).drepIdHex).toBe('22ab');
  });

  it('leaves an anonymous visitor logged out without logging out or looping', async () => {
    const global = vi.fn();
    vi.stubGlobal('fetch', global);
    const fetch = backend(() => json({}, 401));

    await load({ fetch });

    expect(get(loggedIn)).toBe(false);
    expect(fetch.mock.calls.filter(([url]) => url === '/api/v0/session/')).toHaveLength(1);
    expect(global).not.toHaveBeenCalled();
    expect(invalidateAll).not.toHaveBeenCalled();
  });

  it('clears the state of an expired session', async () => {
    loggedIn.set(true);
    user.set({ userId: 'stake_test1abc' });

    await load({ fetch: backend(() => json({}, 401)) });

    expect(get(loggedIn)).toBe(false);
    expect(get(user)).toBeNull();
    expect(invalidateAll).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a network failure',
      () => {
        throw new TypeError('offline');
      },
    ],
    ['a 429', () => json({}, 429)],
  ])('keeps a signed-in voter through %s', async (_name, session) => {
    loggedIn.set(true);
    user.set({ userId: 'stake_test1abc' });

    await load({ fetch: backend(session) });

    expect(get(loggedIn)).toBe(true);
    expect(get(user)).toEqual({ userId: 'stake_test1abc' });
  });

  it('ends the session on logout after a reload', async () => {
    const fetch = signedIn('stake_test1abc');
    await load({ fetch });
    const remove = vi.fn(async () => json({}));
    vi.stubGlobal('fetch', remove);

    await logout();

    expect(methodsUsed(remove)).toEqual(['DELETE']);
    const [url, options] = remove.mock.calls[0];
    expect(url).toBe('/api/v0/session');
    expect(options.credentials).toBe('include');
    expect(options.headers).not.toHaveProperty('Authorization');
    expect(get(loggedIn)).toBe(false);
    expect(get(user)).toBeNull();
  });
});
