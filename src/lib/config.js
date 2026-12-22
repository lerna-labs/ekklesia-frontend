import { api, config, DEFAULT_WALLET_SIGNER } from '$stores/sessionManager.js';
import { loadCalidusID, loadDrepIdHex } from '$lib/calidusCache.js';

/** Cardano network ID for a network name: 1 for mainnet, 0 for anything else. */
export function networkIdFor(network) {
  return network === 'mainnet' ? 1 : 0;
}

// Keys a connected wallet can sign with through CIP-30 / CIP-95 `signData`.
const MULTISIG_SIGN_TYPES = ['drep', 'stake', 'addr'];

/**
 * Sign types offered in the login dialog. A normal login offers the enabled
 * voter types and never the payment key. A multisig login offers the keys a
 * wallet can sign with, and the backend checks them against the script.
 */
export function signTypeOptions(userTypes, multisig) {
  return multisig ? [...MULTISIG_SIGN_TYPES] : userTypes.filter((t) => t !== 'addr');
}

/**
 * Wallet signer settings from the backend's `walletSigner` object. A missing
 * or malformed object yields `drep`, `stake` and `pool`, `stake` as the default, and
 * multisig on.
 */
export function normalizeWalletSigner(raw) {
  const fallback = DEFAULT_WALLET_SIGNER;
  if (!raw || typeof raw !== 'object') return { ...fallback, userTypes: [...fallback.userTypes] };
  const reported = Array.isArray(raw.userTypes)
    ? raw.userTypes.filter((t) => typeof t === 'string')
    : [];
  const userTypes = reported.length > 0 ? reported : [...fallback.userTypes];
  const userDefault =
    typeof raw.userDefault === 'string' && userTypes.includes(raw.userDefault)
      ? raw.userDefault
      : userTypes.includes(fallback.userDefault)
        ? fallback.userDefault
        : userTypes[0];
  const multisig = typeof raw.multisig === 'boolean' ? raw.multisig : fallback.multisig;
  return { userTypes, userDefault, multisig };
}

/**
 * Fetch the backend-served runtime config (IPFS gateway, explorer bases,
 * network) and seed the `config` store. The endpoint is public — no session
 * required — and a failure here should never block page load, so we swallow
 * errors and leave the defaults already in the store.
 */
export async function loadFrontendConfig(fetch) {
  try {
    const res = await api.v1.fetch(fetch, '/config');
    const payload = await res.json();
    if (payload && typeof payload === 'object') {
      config.set({
        ipfsGatewayBase: payload.ipfsGatewayBase ?? 'https://ipfs.io/ipfs/',
        explorerTxBase: payload.explorerTxBase ?? 'https://cexplorer.io/tx/',
        explorerAddressBase: payload.explorerAddressBase ?? 'https://cexplorer.io/address/',
        network: payload.network ?? 'preprod',
        walletSigner: normalizeWalletSigner(payload.walletSigner),
      });
    }
  } catch (err) {
    console.warn('Could not load frontend config from /v1/config:', err?.message || err);
  }
}

/**
 * Merge the authenticated-session read into the `user` store. Calls both the
 * legacy /v0/dashboard/ (which carries voter-facing fields like
 * `pendingVotesCount` and `multiSig`) and /v0/session/ (which the backend
 * enriches with `nativeScript`, `pendingPackages`, and `isAdmin`), and
 * combines them. Kept here rather than in sessionManager.js so tests can
 * stub out the endpoints without touching the store plumbing.
 */
export async function refreshUserSession(fetch) {
  const [dashRes, sessionRes] = await Promise.allSettled([
    api.fetch(fetch, '/dashboard/'),
    api.fetch(fetch, '/session/'),
  ]);

  const dash = dashRes.status === 'fulfilled' && dashRes.value.ok ? await dashRes.value.json() : {};
  const session =
    sessionRes.status === 'fulfilled' && sessionRes.value.ok ? await sessionRes.value.json() : {};

  const merged = { ...dash, ...session };

  // Backend field names drift by voter type — /session returns the
  // bech32 identifier as `userId`, while legacy /dashboard code paths
  // and older fixtures use `voterId`. Normalize both directions so
  // frontend consumers don't have to branch.
  const id = merged.voterId ?? merged.userId;
  if (id) {
    merged.voterId = id;
    merged.userId = id;
    // Pool voters sign with a CIP-151 Calidus hot key. Today neither
    // /v0/session nor /v0/dashboard carry `calidusID`, so we restore
    // it from the localStorage cache populated at login time. Backend
    // payload wins if it's ever populated. See
    // .claude/trds/BACKEND_GET_SESSION_CALIDUS.md.
    if (merged.calidusID == null && typeof id === 'string' && id.startsWith('pool')) {
      const cached = loadCalidusID(id);
      if (cached) merged.calidusID = cached;
    }
    // Likewise the DRep signing ID, which only the login response carries.
    const drepIdHex = loadDrepIdHex(id);
    if (drepIdHex) merged.drepIdHex = drepIdHex;
  }

  return merged;
}
