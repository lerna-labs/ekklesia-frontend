# ekklesia-frontend

## 1.3.0

### Minor Changes

- 7423b37: Add the `yes-no-abstain` vote method: voters answer Yes, No or Abstain on each option, may skip options, and may still abstain on the whole question. Results show each option's Yes and No shares with Yes, No and Abstain amounts in voters and voting power. Results for `yes-no-abstain`, `binary` and `single-choice` questions that carry a threshold also show whether each option reached it.

### Patch Changes

- e049210: A voter whose stake address is the other network's form of the prefix a ballot lists now sees that the ballot is not set up for this network, instead of a message that their credential type is not accepted. The vote form stays locked.
- 5aae198: Correct `API_ENDPOINTS.md`, which listed an `endpoint` field in the Hydra ballot sub-object that the backend no longer returns, and `RELEASE_ARTIFACT.md`, which said preprod builds are not packaged and that the publish workflow was not yet written.
- bf2b9ea: Update the `cross-spawn` development dependency from 7.0.6 to 7.1.2, closing GHSA-ghv9-86vm-4v8m, and `ws` from 8.22.0 to 8.23.1, closing GHSA-37g9-w4hg-h9qr. Both stay within their parents' declared ranges, so no ranges or overrides changed.
- 697a936: Treat `stake_test1...` voters as eligible on ballots that list `stake_test`, and `stake1...` voters on ballots that list `stake`, matching the exact prefix Hydra checks. Both prefixes show as "Stakeholder".

## 1.2.0

### Minor Changes

- d71f686: Move the frontend build from SvelteKit 2 to SvelteKit 3.4.1, with `@sveltejs/adapter-static` 4.0.1, `@sveltejs/vite-plugin-svelte` 7.3.2 and Vite 8.4.0, closing GHSA-27mw-82g8-phjj, GHSA-pfhg-q3qv-9q6r, GHSA-6cf5-gc4q-fm3x and GHSA-3r8g-jcqq-3p5j. The SvelteKit options now live in `vite.config.js`, page state comes from `$app/state`, and building the app requires Node 22.17 or later.

### Patch Changes

- 05f76db: The production release tarball and the staging release candidate tarballs now include the repository `LICENSE` at their top level.
- 8cb666a: The production release now also builds the Intersect-branded frontend from the `production-intersect` environment and attaches it to the release as `ekklesia-frontend-intersect-<version>.tgz`, next to the unchanged `ekklesia-frontend-<version>.tgz`.

## 1.1.0

### Minor Changes

- 006abe6: Results for a closed ballot from the earlier off-chain voting flow now show an "Archived result" notice. It says voting is closed, and the tally was counted off chain and not recorded on chain. It replaces the in-progress and Hydra-final wording. The proposals page status line for such a ballot says the same. Such a ballot no longer shows the PROVISIONAL badge on the proposals page or the results page, and no longer lists an "On-Chain Results: Pending" row.
- 36b7d0f: The app now calls the API at `/api` and the health check at `/health` on the page's own origin, and the Vite dev server proxies both to the backend (`DEV_BACKEND_URL`, default `http://localhost:3000`). The wallet signer types, default type, multisig switch and network ID are read at run time from `GET /api/v1/config` (`drep`, `stake` and `pool`, `stake` as the default and multisig on when the backend omits `walletSigner`). The login dialog no longer offers the payment key outside multisig mode, and in multisig mode it offers the payment, stake and DRep keys. The `VITE_API_URL`, `VITE_SERVER_STATUS`, `VITE_NETWORK_ID` and `VITE_WALLETSIGNER_*` build variables are removed, and the staging preprod build needs only `VITE_APP_URL`.

### Patch Changes

- 618f4a6: Add component testing with `@testing-library/svelte` and jsdom, including a shared stub for `$app/stores` and `$app/navigation`. No runtime code or shipped artifact changes.
- 2ffb553: The Votes popover on proposal cards and the proposal table no longer shows "n/0 (0.00%)" or a zero Total Voting Power when a ballot's total voter count or total voting power is not a positive number (0 or absent). For a missing total it omits that total, its percentage and its donut, and still shows the vote count or the active voting power.
- 2800f2e: Update `devalue` from 5.9.2 to 5.9.4 and `markdown-it` from 14.3.0 to 14.3.2 (declared range now `^14.3.1`), and the `brace-expansion` 1.x dev dependency from 1.1.18 to 1.1.21. This closes GHSA-j22f-vq7h-c4qm, GHSA-mcm9-63f2-9j32, GHSA-x5rw-q4pp-hg5g, GHSA-hx4r-w6wj-j8fg, GHSA-4q55-j62x-fr9h, GHSA-wf3x-273g-mvxv, GHSA-253c-mchw-3w2r and GHSA-q2hr-2g5m-vwhr.
- aab3e22: Update `markdown-it` from 14.3.2 to 14.3.3, and the dev dependencies `vite` from 6.4.3 to 6.4.5 and `vitest` from 4.1.11 to 4.1.12 (with the `@vitest/*` packages it pins). This closes GHSA-gfr2-rv44-r23c, GHSA-vfgh-jcmw-g37q, GHSA-587h-7wmj-h5pm, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-rq7h-c2jc-7f22, GHSA-9jrq-w75r-8gcw, GHSA-qxg6-89mg-rqv8 and GHSA-xp26-3454-mjgp.
- 509dedc: Update the `postcss-selector-parser` development dependency to 6.1.5 across the lockfile, closing GHSA-rj75-hqrm-r3gf. `@tailwindcss/typography` pins 6.0.10 exactly, so `package.json` gains an override scoped to that package.
- bcefdd0: Update the `source-map-js` development dependency from 1.2.1 to 1.2.2, closing GHSA-68fv-2mgg-jv7q.
- 595eef0: Update the `@sveltejs/kit` development dependency from 2.70.3 to 2.70.4, closing GHSA-mw6w-2fmv-pvw3 and GHSA-rqp5-r3wg-vg35, and `@sveltejs/adapter-static` from 3.0.10 to 3.0.11, closing GHSA-jf9x-2fg2-hx4w.
- 69161a7: Upgrade the `vitest` dev dependency from 3.2.7 to 4.1.11, which also moves `@vitest/mocker` to 4.1.11 and closes GHSA-82fw-gwwq-j7x9. No runtime code or shipped artifact changes.
- de50977: The production release build now reads its page URL, name, title and Twitter handle from the `production` environment, so the published tarball carries absolute `og:url`, `twitter:url` and OG image tags and the production title. The build fails early if the page URL is missing.

