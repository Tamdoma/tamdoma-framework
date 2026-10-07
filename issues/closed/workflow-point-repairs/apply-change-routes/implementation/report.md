# Implementation report: apply-change-routes

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Head: `510fdea6e` (13 commits on `apply-change-routes`)

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `2f6db3598` | `.claude/skills/design-create-compositions/SKILL.md`, `write-content/SKILL.md`, `dev-build-astro/SKILL.md` | D1: `targeted` route key → `apply-change` in compositions/write-content (single entry `targeted/apply-change`); `targeted:` block deleted from dev-build-astro. Subroutine IDs/files untouched. |
| `041e3637f` | `delegation.md`, `domain-routing.md`, `admin-design-mini-blueprint/kit/quickref.md` | D4: callers migrated to `route: apply-change`; quickref `:20` (design-create-mockup) intentionally kept — that skill retains its `targeted` route (out of scope). |
| `6d6984dac` | `.claude/hooks/tests/fixtures/apply-change-routes/` (5 files) | U3 fixtures: composition-maps dir (target prop = `variant` on `comp-section-service-area-grid`) and writing dir (target = first paragraph of `drain-cleaning.md`). |
| `c9eafe11e` | `lib/apply-change-diff.ts`, `run-apply-change-proof.ts`, `check-apply-change-proof.ts` | D5/D6: diff helper (exactly-one-file + prop/paragraph-scoped asserts), trusted-consumer live runner (`launchSkillSession`, `skipPermissions:false`, sonnet-5-5), evidence checker with `--record`. |
| `f8f0452fe` | `.claude/hooks/tests/apply-change-routes.test.ts`, `inject-context.test.ts` | Blocking leaf test: route entries, effective-manifest required keys, `phase-route-unknown` on `targeted`, five repair-kind dispatch cases, `batch-missing-read` refusal, recordings replay; two stale `targeted` route assertions updated. `Test-Change` trailer on commit. |
| `fceef4279` | `run-apply-change-proof.ts` | Re-stage fixtures in `runCase` when a sibling proof's consumer rebuild wiped staging (observed live). |
| `cedd734bc` | `run-apply-change-proof.ts` | Pass repo-relative handoff arg — the pretool hook resolves leading-slash args under `repoRoot()`, so an OS-absolute path never resolves. |
| `6fad8aa58` | `run-apply-change-proof.ts` | `outputs.deliverable_dir` required for `output-type: artifact` skills; release the consumer's orchestration lease before each case (prior session still held it). |
| `db3060f71` | `check-apply-change-proof.ts`, `apply-change-routes.test.ts`, `fixtures/.../recordings/` | Recorded handoffs name consumer-relative `.temp/apply-change-proof/` paths; validator resolves against the checkout, so replay mounts committed fixtures there idempotently. |
| `486dcc489`..`9cc1ac7bc` | (B repair) `check-apply-change-proof.ts`, tests, recordings `worker.log.md`, `checksums.json` | B-F2 require retained worker logs; B-F3 require both named cases; A-F1 surgical checksum refresh. |
| `24f348e0f` | `run-apply-change-proof.ts`, `check-apply-change-proof.ts`, `apply-change-proof.test.ts`, `apply-change-routes.test.ts` | B-F1: worker model comes from the skill's frontmatter `model:` (opus for design-create-compositions), not parent argv — the first recording's `model` field overstated the child. Runner now rewrites the consumer copy's model line to the pin, archives `child-transcript.jsonl`, records `child_models`; checker fails on any other child model; replay asserts `meta.child_models` and transcript models equal `meta.model`. |
| `61322580e` | `fixtures/.../recordings/` | Regenerated recordings at leaf `24f348e0f`: sessions `e5451fbf`/`8a2886b2`, both children on `claude-sonnet-5-5`. |
| `510fdea6e` | `checksums.json` | Surgical refresh of the two edited test entries. |

## Commands run

