# U10 worker return (landed as lane commit 180dbc0 + follow-ups)

Commit: 180dbc06a9db65dc1fcce9842b9819248d0f1d6a

## For U6r

- Fixture + landing now share `comp-*` components (props-in, no data/CMS imports); static pages render through them; `dist/` is real `astro build` output (`format: file`, `trailingSlash: never`, `SITE=https://fixture-static.test`).
- `block-registry.ts` maps each block slug to its pre-existing comp file (first composition component per role; offer slugs reuse the same file). Missing file fails `BLOCK_RENDERER_MISSING`.
- `src/emdash/redirect-sources.json`: `{version: 1, sources: [{source, disposition, target?, via}]}` where `via` is `seed|worker|skipped`, sorted by source, empty when no map.
- Notes: contact-form ignores `form_id` (static/seed parity); gallery uses plain `img` (CMS `{id}` media needs U6r mapping); markdown renders raw on both sides; dist `_assets` hash changes on rebuild.
- No write-profile change was needed; comp preservation already held.
- Ops: `/tmp` ran out of inodes during runs; retries used `TMPDIR=/home/ivan/tmp-u10-scratch`. Later workers: if `/tmp` fails, use a scratch dir under `$HOME` (outside any git repo).

## Evidence

- Skill test dir after landing: 119 pass, 0 fail. Chain write-profile/build-seed/fill-local exit 0 (`entries=5 media=1`). Section 7 green.