## 1.0.2

### Patch Changes

- bf5f5d8: Bump svelte to 5.57.0, @sveltejs/kit to 2.70.3, vite to 6.4.3, and js-cookie to 3.0.8, closing multiple high and medium severity advisories in the Svelte toolchain, Vite dev server, and the cookie mirror used for the auth token. Refresh the lockfile so postcss, devalue, brace-expansion, picomatch, @humanfs/node, nanoid, and browserslist resolve to their patched versions. Override cookie to 0.7.0+ since @sveltejs/kit still declares a pre-fix range, closing an out-of-bounds cookie name/path/domain advisory. Drop the js-yaml, flatted, minimatch, and rollup overrides added for prior advisories: their direct parents now resolve patched versions on their own.
- 81abdfc: Refresh the lockfile so `yaml` (nested under `postcss-load-config`, used by `eslint-plugin-svelte`) resolves to 1.10.3 and `ajv` (used by `eslint`) resolves to 6.15.0, closing a stack-overflow-via-deep-nesting advisory in `yaml` and a ReDoS advisory in `ajv`. Both packages stay within their parents' already-declared version ranges, so no dependency ranges or overrides changed.
- a266da9: Pin js-yaml, flatted, minimatch, and rollup to patched versions via npm overrides, closing high-severity denial-of-service, prototype-pollution, and path-traversal advisories in transitive build tooling.
- 6b7e1b5: Render comment and proposal blurb text (`Text.svelte`) with plain Svelte template syntax instead of building a raw HTML string, so linkified URLs and line breaks can no longer carry attacker-controlled markup or event-handler attributes through to other viewers; bare `http(s)` links and newline-to-line-break formatting behave the same as before.

## 1.0.1

### Patch Changes

- f6fb542: Update dependencies: svelte-sonner to 1.1.1, dayjs to 1.11.21, and markdown-it to 14.3.0.

## 1.0.0

### Major Changes

- 23b83b6: First public, open-source release of ekklesia-frontend.

### Minor Changes

- 23b83b6: Expand per-deployment theming: hex colors throughout `theme.json`, themable header background/foreground with auto-contrast, a per-deployment logo and favicon set, a five-token brand accent palette replacing hard-coded oranges across the vote/results UI, and an OG-image color palette so social-share cards match each deployment's brand. Documented in `content/README.md`.
- 23b83b6: Add cross-links from voting proposals out to the proposals module, where imported proposals carry their full text, rationale, comments, and version history. Also fixes the "Total Budget" facet showing values ~1 million times too small, reworks multi-value facets to render as individual chips instead of a comma-joined run, and gives the preprod network-warning banner its own themable color so it stays visible under dark brand palettes.
- 23b83b6: Surface resolved voter display names (DRep metadata name or Cardano handle) throughout the voter directory instead of leading with bech32 ids, and add a "Last Vote" column/sort alongside "Last Login". Also refreshes the FAQ copy following the Hydra and certification work.

### Patch Changes

- 23b83b6: Fix Lace wallet rejecting CIP-95 `signData` calls when casting a vote. Lace requires the hex representation of the DRep ID (not bech32) with the credential prefix byte stripped; login already handled this, voting now does too.
- 23b83b6: Fix multisig/script wallet login hitting a 404. The dedicated `/api/v0/session/multisig` route was retired on the backend in favor of a single `/api/v0/session` endpoint that branches on a `scriptAddress` field in the request body; the frontend was still posting to the old sub-route for both the login nonce and signature steps.
- 23b83b6: Fix multi-choice (approval) ballots incorrectly capping voters at a single selection, and fix submission being blocked once more than one option was picked. The selection cap now reads the schema's `maxSelections`/`minSelections` instead of the unrelated `voterBudget` field the backend also emits on multi-choice proposals.
- ded8d24: Fix several parts of the UI that did not refresh when their underlying data changed. Voter badge labels, the vote participation donut and its percentages, the sort controls, and voter profile pages now update in place as the data changes instead of keeping their first-loaded values.
- 886b25b: Revert a hard-coded "Voting is currently suspended for Hydra maintenance" notice that had no toggle and would have shipped permanently on. The notice banner mechanism itself is unchanged and still available for a real, gated maintenance notice when one is actually needed.
