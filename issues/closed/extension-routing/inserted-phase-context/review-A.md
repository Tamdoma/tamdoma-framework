# Review A: inserted-phase-context

Base: `8d50d8af8d27e16240fcf16a88d4fa98674499e4`
Reviewed head: `22389accf` (6 commits, worktree clean)
Debate: `no` — no positions/rebuttal artifacts to weigh.

## Acceptance criteria

- AC1 (inserted phase loads declared route): `inject-context.test.ts` "inserted extension phase resolves its declared route" selects `fixture-extension-proof`, whose `fixture-evidence-capture` now declares `route: fixture-final` (one-line fixture change per D7a). Asserts `verify/render-coverage` present, `verify/image-coverage` absent; `fixture-final` maps to render-coverage only in `test-verify/SKILL.md:70-72`. Red-on-base evidence recorded in report (single-file revert of inject-context.ts, "phase fixture-evidence-capture not found in blueprint"). Pass.
- AC2 (baseline unchanged): state fixture with `mode: blueprint`, no `selected_extension_ids` key; routed-phase test on `seo-planning`/`planning-local`; `handoff.route` override test (`crawl`) confirms precedence; old `:90`/`:118` tests moved to the fixture. One deviation: blueprint named `website/local-business-website`, not bare `local-business-website`. Recorded in report (N4): bare package-less names cannot resolve without an active workspace (`resolveBlueprint` returns null), so the locked no-workspace state shape requires the qualified name. The blueprint itself is the same file; AC intent (baseline phases and overrides resolve) is proven. Nit, not Fix.
- AC3 (failure modes): unknown phase names phase plus blueprint (subprocess); scope-less duplicates fail `ambiguous` and resolve with scope `a`/`b`; same name with different skills resolves by skill (`handoff-route.test.ts`, in-process, D8 — no real-repo duplicate fixture exists, plan's acknowledged limitation); missing state (`missing-state`), blueprint mismatch (names both), and non-blueprint mode (names `"direct"`) each fail with their reason. Pass.
- AC4 (root isolation): decoy subprocess test puts a same-named blueprint plus decoy extension under a temp `CLAUDE_PROJECT_DIR`/cwd inside `git init`; real inserted phase resolves via `{ repoRoot: scriptRoot }`. Pass.
- AC5 (one lookup): `handoff-route.ts` holds the only name/skill/scope matching; grep for `candidate.skill|scope|name` across scripts and infrastructure finds no second site; `findBlueprintFile`/`blueprintDirs`/`BlueprintPhase` deleted.
- AC6: `bun run hooks:typecheck` exit 0 (this seat); `bun run hooks:verify` exit 0 (1882 selftest pass / 0 fail, parity 17 pass, context-loading/mojibake/image-prop-wiring PASS, log `/tmp/review-a-verify.log`); `bun run contracts:verify` ok (pre-existing warnings only).

## Design/code notes

- `resolveHandoffPhaseDetailed` status mapping matches D2 tokens: non-blueprint mode, missing blueprint, missing state path, invalid selection via `formatInvalidSelection`, blueprint mismatch naming both, not-found naming phase plus blueprint (plus scope when scope filtered to zero), ambiguous naming count plus scope need. Wrapper maps all non-resolved to null; `resolveHandoffRouteEntries` byte-unchanged (regression pinned).
- `withRepoRootOverride` is sync-scoped (set env, reset both caches, read, restore in `finally`, reset again). `readEffectivePhaseSnapshot` is fully synchronous, so no async interleaving. `repoRoot()` honors `CLAUDE_PROJECT_DIR` (`repo-paths/index.ts:41-46`); `specPath` follows `TAMDOMA_TEST_SPEC_ROOT`/repo root independently, matching design constraint B.
- Callers of `resolveHandoffPhase`/`resolveHandoffRouteEntries` (context-embed, integration-write, parallel-execution, shared-promotion) keep identical null semantics — every old null branch maps to a non-resolved status and vice versa.
- `phase === undefined` vs `null`: a `phase: null` carrier lands in `not-found` with reason "no phase \"null\"", failing correctly with a slightly odd message. Nit-level wording, not a defect.
- No `harness/` imports added; checksums.json diff limited to the four touched hook-tree files plus the new test (inserted at tail, order-insensitive).

## Docs check

`handoff-schema.md:100` route-resolution order unchanged and still accurate (argv, handoff.route, blueprint+phase+scope, default). Failure sentence was already non-exhaustive. Fixture `extension.md` prose stays true with the added `route:`. No AREA.md files touched. No documented behavior changed.

## Findings

Fix: none.

Nit:
1. N1 — C2 fixture blueprint spelled `website/local-business-website` rather than literal bare `local-business-website` (N4, forced by resolver semantics; recorded in plan notes and report).
2. N2 — `phase: null` yields a `not-found` reason quoting `"null"` instead of the dedicated missing-phase reason (cosmetic).

Verdict: **ready**

## Merge pass (slot A)

- Lesson recorded: `learnings/LESSONS.md` + `history/2026-09-29-bare-blueprint-name-needs-workspace.md` (nit N1, bare blueprint names need an active workspace), left uncommitted for the operator.
- Worktree clean; no scoped outstanding changes to commit.
- Rebase: `origin/main` (`8d50d8af8`) is already an ancestor of `22389accf`; `git rebase origin/main` reported up to date, no conflicts, no head change. `AKROGON_BASE` still `8d50d8af8` post-refresh.
- Checks (all exit 0, this worktree, head `22389accf`):
  - `bun run hooks:parity` — 17 pass / 0 fail (`/tmp/merge-parity.log`)
  - `bun run contracts:verify` — ok, pre-existing warnings only (`/tmp/merge-contracts.log`)
  - `test_changed` with `AKROGON_BASE=8d50d8af8` — parity + contracts ok (`/tmp/merge-changed.log`)
  - `bun run hooks:selftest` — 1882 pass / 0 fail, 123 files (`/tmp/merge-selftest.log`)
- Advisory checks: none configured.
