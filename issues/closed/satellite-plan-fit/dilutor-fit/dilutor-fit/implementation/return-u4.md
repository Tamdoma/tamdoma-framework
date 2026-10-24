# Return U4: replay/driver self-seeding + topic_cluster brief field

Commit: `76a2f0ff5` (detached worktree `/home/ivan/.akrogon/worktrees/framework/dilutor-fit-u4`, one commit, no co-author)

## Changed files and reasons

1. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
   - New exported `execDilutorFit(ctx)`: seeds `00-network/dilutor-eligibility.json` all-eligible through the real producer pieces (`boundFitInput` + `buildEligibilityFile` + `writeJsonFile` from `skills/arch-discover-providers/scripts/dilutor-fit.ts` and `skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`, imported by absolute `join(REPO, ...)` like every other dynamic import in the file). Judgments = every planned page eligible for every frozen citation URL. Timestamp `FROZEN`.
   - `execNetworkPlan` awaits `execDilutorFit(ctx)` before `runPlan`, so `fixture-ctx.ts`, `chrome-copy-e2e-run.ts`, `site-nav-e2e-run.ts`, `prepare-briefs-live-plan.test.ts` and the negative suite keep working unchanged.
   - Step table: `network-plan` writes gained `NET + '/00-network/dilutor-eligibility.json'`; new step `dilutor-fit-assert` (kind `script`, mode `real`, immediately after `network-plan`) asserts the artifact exists (`ELIGIBILITY_MISSING`) and validates it via `loadDilutorEligibility` (schema + shape), `reads` the artifact, `writes: []`.
2. `.claude/workflow/scripts/run-satellite-update-replay.ts`
   - New `seedEligibilityWhenAbsent(paths)`; called in `stageFirstBuild` after the research session phase and before `runScript(ctx, PLAN_SCRIPT, ...)`. Guarded on `fs.existsSync`, so a judgment the research session recorded is never overwritten. Ledger path `paths.ledgerPath`. The second `runScript(PLAN_SCRIPT)` region (line ~1721, cycle run) is untouched.
3. `.claude/workflow/scripts/run-satellite-live-replay.ts`
   - Same `seedEligibilityWhenAbsent(paths)` (ledger `join(paths.controlRoot, 'ledger.json')`, this `ConsumerPaths` has no `ledgerPath`), called in `printPlan` between `buildResearchOutputs`/`runInit` and `runPlan`. Guarded on existence. `printPlan` became `async Promise<void>` and its one call site awaits it.
4. `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topic_cluster.md`
   - `dilutor_link_count: 2-4` → `dilutor_link_count: the length of the brief's \`dilutors[]\` array`. (The brief named `prep/page-kind-topic_cluster.md`; the file lives at `subroutines/targeted/page-kind-topic_cluster.md`, which is the path the locked test reads.)
5. `.claude/skills/arch-plan-satellite-network/SKILL.md`
   - Not skipped: that file documents inputs (`inputs.required.artifact_root` lists 00-network contents). One clause added to the Output paragraph: `plan` "reads the research fit judgment at `00-network/dilutor-eligibility.json`, which a fresh plan cannot run without."

## Tests run

- `akrogon run-check --name brief-fields -- bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` → 4 pass, 0 fail. Criterion 7 test (topic_cluster) green.
  `check brief-fields: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-brief-fields-1792344434045-583485.log`
- `akrogon run-check --name fixture-unit -- bun test ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` → 1 pass, 0 fail.
  `check fixture-unit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-fixture-unit-1792344436152-586305.log`
- `akrogon run-check --name fixture-network -- bun run test:satellite-fixture-network` → full 19-step chain, both runs `ok`, determinism 364 files compared / 0 mismatches, plus CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS all PASS. `dilutor-fit-assert` row: `"detail": "eligibility 93 pages, binding ad847515aa05"`. Negative suite still names the expected step for each injected fault.
  `check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-fixture-network-1792344443386-587532.log`
- `akrogon run-check --name prep-live-plan -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` → 2 pass, 0 fail (another caller of `execNetworkPlan`).
  `check prep-live-plan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-prep-live-plan-1792344474120-632307.log`
- `akrogon run-check --name replay-cases -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts ./.claude/hooks/tests/satellite-replay-consumer.test.ts` → 15 pass, 0 fail.
  `check replay-cases: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-replay-cases-1792344464338-618772.log`
- `akrogon run-check --name typecheck -- bun run hooks:typecheck` → exit 0. First run caught `paths.ledgerPath` on the live replay's `ConsumerPaths`; fixed to `join(paths.controlRoot, 'ledger.json')`, then green.
  `check typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-typecheck-1792344462095-609444.log`

## Known limitations

- The two replay seeds were not executed end to end: both need a materialized consumer (`git archive HEAD` + `bun install`) and a live/replay session, which the brief excludes (`no live runs`). Evidence for them is `hooks:typecheck` plus the identical body proven by `test:satellite-fixture-network`.
- The seed bodies are duplicated three times, per the brief's per-site shape (import specifier differs: `join(REPO, ...)` in the fixture driver, `../../skills/...` in the replays). No shared helper added — it would have been a new file outside the owned set.
- `00-network/dilutor-eligibility.json` is intentionally excluded from the fixture determinism compare (`D13_PREFIXES`); the file is deterministic anyway (`FROZEN` timestamp), and widening the compare was out of scope.
- The update replay stamps `new Date().toISOString()` (its plan run carries no `--now`); the live replay's `printPlan` stamps its fixed `2026-05-10T00:00:00.000Z`. Neither value is part of any compared hash.

## Unverified criteria

- None from section 2. Item 5 was not skipped; see changed file 5.
- `network-plan.ts` still does not consume the artifact at this HEAD (no `dilutor-eligibility` read there), so the seed currently writes an artifact the plan ignores. That wiring is another unit's scope and was left alone as instructed.
