# Review A: deploy-log-facts

Base: `96998448691a551a577187c5fa1bb36202e498c9`
Reviewed head: `b42995e4d63c3dd8c5d497db8bf0197c5966558b` (2 commits: `630f994ad` tests, `b42995e4d` implementation)

## Diff against the plan

D1–D7 all hold:

- `writeLogFacts` beside `parseLogFacts` in `log-facts.ts`; render-then-parse keeps one rule definition (D1, D2 — `js-yaml` dump, contract key order, no `status` key).
- Seven call sites converted: `run-network.ts` FAILED + DONE writes; `deploy-core.ts` `finishLivenessFollowUp`, hash-identical shortcut, `finishActivatedDeploy`, `runSingleSiteDeploy` tail, `runPerPitchDeploy` tail — all `skill: SKILL_NAME` (`dev-cf-pages-deploy`, one constant, exported for run-network), `coverage: complete`, `units: []` (D3, D4).
- Bodies keep the existing `DONE`/`FAILED` first lines (D6); `mkdir` ownership moved into the writer (run-network's pre-write `mkdir` and the pitch lane's removed; `fs/promises` import dropped).
- Writer resolves context via `logFactsContextForLogPath`, so schema + contradiction + context checks all run at write time; refusals throw `UnresolvedLogFacts` before any bytes land.

## Criteria

1. DONE resolves through the dispatch-context reader — `run-network log resolves DONE through the dispatch-context reader` green; red-on-base at planning showed the actual #511 `log-facts unresolved`.
2. FAILED resolves — `run-network failed log resolves FAILED` green.
3. deploy-core per-site and per-pitch DONE — both `dispatch-context reader` cases green.
4. Round-trip + contradiction refused unwritten + units-context refusal — three `writer: writeLogFacts` cases green; V1–V4 violation reds recorded in plan.md.

## Evidence

- `check log-facts-writer: 0 implementation/check-log-facts-writer-1793516572196-1120665.log` (36 pass)
- `check network-deploy-log-facts: 0 implementation/check-network-deploy-log-facts-1793516577483-1121663.log` (10 pass)
- `check deploy-core-log-facts: 0 implementation/check-deploy-core-log-facts-1793516583236-1127141.log` (56 pass)
- `check redeploy-reconcile: 0 implementation/check-redeploy-reconcile-1793516597984-1138864.log` (22 pass, consumer paths)
- `check deploy-typecheck: 0 implementation/check-deploy-typecheck-1793516601418-1146869.log` (bundler tsc on both scripts, answers the design's open question)
- `akrogon verify` on `b42995e4d`: green (cheap receipt)
- Report `implementation/report.md` runs the plan's named commands; no planned test skipped or filtered.

## Docs

No documented behavior changed: `subroutines/phases/per-pitch.md` ("writes the terminal status to `outputs.log_path`"), `per-site.md`, and `SKILL.md` ("Handoff Requirements" governs the agent's reply text) remain accurate. No AREA.md touched. `shutdown-core.ts` writes a JSON report outside this leaf's write list and resolves through the parser's JSON boundary — unchanged, as the design excluded it.

## Fixes

None.

## Nits

- N1 — `verify-network.ts` (`write-satellite-content`) still inlines facts frontmatter; it was named in the brief's "Why" but scoped out by the design's owned list. Consequence today: one more restated format that can drift from the contract. Deferred: outside the leaf's done-criteria and owned files; evidence to promote: a real drift incident or a chart picking it up.
- N2 — `run-network.ts` is still absent from every configured typecheck lane (`skills:typecheck` names files explicitly); the leaf's ad-hoc bundler typecheck passed but is not wired into `checks`. Same state as before this leaf; deferred.

## Verdict

ready
