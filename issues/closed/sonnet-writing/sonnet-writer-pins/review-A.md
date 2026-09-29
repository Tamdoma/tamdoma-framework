# Review A: sonnet-writer-pins (check.review)

Base: `12a6bd0a015a99cb0120af58116c50a1adb9de94` (= AKROGON_BASE)
Reviewed head: `6bbb050f241c90e8a279f14a6cc514ce620fac49` (4 lane commits, worktree clean)
Debate: `no` in state.yaml; no positions/rebuttal artifacts expected or present.

## Per-AC verification

- **AC1 — pass.** `git diff 12a6bd0..6bbb050 -- '.claude/skills/*/SKILL.md'` touches exactly the 6 named skills; only `model:` and `effort:` lines changed (write-draft-landing-copy: model only, already high). All 6 read `claude-sonnet-5-5` / `high`.
- **AC2 — pass.** `EFFORT_ORACLE` has 15 entries: 6 at `operator-2026-09-29`/S1-A/E1 Sonnet/high, 9 kept at `operator-2026-09-23` Opus. The 3 stale entries are deleted from both oracle and `OPERATOR_2026_09_23`. `OPERATOR_2026_09_29` frozen list = the same 6. New basis kind validates model+effort against the frozen list (`unknown-operator-basis`). `_template` untouched at Opus/medium; no `stale-oracle-entry` in live run. Effort checks remain gated on `context: fork`; all 6 moved skills are forked.
- **AC3 — pass.** T47 (moved pinned Opus → `model-mismatch`), T48 (unmoved pinned Sonnet → `model-mismatch`), T49 (moved at medium → `effort-mismatch`), T50 (oracle missing moved entry, tree pinned Opus/low → `effort-mismatch` + `non-medium-without-basis`). `operatorEntry` helper gained `model` (fixes latent missing-field type error); no other Opus fixtures touched — no pre-diff references to moved skills remain in the file.
- **AC4 — pass.** `SONNET_HIGH` = the 6; `EXPECTED_HIGH` = 5 (landing-copy removed); `EXPECTED_LOW` = 4; live asserts counts `{high:11, low:4, medium:63}`, the 6 Sonnet names, and Opus/medium on write-batch/write-satellite-batch/test-meta-tag-batch/slots 1-5. Regen test still asserts Opus/medium + byte-identical slots.
- **AC5 — pass, rerun.** `bun run hooks:typecheck` clean; `bun run hooks:verify` pass (selftest, parity 17/17, mojibake, image-prop-wiring); `bun run contracts:verify` → `contracts: ok` (only pre-existing test-audit-backlink-portfolio subroutine warnings). `bun run test:satellite-network-blueprint` → `PASS v2-skill-pins: drifted=` plus all other lines. Targeted suite: 71 pass / 0 fail across the 3 changed test files.
- **AC6 — pass, evidence inspected.** `/tmp/sonnet-writer-pins-trace/6bbb050-20260929T123711Z/trace-receipt.json`: `source_revision` = head, 8 sessions, `declared_pins` = write-content Sonnet/high + write-batch Opus/medium sourced from consumer SKILL.md files. Checker output `/tmp/sonnet-writer-pins-checker.log` = `{"pass":true,"failure":null}` exit 0. Overlap recorded as empty interval (sequential) and accepted per D8.

## Surface checks

- D7 mapping mirrors pretool-skill: slot dispatch → handoff's `skill` (write-batch), direct → own pin; `slot-worker-mismatch` (handoff must name write-batch) kept. Expected pins come only from committed consumer skill files, never transcripts.
- D8: serial slot loop, `release-session-lease.ts` invoked before each slot session, finalize, and repair (7 releases logged); shipped script exists; no hooks/lease disabled.
- Checker header updated for per-dispatch pins; no other doc page describes pinned_tier or no-slot-overlap (only closed-issue history, correctly untouched). Blueprint doc line added per checklist 8. `parallel_max: 5` remaining is consumer manifest content, not trace concurrency — fine.
- `validateV2SkillPins` (D6): write-satellite-content expects `model: claude-sonnet-5-5|effort: high`; other 8 keep base-drift compare.
- No AREA.md in the diff; index pointers unaffected. No `issues/` files on the branch.
- Edge reviewed: `dispatchWorkerSkill` matches `handoff_path` by `endsWith` suffix; consequence-free here (every slot handoff resolves to write-batch; ambiguous suffix match would pick the same skill). Not a defect.

## Reusable lesson recorded

`learnings/` in the registered checkout: bare consumer checkouts need `bun install` before gate scripts run (third-party imports like `js-yaml` fail at the clean gate). One line in `LESSONS.md` + `history/2026-09-29-bare-consumer-missing-deps.md`. Left uncommitted for the operator.

## Verdict

`ready`. No Fix findings. No Nits.

## Merge pass (slot A)

- Rebase 1: `12a6bd0..6bbb050` onto `origin/main@8d50d8a` clean → `7014cff15`. Checks: parity 17/17, contracts ok, selftest 1872/0 fail. Push rejected non-ff (remote advanced to `22389accf`, extension-routing leaf).
- Rebase 2: onto `origin/main@22389accf` clean → `6a6903505`. AKROGON_BASE refreshed to `22389accf93e0eb7e13b299354d411426763f65f`. Checks: `hooks:parity` 17/17, `contracts:verify` ok (pre-existing warnings only), `test:satellite-network-blueprint` `v2-skill-pins` PASS at new base.
- Push: `22389accf..6a6903505 HEAD -> main` fast-forward, confirmed.
