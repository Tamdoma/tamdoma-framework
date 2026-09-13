# Sub-brief 2: force-reset allowlist, teardown deployer wiring, docs

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/republish-route` — edit only here. Depends on brief-1 (the `admin-satellite-republish` skill exists).

## 1. Goal

Implement plan.md D5–D7: reconcile the force-reset allowlist, point the teardown deployer at `dev-cf-pages-deploy/scripts/deploy-core.ts` with the env var demoted to an optional fixture seam, and update the runbook / help / index / coverage docs.

## 2. Acceptance criteria

1. `allowedForceResetPhases` in `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` no longer contains `per-site-domain-purchase` or `per-site-deploy`; the `canForceResetSiteState` + `handed_off` guards are unchanged.
2. `teardown-core.ts`: new `const defaultDeployerEntryPoint = path.join(repoRoot, ".claude", "skills", "dev-cf-pages-deploy", "scripts", "deploy-core.ts")` beside `defaultBrowserCoreEntryPoint` (~:260); both `requiredEntryPoint("TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT")` call sites (:732, :874) become `path.resolve(process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT ?? defaultDeployerEntryPoint)` — the browser-core pattern at :708. `requiredEntryPoint` stays for the other three connectors.
3. `run-fixtures.ts`: the "missing stage 1 deployer override" case (:226-246) becomes a default-entrypoint proof — delete `TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT`, run stage_1, expect `CONNECTOR_FAILED` whose `TeardownHalt.context.entrypoint` ends with `dev-cf-pages-deploy/scripts/deploy-core.ts`, and assert the ledger reached `stage_1_running` (failure now happens at connector invocation, not preflight). All other cases unchanged — the env var stays set for the suite as the mock seam.
4. `subroutines/connectors/deploy-link-removed.md`: the `deployer_entrypoint` input row reads as the resolved `deploy-core.ts` default (e.g. `Peer deploy script; defaults to dev-cf-pages-deploy/scripts/deploy-core.ts, env override for fixtures.`).
5. `runbook.md`: Commands table gains `| \`/satellite-republish\` | republish | Site live, \`--confirm\` | \`current_state: built\`, republish phase-log event |` after the mark-handoff row; the Resume And Force Reset section gains one sentence: live sites return to `built` through `/satellite-republish`, not force-reset.
6. `admin-satellite-help/SKILL.md` command list gains `- \`/satellite-republish\`` (alphabetical, after publish-cadence).
7. `docs/reference-index.md` :5 skill count `70` → `71`.
8. `bun run hooks:verify-libraries` regenerates `.claude/hooks/tests/context-loading-coverage.md` including an `admin-satellite-republish` `no_libraries` row; commit the regenerated file.
9. `force-reset.test.ts` gains a `SATELLITE_FORCE_RESET_PHASE_UNKNOWN` case for `per-site-deploy` in the existing refusal test.

## 3. Read-first

- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` :6-18 — the allowlist.
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` :255-265, :338-350, :705-710, :730-736, :870-878 — entrypoint resolution sites.
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` :130-145 (env setup), :226-246 (case to rewrite).
- `.claude/skills/admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md` — doc row.
- `.claude/workspaces/seo/satellite-network/runbook.md` :55-65, :96-100.
- `.claude/skills/admin-satellite-help/SKILL.md` — command list.
- `.claude/hooks/tests/force-reset.test.ts` — refusal test to extend.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Files: `force-reset.ts` (two allowlist lines), `teardown-core.ts` (one const + two call sites), `run-fixtures.ts` (one case), `deploy-link-removed.md` (one row), `runbook.md` (one row + one sentence), `admin-satellite-help/SKILL.md` (one bullet), `docs/reference-index.md` (one number), `force-reset.test.ts` (one assertion), `context-loading-coverage.md` (regenerated).

`TeardownHalt` exposes `.code` and `.context` — the rewritten case reads `error.context.entrypoint` (see `expectHalt` and the `CONNECTOR_FAILED` construction at teardown-core.ts :315-330).

## 5. Do-not, reasons and exceptions

- Do not remove `requiredEntryPoint` or the other three connector env vars — their peer leaves are still pending; only the deployer placeholder is resolved.
- Do not delete the `TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT` env read — it is the fixture seam; without it every stage-1/abort test would spawn the real `deploy-core.ts`, which does not implement the link-removal handoff modes (plan's open limitation).
- Do not implement link-removal modes in `deploy-core.ts` — out of scope.
- Do not touch `liveVerify`'s browser-core resolution — already the target pattern.
- Do not write anything under `issues/` in the worktree.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from B authorizing that change.

Restated: the exclusions keep the diff inside owned scope and keep the fixture suite green; the only exception is a revised brief from B.

## 6. Ordered steps

1. `force-reset.ts` allowlist + `force-reset.test.ts` new refusal case; run `bun test ./.claude/hooks/tests/force-reset.test.ts` — green.
2. `teardown-core.ts` const + call sites; `deploy-link-removed.md` row.
3. `run-fixtures.ts` rewritten case; run `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — all pass.
4. `runbook.md`, `admin-satellite-help/SKILL.md`, `docs/reference-index.md` edits.
5. `bun run hooks:verify-libraries` — regenerates coverage file.
6. `bun run hooks:typecheck` — clean for touched files.

Advisory size: ~9 files, under 35 turns.

## 7. Commands

`AKROGON_BASE=3f9dc807d0169a5d8935e3ebb640a45f71e66833` then `bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Criteria 1–9 verified; teardown fixture suite green; commands in section 7 pass; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
