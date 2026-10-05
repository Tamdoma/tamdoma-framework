# context-acceptance implementation report

## Outcome

All done-criteria pass on lane HEAD `614f91b4e` (37 commits over base `63829b3`).

## Units landed

- U1 `8c002fef7`: `SkillLaunch.skipPermissions?: boolean` (default true); `false` omits the skip flag, adds `--allowedTools Skill`. Exported `buildArgv()` + argv test.
- U2 `bad1de6e9`: `run-context-acceptance.ts` driver + `lib/context-acceptance-consumer.ts` (git archive + rewriteInjectors + frozen bun install; read-only trust check) + scratch fixtures.
- U3 `0bf1055d4`: `check-context-acceptance.ts` (argv contract, verdict re-derivation, per-case extras, `--record` export).
- U4 `c05350064`: `context-delivery-recordings.test.ts` replaying committed recordings in the spine.
- U5: six scripted cases green on 2.1.289; near-limit + page-failure green on 2.1.280 (scratch npm install).
- U6 `39631425e` onward: four hand runs green (heaviest route, regrouped batch slot, combined session, fresh site).

## Verification evidence

- `.temp/context-acceptance/38af4c4/` — 10/10 cases PASS, `check-context-acceptance.ts` exit 0, `SUMMARY.md` per-case table.
- `.temp/context-acceptance/4a26624/` — 2.1.280 floor cases PASS.
- Recordings committed under `.claude/hooks/tests/fixtures/context-delivery/recordings/` (10 cases); replay test 11/11.
- `bun run hooks:selftest` 2180/0; `hooks:parity` + `contracts:verify` clean.

## Fixes to other leaves' code (within repair rules)

- `context-delivery.ts`: first prompt on the real host carries `isMeta: true`; removed the exclusion in `firstPrompt`/`isPromptCandidate` (all dispatches failed prompt-ambiguous before this). Test updated + added.
- Driver/checker self-verifying changes committed ahead of evidence per design; `Test-Change:` trailer on the test-touching commit.

## Findings recorded in SUMMARY.md

- `dev-build-astro` `default` route refused by the internal-parallel mandate; `data-extraction-prep` (~122K) is the heaviest dispatchable route.
- Mid-blueprint handoffs need `skipped_phases`; blueprint mode needs the workspace sentinel plus workspace-scoped enter-blueprint state.
- One earlier run saw the assignments publish blocked by a spec-path pattern gap (`_content-batch-assignments[.candidate].yaml` under `context/<cat>/<project>/` unadmitted); the final-HEAD run published cleanly, so it is a worker-behavior edge, not a hard gate. Recorded for the operator.

## Not done

- Nothing within leaf scope. Consumer left rebuilt at `614f91b4e`-equivalent tree in `.temp/proof-34b/consumer`.

## Fix round 1 (2026-10-05)

Slot B review returned 4 findings; B repaired F3 (token placement) and F4 (combined archive/totals). A's check.fix pass covered F1, F2 and the F3 live rerun.

- `6f16f4f5a` — driver: synthesized font delivery note + `content_collections:true` + `project_path` inputs for new-site; `evaluateCase` requires published assignments, font output, collections config, phase log (HALT exemption removed); batch-slot prepares one 24-unit batch tripping real `fit` context-over-limit, regroups to two, re-fits, creates; oversize records `late_token` and requires it after the page-1 fingerprint. Checker: schema requires `late_token`/`fresh_checks`/`regroup`; per-case artifact checks re-verify token position, site artifacts, and regroup coverage.
- `0d3d7946f` — payload sized to 60 lines/unit (24-unit build ~251K = 11 pages; handoff under 280K).
- `6fcde07a0`, `917aff99a` — copy plumbing fixes (mkdir, consumer-relative sources).
- `39308ca29` — accept `src/content.config.ts` (Astro 5 kit naming, subroutine docs lag); objective pins font/collections/publish steps.
- `2ddae8df4` — re-recorded recordings via `--record` over consolidated root `917aff99a-final`; new combined children committed.

Live reruns (2.1.289): oversize-handoff PASS (token past page-1 fingerprint), batch-slot PASS (regroup 1→2, fit log evidence), combined PASS (both children ok), new-site PASS (all seven checks true). Checker over consolidated root: 10/10; over stale 38af4c4: rejects all three repaired cases. Typecheck clean (also fixed B's spawn/type issues in check-context-acceptance.test.ts).

Evidence root: `.temp/context-acceptance/917aff99a-final/` (per-case subdirs name their run HEADs).

## Fix round 2 — merge-check environment repair (2026-10-05)

B's merge attempt hit `framework:verify` exit 2: `markdown-it`/`@types/markdown-it` declared in package.json/bun.lock but node_modules absent in the lane worktree, plus cold-install test deps (astro/cache/memory, @playwright/test, typescript). No code defect — the lane worktree was created before dependency installs were needed, and B's merge ran without `bun install`.

A's check.fix: `bun install --frozen-lockfile` (599 packages), then `bun run framework:verify` to completion — 4,170 pass lines, zero `Exited with code`, zero `(fail)`; `framework:verify:fast` Done 151s, `framework:verify:core` Done 1833s. Log: `.temp/framework-verify.log`. All FAIL/error lines are expected negative-fixture output (selftest gates, lighthouse floors, script-execution refusals).

No commits needed: node_modules is gitignored; the lane HEAD stays `e79e424da` (B's rebase onto origin/main 852bf22ef). All acceptance evidence, recordings, and the consolidated `917aff99a-final`/`43b9ad2-final` roots remain valid.
