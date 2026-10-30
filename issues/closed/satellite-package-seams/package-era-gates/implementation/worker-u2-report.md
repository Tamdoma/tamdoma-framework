# Worker U2 report — package-era-gates

Commit: 7ce3703f89 feat(favicon-assign): exclude package-era sites from catalog favicon planning (detached HEAD, 1 file, +36/-3)

## Changed files and reasons

- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — catalog favicon planning is pooled-renderer-only:
  - `faviconTargets` filter gains `versionLt(version, PACKAGE_MIN_RENDERER)` via a `catalogEligible` local (criterion 1); the `!versionLt(version, FAVICON_MIN_VERSION)` and `!hasSitePackage` conjuncts are preserved.
  - Live-held record scan skips non-package sites whose resolved version is at/above `PACKAGE_MIN_RENDERER` (criterion 2). Resolved version = `input.targets.get(site_id)` when present (the map is never bypassed for named sites), else `renderer_version` from `07-build/build-record.json` read by a new synchronous `readRecordedRendererVersion` (JSON.parse/readFileSync, never `resolveRendererVersion`), else `RENDERER_VERSION`. Missing/malformed/fieldless records resolve to `RENDERER_VERSION`, so recordless held sites are package-era and skipped before `readRecordedMark` (no read, no corrupt-check).
  - `PACKAGE_MIN_RENDERER` and `RENDERER_VERSION` imported from `./render-sites` (criterion 3); no twin constants.
  - Plan docstring updated: catalog eligibility is pooled-renderer-only.

## Tests run

- `akrogon run-check --name u2-favpins -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "favicon pins"` — 2 pass, 0 fail.
  `check u2-favpins: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-u2-favpins-1793270849236-1928070.log`
- `akrogon run-check --name u2-peg3 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "outnumbering free catalog"` — two runs:
  - On my commit alone: 1 fail — `SITE_PACKAGE_MISSING` halt in `prepareSite` (site-dist.ts:690 via photo-gate.ts:243), before favicon assertions.
    `check u2-peg3: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-u2-peg3-1793270767782-1870196.log`
  - With sibling lane U1's commit `00822ac17c` (feat(photo-gate): skip prepare for package-era sites without a package) cherry-picked temporarily then reverted: 1 pass, 0 fail.
    `check u2-peg3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-u2-peg3-1793270874923-1940484.log`
- `bunx tsc --noEmit -p tsconfig.skills.json` — zero errors in `favicon-assign.ts` (pre-existing errors elsewhere in the skills scope, unrelated).

## Known limitations

- PEG-3 (criterion 4) cannot be green on my commit alone: `runPhotoGate` halts `SITE_PACKAGE_MISSING` for package-less package-era sites at the prepare step until U1's `photo-gate.ts` change lands. The test was verified green with that commit temporarily applied; my worktree carries only `favicon-assign.ts` as briefed. A should re-run `u2-peg3` after U1 lands (order-insensitive; no shared files).
- `photo gate favicon pins` covers pooled pin/reassign regression; the rest of photo-gate.test.ts was not run (brief scoped the run to the two commands).

## Unverified criteria

- Criterion 4 (PEG-3): verified only with U1's unlanded sibling change temporarily applied; on this worktree's own HEAD it halts upstream of favicon planning (limitation above).
- Criteria 1–3 and 5 verified (diff + typecheck + favicon-pins green).
