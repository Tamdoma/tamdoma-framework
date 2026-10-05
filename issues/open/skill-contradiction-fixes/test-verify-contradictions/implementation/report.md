# Implementation report — test-verify-contradictions

Base: `e612d10ee` · Head: `ed88716f3` · Debate: off (plan synthesized directly).

## Scan record

Full record: `implementation/scan.md`. Surface scanned: `SKILL.md`, all 15 `subroutines/verify/*.md`, `schemas/redirect-coverage-report.schema.json`, `kit/fixtures/**/case.json` (19 dirs), comments in `scripts/*.{ts,js}` and `test/*.ts`; cross-checked against `verify-spec-contracts.ts`, `gate-repairs.ts`, `operator-invariants.ts`, `verify-h1-meta-content.js`, validators and fixture runners.

Counts: 8 true (3 in-skill, 5 seed), 7 look-alike, 1 unsure. Note: plan said 16 spec files; the directory holds 15 — count slip flagged, not a surface change. No stale-fact or wrong-by-math candidates found.

## Rows

| Row | Sides (file:line) | Class | Decision | Basis | Commit |
|---|---|---|---|---|---|
| R1 | `previous_phase_handoff_path` optional (SKILL.md:26-27, :162) vs required in 6 subroutine manifests (`*/verify/*.md:9`) | true | side B (required) wins | evidence: `validate-handoff-schema.ts:886-888,1197-1210` enforces required; pin test :4600-4606; stale-debt set :1664-1675 already catalogued the six entries as skill-side debt | `5538cbc47` + `8952ec54f` (stale allowlist drop) |
| R2 | `HALT: INV_UNSUPPORTED_RECIPE_KIND` (invariant-adherence.md:43) vs `FAIL` (:49 + corpus case) | true | side B (FAIL) wins | evidence: `unsupported-recipe/case.json` expects FAIL; runner returns FAIL green; fixture protocol has no halt verdict | `6b7852b50`; repair `7f88cd64e` (regression), `ed88716f3` (citation) |
| R3 | "fail the verification" on `SANCTIONS_REGISTER_INVALID` (SKILL.md:189) vs epilogue halt verdict (SKILL.md:233) | true | side B (halt) wins | policy: epilogue names the code a halt trigger; `gate-repairs.ts` treats halt as no-write. Second agent accepted judge's pick | `4aec184e3` (`k4-policy:`) |
| S1-S5 | side outside skill (see scan.md) | true | seed candidates — no file changed | recorded only | — |
| L1-L7 | see scan.md | look-alike | no change | — | — |
| U1 | undeclared optional image inputs | unsure | no change | — | — |

## Adjudication

`implementation/blind-rows.md` (sides only) → judge picks A/A/B → second agent (`implementation/adjudication.md`) rejected R1/R2 with typed reason `breaks a named reader` and accepted R3. Judge blind score on evidenced rows: 0/2 agree (R1 and R2). Agreement across all three rows, including policy row R3: 1/3. All three agents were separate subagents; judge read no evidence column.

## K4 two-direction proof (R1 touched a test file)

