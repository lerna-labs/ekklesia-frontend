import { api, loggedIn, user } from '$stores/sessionManager.js';
import { loadFrontendConfig, refreshUserSession } from '$lib/config.js';
import { hydrateDrafts } from '$lib/draftVotes.js';
export const csr = true; // Client-side rendering only
export const ssr = false; // Disable server-side rendering
import { error } from '@sveltejs/kit';

export async function load({ fetch }) {
  let serverStatus;
  try {
    serverStatus = await fetch('/health');
    if (!serverStatus.ok) {
      throw error(503, {
        message: 'Server not available',
        code: 'SERVER_STATUS_NOT_AVAILABLE',
      });
    }
  } catch (err) {
    if (err?.status) {
      throw err;
    }
    throw error(503, {
      message: 'Server not available',
      code: 'SERVER_STATUS_FETCH_FAILED',
    });
  }

  // Pull runtime config (IPFS gateway, explorer bases) once per page load.
  // Failures are non-fatal; defaults stay in place.
  await loadFrontendConfig(fetch);

  // The session cookie is httpOnly, so only the backend can say whether there is one.
  // `tryFetch`, because `api.fetch` logs out on 401 and logout re-runs this load.
  const probe = await api.tryFetch(fetch, '/session/');
  if (probe?.status === 401) {
    loggedIn.set(false);
    user.set(null);
  } else if (probe?.ok) {
    try {
      const sessionData = await refreshUserSession(fetch);
      if (sessionData?.userId) {
        user.set(sessionData);
        loggedIn.set(true);
        // Seed the local draft-vote stores from localStorage now that we
        // know who the user is (drafts are namespaced by userId).
        hydrateDrafts();
      }
    } catch (error) {
      console.error('Error restoring session:', error);
    }
  }

  return {
    serverStatus: await serverStatus.json(),
  };
}
