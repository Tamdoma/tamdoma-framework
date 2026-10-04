# Brief 5 — U3: write suite (content, publish-cadence, link-plan)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u3`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree before any test run.

## 1. Goal

Judge every tracked test file under `.claude/skills/write-satellite-content/test/**`, `.claude/skills/write-satellite-publish-cadence/test/**`, `.claude/skills/write-network-link-plan/test/**` (plan D1–D5) plus the `verify:core` step `test:content-prep-live-plan`. Only `prepare-briefs-live-plan.test.ts` is wired today — every other `keep` verdict names the `test:<name>` script U7 adds.

## 2. Acceptance criteria

1. Verdict row per file in `implementation/verdicts-u3.md`, including harness files (`fixture.ts`, `live.ts`, `run-fixture.ts`, `test/fixture/*`, `test/fixtures/**`).
2. Red-at-base files carry explicit verdicts with evidence: `write-satellite-content/test/phase-close.test.ts` (3 fail), `readable-outbound-links-e2e.test.ts` (1 fail).
3. `write-network-link-plan/test/live.ts` stays operator-run (needs `WRITE_NETWORK_LINK_PLAN_LIVE=1`, Chrome, WebSearch quota) — verdict row states that and whether `fixture.ts` should be wired (it guards the deterministic link-plan contracts and currently has no gate).
4. Every `keep` row's file exits 0 solo (except `live.ts`, recorded operator-run); every removed/replaced/advisory row records the surviving test + seeded break.
5. `write-network-link-plan/test/README.md` updated if `fixture.ts` becomes wired (its "run fixture mode" instructions).

## 3. Read-first

- `.claude/skills/write-network-link-plan/test/{fixture.ts,live.ts,fixture/http-server.ts,fixture/normalize-artifact.ts,README.md}`
- `.claude/skills/write-satellite-content/test/` (18 files; `prepare-briefs-live-plan.test.ts` is the wired one)
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` + `test/fixtures/satellite-network/drip-cadence-fixture/`
- Each skill's `SKILL.md` for the guarantee surface
- akrogon `skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Scope (owns): the three `test/` trees, `verify:core` step `test:content-prep-live-plan`, and script `write-satellite-publish-cadence/test/run-fixture.ts`'s wiring question (`test:…` script name for U7).

Verdict rules: keep = broken real guarantee caught; repair brittle wiring cheapest. merge/replace = surviving/replacement proof named + landing first. advisory = named consumer. delete = no guarantee. open = missing evidence, runs unchanged. Slow/old/red/snapshot never reasons. Expected answers never from code under test. Exact-output blocks only for named contract/consumer (byte-exact page bodies are usually meaning assertions unless a renderer contract is named).

Fragment: `<leaf>/implementation/verdicts-u3.md`, rows `| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json` — U7 owns it; report script names in the fragment.
- Do not change production `scripts/`/`data/` files — test-side repairs only.
- Do not wire `live.ts` into any gate — it is operator-run by design.
- Conflicts: return a mismatch with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Baseline every file solo (`bun test ./<file>`; runners via `bun <path>`).
2. Judge write-satellite-content files; resolve `phase-close`/`readable-outbound-links` reds with evidence.
3. Judge publish-cadence `run-fixture.ts` + fixture tree; decide wiring name.
4. Judge link-plan `fixture.ts`/`live.ts`; decide `fixture.ts` wiring (`test:network-link-plan` candidate).
5. Update `write-network-link-plan/test/README.md` if wiring changes instructions; rerun touched files; write fragment + report lines.

Size: ~23 files; under ~70 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Fragment complete; return commit ID (or `none` if verdict-only) and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