- Old test on new text: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` at `6b7852b50` (before the allowlist edit) → FAIL, "Stale KNOWN_REQUIRED_OPTIONAL_CONFLICTS entries" listing the six test-verify rows.
- New test on old text: SKILL.md restored to base → same test FAILs with the six rows now "unlisted" defects. Restored to head → 294 pass, 0 fail.
- Count check: the allowlist lost 6 stale entries; test cases and assertions unchanged; no fixture touched.
- R2 needed no test-file change: corpus and runner already behaved per side B; `spec-contracts.test.ts:146` pins the `must hard-fail` anchor, which the diff keeps.

## Commands run

| Command | Base (e612d10ee) | Head (8952ec54f) | Wall time |
|---|---|---|---|
| `bun run hooks:parity` | pass | pass | ~1s |
| `bun run contracts:verify` | pass | pass | ~1s |
| `bun run hooks:selftest` | pass | pass (2196 tests, after allowlist fix) | ~118s ×3 runs |
| `bun run test:invariant-adherence` | pass | pass (7) | <1s |
| `bun run test:proper-noun-consistency` | pass | pass (8) | <1s |
| `bun run test:redirect-continuity` | pass | pass (tsc + 26) | ~1s |
| `bun run test:report-coverage` | pass | pass | <1s |
| `bun run test:verify-spec-contracts` | pass | pass | <1s |
| `bun run test:meta-content-coverage` | pass | pass (30) | <1s |

Logs: `implementation/base-logs/`, `implementation/head-logs/`. Workers also ran `bun run test:changed` (19 leaf scripts, all pass) per wave.

## Changed files

- `.claude/skills/test-verify/SKILL.md` — R1: `previous_phase_handoff_path` moved to `inputs.required`, Step 0 item 5 drops "when present"; R3: Step 3 states the halt verdict for `SANCTIONS_REGISTER_INVALID`.
- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` — R2: unsupported recipe kind now `FAIL:`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — removed 6 stale `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entries (the only file outside the skill; R1's test had to change per the K4 proof).

## Done-criteria status

1. Scan record held — `implementation/scan.md` + `adjudication.md` + this report. Proven by presence and row format (manual shape check).
2. Every true row fixed in its own commit naming the row — commits `5538cbc47`, `8952ec54f`, `6b7852b50`, `4aec184e3`. Post-fix grep: no losing-side occurrence remains in the skill ("when present" gone from Step 0; `HALT: INV_UNSUPPORTED` absent from the skill; "fail the verification" gone).
3. Look-alike/unsure rows changed nothing — `git diff --stat` touches only the three files named by R1/R2/R3; S1-S5 recorded as seeds above.

## Known limitations / gaps

- U1 unsure row (undeclared optional image inputs) left unchanged; whether manifests must declare every runner-read key is a schema-design question, recorded for review.
- Empty `purpose`/`use when` cells in the SKILL.md subroutine catalog are a descriptive gap, not a contradiction; noted, not rowed.
- Judge blind score 0/2 on evidenced rows (1/3 across all rows) — the judge's smallest-change reasoning inverted both evidenced rejects; recorded per design (a low judge score is a gap, not a veto).
- Seed candidates S1-S5 await their own leaves (sides live in dev-build-astro, _shared boilerplate, blueprint, _shared library).
- `node_modules` was absent at base; `bun install` run first per the 2026-10-05 lesson.

## Review repair — R2 / F1 — 2026-10-05

Both reviews found the runner's surviving `HALT: INV_UNSUPPORTED_RECIPE_KIND` citation. Commit `7f88cd64e` adds a new corpus case based on the existing unsupported-recipe fixture, requiring the full fixed reference `FAIL: INV_UNSUPPORTED_RECIPE_KIND: custom-runner`. `bun run test:invariant-adherence` at that commit exited 1: 7 passed, 1 failed; expected `FAIL FAIL: INV_UNSUPPORTED_RECIPE_KIND: custom-runner`, got `FAIL: HALT: INV_UNSUPPORTED_RECIPE_KIND: custom-runner`. Commit `ed88716f3` changes the citation prefix to FAIL. The same command then exited 0: 8 passed, 0 failed.

No existing test, fixture, expectation, assertion or pinned error code changed. Corpus cases increased from 7 to 8. The old/new expectation replacement proof therefore does not apply to an existing test edit; the new regression itself supplies fail-before/pass-after evidence. The R1 two-direction proof remains unchanged.

Repair scope: one runner line and one new fixture, both inside the skill and belonging to R2. No look-alike, unsure or seed row changed. The skill description remains byte-identical to base. A full skill scan confirms no `HALT: INV_UNSUPPORTED` occurrence remains; R1's conditional Step 0 extraction and R3's `fail the verification` losing phrases are also absent. Earlier Changed files and Commands run sections describe the implementation before this repair. Final repair verification is recorded in review-B.md.

N1 correction: R3 is policy, so it does not enter the evidenced-row calibration denominator. The judge scored 0/2 on R1/R2 and agreed on policy row R3. Historical adjudication.md records 1/3 across all three rows. This correction changes no row decision.

Final repair checks at `ed88716f3`: all nine plan commands and all configured checks exited 0. Invariant corpus: 8 passed, 0 failed. Selftest: 2196 passed, 0 failed. Exact commands, statuses and log paths are in review-B.md's dated check.repair entry.

## check.fix (2026-10-05)

B's merge pass hit a red `test:cf-workers-deploy` (`join prep refuses an emdash hub when a protected live-built route is dropped`, `fetch: read ECONNRESET` on a local fixture server) during `framework:verify`. The leaf diff (markdown + fixture + one hooks-test allowlist) has no plausible cause.

A's check.fix base-run disposition at `AKROGON_BASE=33d21cb7b` (post-rebase base):
- Detached base worktree + `bun install`, ran `bun run test:cf-workers-deploy` — **346 pass, 0 fail** (328.9s). Log: `implementation/baserun/test-cf-workers-deploy-base.log`.
- Head rerun in the leaf worktree — **346 pass, 0 fail** (328.6s). Log: `implementation/baserun/test-cf-workers-deploy-head-rerun.log`.
- Conclusion: transient ECONNRESET under concurrent `framework:verify` load from sibling leaves (5 parallel runs observed), not a defect. Base worktree removed.
