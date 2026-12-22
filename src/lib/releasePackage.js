/**
 * Release a package and only then reload the page data, so `/mine` is not read
 * while the package still exists.
 *
 * @param {(() => Promise<unknown>) | null} release  the DELETE, or null for none
 * @param {(() => unknown) | null} refresh  the reload, or null for none
 */
export async function releaseThenRefresh(release, refresh) {
  try {
    await release?.();
  } catch (err) {
    console.warn('Package release failed:', err?.body?.message || err?.message);
  }
  refresh?.();
}
