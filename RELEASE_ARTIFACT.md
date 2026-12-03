# Release Artifact Decision

This app builds into a static site via `adapter-static`. Until now there was no Dockerfile, no host config, and no defined release artifact in this repo — this document records the decision that the publish workflows build on.

## Decision

**The release artifact is a tarball of the built static output**, attached to each GitHub release. Nothing in this repo runs the site directly; hosting is handled by whatever consumes the release artifact.

A container image was considered and rejected for now — there's no host in this repo's scope that needs to run a long-lived process, just static files to serve. A tarball keeps the artifact simple and lets the consuming host decide how to serve it (nginx, a CDN, another service's build step, etc.). This can be revisited if a containerized deployment target shows up.

## Which builds ship

- **Production** is packaged by `.github/workflows/publish.yml` when a signed `v*` release tag (not a prerelease tag) is pushed for a commit on `main`. It builds two flavors, `npm run build` from the `production` environment and `npm run build:intersect` from the `production-intersect` environment, and attaches `ekklesia-frontend-<version>.tgz` and `ekklesia-frontend-intersect-<version>.tgz` to the GitHub Release for the tag.
- **Preprod** is packaged by `.github/workflows/staging-rc.yml` on every push to `staging`, unless `staging` already has the same tree as `main`. It runs `npm run build:preprod` once per environment, `preprod` and `preprod-intersect`, and attaches `ekklesia-frontend-preprod.tgz` and `ekklesia-frontend-preprod-intersect.tgz` to the rolling `preprod` prerelease, which is deleted and recreated on each run, so the asset URLs stay the same.

Each tarball holds the built static output and the repository `LICENSE`. A build stops if the environment has no `VITE_APP_URL`.

## Node version

`package.json` declares `engines.node: ">=22.17"` regardless of the artifact strategy above.
