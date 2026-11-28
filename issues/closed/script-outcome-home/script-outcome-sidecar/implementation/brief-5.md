# Repair brief F1 — stamp the generated smoke bring_up handoff id

## Goal
The generated smoke bring_up handoff in `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` `runSmokeHandoff` (the `writeJsonAtomic` around line 572-584) carries no `id`. The deploy outcome writer needs it: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `writeFailure`/`writeDone` pass `handoff.id` to `writeLogFacts`, which refuses when it is undefined. Consequence today: a guarded_smoke bring-up crash-loops — on a failure the INVALID_CONFIG (or any) halt is masked by `UnresolvedLogFacts: handoff_id is missing` and no outcome is readable. The reproduction red test already exists and fails: `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` "the generated smoke bring_up handoff records its outcome through the deploy writer".

## Scope
- Edit ONLY `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: stamp `id` on the bring-up handoff object as `${handoff.id}:bring-up` — mirror the prep derivation two lines above (`writePrepHandoff(..., true, handoff.id)` which internally appends `:prep`). The bring-up object is inline; add `id: \`${handoff.id}:bring-up\`` to it. Check how handoff.id is available in scope; if the smoke handoff itself lacks an id in some path, read the actual object being parsed (the smoke handoff input) — follow the exact pattern the prep line uses.
- No other file. Do not edit the test. Do not touch generated contracts or docs.

## Red proof
`timeout 200 bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts -t "generated smoke bring_up handoff records"` currently fails with `UnresolvedLogFacts: handoff_id is missing` in place of the expected `DeployHalt INVALID_CONFIG`. Evidence: implementation/check-checkfix-repro-red-1795656394770-2676310.log

## Green bar
1. The reproduction test passes (INVALID_CONFIG rejection + FAILED outcome + HALT body).
2. Full file green: `timeout 300 bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — all pass.
3. `bun run skills:typecheck` green.

## Rules
- Workers never edit tests. The red test defines the contract.
- No `git stash`. One commit at the end.
- Test edits forbidden; if the test is wrong, return mismatch instead.

## Report
Write `implementation/worker-f1-report.md` under the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/` with: what changed, exact diff hunks, test results (counts), commit hash.
