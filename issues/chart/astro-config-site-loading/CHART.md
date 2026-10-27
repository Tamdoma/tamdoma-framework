# Chart: kit-built Astro sites show real config errors and have a decided SITE source

## Destination

Every kit-built Astro config loads the CommonJS helpers with `createRequire(import.meta.url)`, enforced by the architecture checks and applied to existing sites by the baseline migrator, so any config error shows its real cause (#421). A fresh clone's production build gets SITE by a decided rule (#422). One chart, two leaves, #421 first.

Route: lifecycle

## Forks taken

- [Check strictness](forks/check-strictness.md): only the createRequire form passes, one shared analyzer for every helper binding
- [Existing-site upgrade](forks/existing-site-upgrade.md): migrator rewrites idempotently; delivered by factory update, applied on the next dev-build-astro run
- [Fresh-clone SITE source](forks/fresh-clone-site-source.md): committed URL-only `.env.production`; previews use the production URL

## Open forks

none

## Fog

none

## Off route

- Editing downstream site repos (Stopsol, Archival and others): they upgrade through factory update plus their next dev-build-astro run.
- Converting helpers to `.mjs`: foreclosed by L1 and the byte-parity checks.
- Recordings and transcripts quoting the old import text: evidence, left unchanged.

## Pending steps

none

## Mode record

Handed off 2026-10-27
