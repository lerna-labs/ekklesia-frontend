import { describe, it, expect, vi } from 'vitest';
import { releaseThenRefresh } from './releasePackage.js';

describe('releaseThenRefresh', () => {
  it('reloads only after the release has settled', async () => {
    let applied;
    const release = () => new Promise((resolve) => (applied = resolve));
    const refresh = vi.fn();
    const done = releaseThenRefresh(release, refresh);

    await Promise.resolve();
    expect(refresh).not.toHaveBeenCalled();
    applied();
    await done;
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('reloads when the release is refused', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const refresh = vi.fn();
    await releaseThenRefresh(() => Promise.reject(new Error('terminal')), refresh);

    expect(refresh).toHaveBeenCalledOnce();
  });

  it('reloads when there is nothing to release', async () => {
    const refresh = vi.fn();
    await releaseThenRefresh(null, refresh);

    expect(refresh).toHaveBeenCalledOnce();
  });
});
