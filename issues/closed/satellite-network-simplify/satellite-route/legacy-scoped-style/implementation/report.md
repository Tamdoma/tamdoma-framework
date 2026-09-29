# Implementation report: legacy-scoped-style

Base: `c537b316d` (= AKROGON_BASE `c537b316dc603a61bf259a506c3009df3b5bb916`)
Head: `a9f0bcc4b` ("legacy-scoped-style: class-strategy doc, data-astro residual halt, scoped-style fixture")
Mode: delegated, 5 sequential workers (briefs 1-5), one unit each.

## Changed files and reasons

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (+1 line): D1 satellite-scope sentence in Phase 2 Setup. C1.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`: `residualAstroReferences` matches `data-astro` beside `_astro/` over the same file set and returns `{ found, marker, path }`; halt contexts map gains `astro_references_absent` detail naming marker + path. Same key, no schema change. C2, C6.
- `.claude/skills/dev-anonymize-dom/test/_fixtures/scoped-style/` (new, 4 files): minimal Astro fixture, one page + `ScopedCard` component with scoped `.scoped-card { letter-spacing: 7px }`, class + default configs. C3.
- `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` (new, 600 lines): 10-case end-to-end runner, real astro/pipeline/audit/preflight/browser chain plus both negatives. C3-C6.
- `package.json`: `test:legacy-scoped-style` script added, appended to `framework:verify:core`. C3.
- `.claude/workspaces/seo/satellite-network/runbook.md` (+10 lines): `## Legacy Old-Contract Rebuild` section. C8.

Docs named by the plan are updated; no other doc went stale (no new skill areas, no AREA.md change; shared astro config template byte-unchanged).

## Commands run with pasted results

B verification at final head (all in worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/legacy-scoped-style`):

`bun run hooks:typecheck`:
```
$ tsc --noEmit -p tsconfig.hooks.json
TYPECHECK_EXIT=0
```

`bun run test:legacy-scoped-style`:
```
PASS class-build
PASS class-build-no-data-astro
PASS snapshot-pre-anonymize-copy
PASS pipeline-ok
PASS selector-coverage
PASS browser-letter-spacing
PASS per-site-audit
PASS preflight-accept
PASS preflight-stale-byte
PASS default-build-pipeline-halt
legacy-scoped-style: 10 cases passed
EXIT=0
```

`bun test ./.claude/skills/dev-anonymize-dom/test/` (existing suite, C7):
```
62 pass
0 fail
194 expect() calls
Ran 62 tests across 22 files.
```

`bun run hooks:verify`: exit 0 (typecheck, state-fixtures typecheck, selftest, parity 17/17, context-loading PASS, mojibake PASS, image-prop-wiring PASS).

Changed-tests command (`AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916`, parity + contracts): 17/17 pass, `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` only, untouched by this leaf).

Worker red/green evidence (brief 2): before the fix, scratch dists with `data-astro` in HTML/CSS/JS/SVG all passed `astro_references_absent`; after, each halts `VERIFY_FAILED` with `detail: "data-astro in <path>"`, `_astro/` still halts, clean dist still passes. Scratch removed.

Worker build evidence (brief 3): class config builds exit 0 with zero `data-astro` in dist; default config builds exit 0 with `data-astro-cid-*` present; emitted CSS `.scoped-card.astro-<hash>{letter-spacing:7px}`; audit-faithful sentence variance CV 0.7267 (band 0.35-0.85), 0 banned-word hits.

Artifact paths: runner temp under `.temp/dev-anonymize-dom-tests/legacy-scoped-style/` (gitignored); no persistent artifacts.

## Known limitations

- Runner prepares dists with injected semantic carrier classes (`bg-surface-base`, `text-role-*`) and an empty `_astro/` dir before the pipeline: the audit's static carrier check requires the classes, and `hashAssetFilenames` unconditionally renames `_astro` (a real build always emits it; the fixture inlines all CSS so none exists). Fixture-only prep, noted for review; no skill source changed for it.
- `hashAssetFilenames` on a dist without `_astro/` would crash with raw ENOENT rather than a shaped halt. Pre-existing behavior, out of this leaf's scope; real satellite builds always emit the dir.
- Every `astro build` regenerates `.astro/` inside the fixture dir; the runner removes it after each build. Nothing uncommitted remains.

## Unverified criteria

None. C1-C9 all verified by the runs above.

## Repair r1 (check.fix)

Before: `a9f0bcc4b`. After: `73bdf03e9`.

- F1 (both seats): `post-anonymization.md:31` now reads "Fails when `_astro/` or `data-astro` remains in HTML, CSS, JS, or SVG."; `quickref.md:25` now says "residual `_astro/`/`data-astro`".
- F2 (seat A): `runAstroBuild` resolves `node_modules/.bin/astro` under the repo root, throws "astro binary missing: run `bun install` in the repo root so the pinned astro dev dependency is available" when absent, and invokes the local binary. Fail-fast demonstrated with a trap-restore move-aside run (exit 1, clear message, binary restored).
- N1 (seat A): `walkDistText` no longer swallows read errors.
- B reran `bun run test:legacy-scoped-style` at the repair head: exit 0, all 10 PASS. Worker also reran parity (17/17) and contracts (`ok`).