- `AKROGON_BASE=09f8b804… bun run hooks:parity` — 17 pass, 0 fail (after each wave).
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` only).
- `bun test --isolate .claude/hooks/tests/apply-change-routes.test.ts .claude/hooks/tests/inject-context.test.ts` — 50 pass, 0 fail.
- `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` — 294 pass, 0 fail.
- `bun .claude/workflow/scripts/run-apply-change-proof.ts --case all --evidence-dir .temp/apply-change-proof/evidence` — live runs, wall 27.7s (compositions) and 19.8s (write-content); model `claude-sonnet-5-5`, `skipPermissions:false`, consumer `.temp/proof-34b/consumer` rebuilt from leaf `6fad8aa5`.
- `bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir .temp/apply-change-proof/evidence --record` — PASS both cases, recordings committed.
- `git grep` route checks — no `targeted:` key in the three skills; no caller names `route: targeted` for them (one `route: targeted` remains in `admin-design-mini-blueprint/kit/quickref.md:20` targeting `design-create-mockup`, whose route still exists).

## Done-criteria evidence

1. `apply-change` handoffs validate with only their own inputs (`composition_maps_path`/`content_path`/`output_path`+`project_name`); `route: targeted` → `phase-route-unknown` + injector non-zero. Test cases pass; red before W1 commits.
2. All five repair kinds resolve through typed batch `repairs:` maps (`missing_slots`, `missing_fields`, `failing_checks`, `missing_sections`, `violations`); missing `spec_path` → `batch-missing-read` naming the key.
3. Grep-clean route maps + callers; `hooks:parity` 17/0, `contracts:verify` ok.
4. `recordings/compositions/`: session `e5451fbf`, 2026-10-07T13:37Z, leaf `24f348e0f`; `meta.model` and `meta.child_models` both `claude-sonnet-5-5`, verified from the archived `child-transcript.jsonl`; diff = `custom/homepage.json` only, `sections[1].variant` `base`→`alt`.
5. `recordings/write-content/`: session `8a2886b2`, same pin; child `claude-sonnet-5-5` from its archived transcript; diff = `drain-cleaning.md` only, first paragraph rewritten per objective.
6. Replay test replays both recordings: recorded handoff validates, diff touches only named target, worker log retained, and every assistant entry in the archived child transcript reports the pinned model. Green above (17 tests incl. `apply-change-proof.test.ts`).

## Known limitations

- Consumer path `.temp/proof-34b/consumer` is shared with other leaf proof drivers; `runCase` re-stages wiped fixtures but a mid-session rebuild can still orphan a launch (observed once, `missing posttool capture`). Rerun is the recovery.
- The leaf test's recordings case hard-fails when `recordings/` is absent — intentional (required artifact).
- `merge_checks` (`framework:verify`) not run — merge-only per protocol.

## Unverified criteria

None.

## check.fix round 2 (merge-check failure disposition)

B's merge attempt on `ba61df71d` saw `bun run framework:verify` exit 1: the nested `hooks:selftest` showed 47 fails, every one a 5,000ms bun:test per-test timeout on tests that spawn `bun` subprocesses (inject-context CLI cases, apply-change-routes injector cases, apply-change-proof checker cases). Standalone runs were green before and after (2,239 pass).

Disposition on `ba61df71d` (A, check.fix): reran the exact configured wrapper `bun run framework:verify` end to end — `verify:fast` green including the full nested selftest, `verify:core` Done in 1876.45s, zero `(fail)` lines, no `exited with code` error. Log: `implementation/checkfix-A-framework-verify.log`. The merge-time failure was load-driven spawn starvation against bun:test's default 5000ms timeout, not a leaf defect; machine load ~5.7 with parallel leaf/merge activity during B's run. No code, assertion, or timeout changed for this disposition. `hooks:parity` 17/0, `contracts:verify` ok, leaf tests 54/0 reconfirmed on `ba61df71d`.
