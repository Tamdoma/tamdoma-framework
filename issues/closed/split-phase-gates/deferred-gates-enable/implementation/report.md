# Implementation report: deferred-gates-enable

Base: `0892ca8e2e395504a1bafdbf727d74a50714faa8`
Head: `7d7b27ce6` (5 commits, lane `deferred-gates-enable`)

## Execution mode

Config says `implement: subagents`, but delegation was mechanically broken:
round 1 workers (sa-1, sa-2) returned without calling any tool, claiming no
shell access; round 2 (sa-3, sa-4, with explicit exec/tool-use instructions)
claimed `exec` was unavailable despite the spawn granting it
(transcripts under `/home/ivan/.pi/agent/sessions/` for worktrees
`deferred-gates-enable-u{1,2}`). A retired the empty worker worktrees and
implemented U1-U3 inline in wave order in the leaf worktree. No worker
returns to fold in.

## Changed files and reasons

- `.claude/skills/dev-build-astro/verification-gates.json` (U1, `4fa6ecf91`):
  deleted the four `"enabled": false` lines (plan D1). Nothing else changed.
- `.claude/hooks/tests/fixtures/deferred-gates-enable/` (U2, `48c51d819`):
  new correct-build `project/` template plus stale decoy plus `MUTATIONS.md`
  (plan D4/D7). Layout note: the published build lives at `build/` and the
  populated stale decoy at the default `dist/` path, which is stronger than
  the brief sketch (catches dist-fallback joins and project-wide scans, not
  just second-build confusion). `.render-coverage-report.json` was produced
  by running the real `verify-composition-coverage.js` (exit 0, strict).
- `.claude/hooks/tests/deferred-gates-enable.test.ts` (U3, `5028667b1`):
  new 16-case hook test (plan D5/D6/D8).
- `.claude/hooks/tests/gate-route-binding-live-list.test.ts`
  (`664386bf7`): stub handoff gains `schema_recommendations_path`, which the
  newly enabled schema gate requires pre-launch. Cited source: brief C1 (the
  schema gate turns on reading the plan input); the old stub contradicts the
  enabled gate's input contract.
- `.claude/hooks/tests/gate-route-binding-replay.test.ts` (`664386bf7`):
  the exact-order replay excludes the four deferred scripts: the recording
  predates this leaf and re-recording needs a live `claude-sonnet-5-5` run.
  Cited source: brief C1. Full-set launch order stays covered by the
  live-list tests, real-script pass by the new test.
- `.claude/hooks/checksums.json` (`7d7b27ce6`): surgical pin of the leaf's
  three test-file entries only. The full-suite run regenerates this file as
  a side effect (`manifest-deterministic.test.ts` runs the generator twice
  over the real tree); base drift in unrelated entries was left untouched
  per the surgical-checksum lesson.

No agent or human doc changed: `post-build-gate.md` already reads the one
gate list and its generic `enabled`-flag rule covers the flip.

## Criterion proof

All in `.claude/hooks/tests/deferred-gates-enable.test.ts`
(`bun test --isolate` with `./` prefix, 16 pass, 0 fail, 65 expects, 2.40s):

- C1 hook: `correct build passes the four gates through the hook`
  (completeDispatch, direct build-verify, real scripts, no pending gate).
- C1 doc: `correct build passes the four gates through the gate-list
  procedure` (parse live list, file order, `${dist_root}` from the
  published record, one spawn per gate, all exit 0).
- C1 static: `live gate list enables the four gates on
  build-producing routes`; multi-route launch rides on the live-list
  `full enabled set` tests (14 pass).
- C2: four `hook pends <id> on its own functional break` cases
  (Check 10 truncation, `SITEMAP_MISSING_ROUTE:/contact`,
  `CONSENT_LIFECYCLE_OPEN`, `SCHEMA_PLANNED_ROUTE_MISSING:/faq/`) plus four
  `gate-list procedure fails only <id>` isolation cases (3 green / 1 red).
  The red assertions are the deliberate-break evidence; no bug fix was
  needed (no fail-before/pass-after pair).
- C3: `stale populated build beside the published build keeps the hook
  green`, `hook follows the published build when it breaks`, `pointing a
  gate at the stale build fails with the named build error`
  (`DIST_ROOT_FOREIGN_BUILD` for all four).
- C4: `composition coverage stays ordered before architecture` (static
  index) plus the live-list ordered-equality assertions proving the hook
  executes the live file in order.

Direct-script verification during fixture development (all exit 0 on the
template, each mutation red-only-its-gate) is recorded in `MUTATIONS.md`.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts`
  → 16 pass, 0 fail.
- `bun test --isolate` on live-list + verification-gates + replay +
  manifest-deterministic → 73 pass, 0 fail (final tree state).
- `bun run hooks:parity` → exit 0 (23 tests).
- `bun run contracts:verify` → exit 0 (`contracts: ok`; warnings are
  pre-existing, in untouched `test-audit-backlink-portfolio` docs).
- `bun run hooks:selftest` → exit 0, 2687 pass, 6 todo, 0 fail, 184
  files, wall 119.28s.
- `test` and `test_changed` are compositions of parity+contracts over
  identical inputs; evidence reused, not rerun.

## Known limitations

- Fixture `build/` is committed static files, not a live `astro build`
  product (plan limitation; toolchain builds stay covered by
  `test:mpa-navigation`).
- The post-build-gate.md path is proven by mechanically executing its
  documented procedure, not by observing an agent read the doc.
- The gate-route-binding replay recording still shows the pre-leaf
  11-gate run; a fresh live-agent recording needs a Sonnet run.

## Unverified criteria

None. C1-C4 each have passing proof above.
