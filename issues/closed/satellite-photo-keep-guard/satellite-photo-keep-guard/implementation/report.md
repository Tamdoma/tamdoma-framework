# Implementation report: satellite-photo-keep-guard

Mode: delegated (`implement: subagents`), one wave of two independent units.
Base `AKROGON_BASE`: bce7309df1aff2ff5d0820e3bb148f1d16939a59.
Head: 43bf9628937792983224d30849c24b8cb5f9a3d8.
Refresh: `git fetch origin` + rebase onto `origin/main` — branch already up
to date, no moves.

## Changed files and reasons

- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`
  (e032cd4bd, committed red-first at plan.synthesis): keep describe
  rewritten — three PHOTO_BODY_CHANGED cases (changed body, missing hash,
  build leg), byte-identical photos.json assertions, non-inline re-record
  narrowed to hero/section targets, recovery through `done --placements`.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`
  (2552906ae, worker u1): `readExistingPhotos` helper returning
  `{entries, hashes}` (missing/unparseable → empty set), `replyEntries`
  keep leg deduped through it, keep-only `PHOTO_BODY_CHANGED` guard before
  `buildPhotosDoc` naming every violating site/page plus the
  `--reply done --placements` route, header keep sentence updated.
- `.claude/skills/dev-render-satellite/scripts/photo-image.ts`
  (2552906ae, worker u1): `INLINE_TARGET_RE` exported (D1).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`
  and `.claude/workspaces/seo/satellite-network/runbook.md`
  (43bf96289, worker u2 + A one-line repair): step 6, runbook `keep`
  sentences at :66/:110 and the step-6 halts list updated for
  `PHOTO_BODY_CHANGED`.

## Wave runs

- U1 worker commit 290ff54c3 → cherry-picked as 2552906ae; its
  `check u1-keep-guard: 0` at
  `implementation/check-u1-keep-guard-1792741963273-2205255.log`.
- U2 worker commit dcd4f8a75 → amended by A (halts list omission) and
  cherry-picked as 43bf96289. No tests named.
- Both worker worktrees removed.

## Criterion proofs (head 43bf96289)

One proof command covers all criteria (plan.md):
`akrogon run-check --name keep-guard -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "keep|done --placements"`
→ exit 0, 8 pass / 0 fail, wall ~3 s test time (fixture build ~2 min in
beforeAll), log `implementation/check-keep-guard-1792742003950-2232127.log`.

- C1: `keep halts PHOTO_BODY_CHANGED naming site, page and the
  done --placements route, leaves every photos.json byte-identical…`
  — pass. Red-first evidence at
  `implementation/check-keep-guard-red-1792741756966-1998258.log`
  (`error: expected halt` on base).
- C2: `…when an inline placement has no recorded _content_hashes entry`
  — pass (same red log).
- C3: `keep on unchanged inline placements completes and writes the same
  photos.json doc` and `keep with only non-inline placements on a changed
  body re-records _content_hashes` — pass; both green already on base
  (preserved behavior).
- C4: `done --placements` legs of the C1 test and
  `the build halts PHOTO_PLACEMENT_STALE after an inline-placed body edit
  and renders after done --placements records the new hash` — pass,
  including the real `renderSites` consumer before/after.
- Regression guards preserved: `PHOTO_ENTRY_INVALID` on a deleted file and
  keep-as-empty-set — pass.

## Checks

`akrogon verify` on head 43bf96289 → `verify cheap: 0` (runs the
configured `cheap` command: install + `akrogon guard own-modules` +
`framework:verify:cheap`), log
`implementation/check-cheap-1792742038911-2236143.log`; receipt
`verify leaf 43bf96289…: green`. `merge_checks` not run (merge-time only,
no criterion names a whole run).

## Known limitations / unverified criteria

None. All four done-criteria proven green on the committed head.

## check.fix pass — red merge ending (2026-10-23)

B's merge attempt `31d772ab` rebased onto
`3bd424ed8a7662eb01732b36fde6cd5648835e9c`; rejected run base/head:
base `3bd424ed8…`, tested head `4358f45b0df0c0c06a5b8273f5cbcd6f566e8610`
(range-diff: all three leaf commits equivalent after rebase).

Recorded failing command (`merge_checks.verify`):
`akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`
— failing output: `test:meta-content-coverage | (fail) (unnamed)
[5183.85ms]`, `a beforeEach/afterEach hook timed out`, 69 pass / 1 fail
(`implementation/check-verify-1792743405850-3050855.log`, retried red at
`…1792743735558-3265616.log`; `verify --known-red` exit 1, base log
`…1792744068318-3475125.log` green).

Reproducing command: `bun test ./.claude/skills/test-verify/test/` — green
on `4358f45b0`, 69 pass / 0 fail in 122.7 s, log
`implementation/check-repro-meta-coverage-1792744285361-3715716.log`. The
suite has no `beforeEach`/`beforeAll` hooks; the unnamed timeout is
browser-suite (`storefront-evidence` ~12 s/case) contention inside the
parallel `framework:verify:core` stage, not a product assertion.

Rerun of the recorded command on the rejected head:
`check verify: 0
implementation/check-verify-1792744620861-3884034.log` — the whole
`framework:verify` (cheap + core stages) green, `framework:verify:core`
wall 296.5 s. No code changed; no repair was needed.

`akrogon verify` receipt on `4358f45b0` (post-rebase head):
`verify cheap: 0`
(`implementation/check-cheap-1792744665134-12799.log`),
`verify leaf 4358f45b0…: green`.
