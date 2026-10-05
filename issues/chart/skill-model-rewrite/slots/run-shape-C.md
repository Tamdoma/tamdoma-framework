# Slot C: final-shape check, model runs (5a)

Read 2026-10-05 at HEAD `debdc6494`. Disagreements only, then the three answers. Paths are under `.claude/` unless they start with `package.json`.

## 1. Disagreements

- D1 Point 1, "14 Sonnet skills". Five of them are slot stubs with no text to rewrite: `meta-batch-slot-6` to `-10` are 17 lines and the body is one inject line (`skills/meta-batch-slot-7/SKILL.md:17`). Their rewrite never lands, so they never run. The real count is 9.
- D2 Point 1, "one Opus batch parent with its Sonnet worker". Only one such pair exists: `test-audit-technical-seo` (`SKILL.md:7`, Opus) with `test-meta-tag-batch` (`SKILL.md:7,14`, Sonnet). `run-batch-lane-trace` does not cover it. It runs `write-content` and `write-batch`, both Sonnet (`workflow/scripts/run-batch-lane-trace.ts:34`, `skills/write-content/SKILL.md:6`). This corrects item 4 of my own `map-rebuttal-C.md`.
- D3 Point 4 drops the pilot. `arch-create-ia` has no deterministic gate on its output. Its phase is a human checkpoint (`workspaces/website/blueprints/local-business-website.md:627-631`). The ready-core slug set reads the skill file, not the output (`skills/test-content-quality/scripts/render-ready-core.ts:56-58`). No script under `hooks/`, `workflow/scripts/` or any skill `scripts/` reads `architecture/ia` (only `hooks/tests/handoff-resolver.test.ts` matches). Recommended: prove `arch-create-ia` by the 4a diff audit only, and say so. A model run for it needs a new check, which is new test writing.
- D4 Point 4, "test-verify gates". `test-verify` is a model skill (Opus, effort medium, `skills/test-verify/SKILL.md:7-8`), not a script. `copy-verify` is that skill on route `writing` (`workspaces/landing-pages/blueprints/advertising-landing-page.md:32-35`). Using it as the judge adds an unpinned second model run. Judges that are scripts with an exit code: `run-test-content-quality.ts <handoff>` (`skills/test-content-quality/scripts/run-test-content-quality.ts:10-13`), `write-satellite-content/scripts/verify-network.ts` (`workflow/scripts/run-satellite-live-replay.ts:91,837`), the `dev-build-astro/scripts/verify-*.js` set.
- D5 Points 3 and 5 conflict. The shared launcher passes `--dangerously-skip-permissions` (`workflow/scripts/lib/session-trace.ts:112-114`, also `run-effort-guard-live.ts:165`). A print-mode session cannot answer a permission prompt. The runner needs an allow-list path that does not exist yet. That is new launcher code, not reuse. Whether an allow-list works with the hook stack is unverified.
- D6 Point 3, "tokens, cost and minutes recorded" and "cap". `SessionRecord` stores argv, cwd, session id and dispatches only (`session-trace.ts:22`). The launcher has no timeout. Only `run-effort-guard-live.ts:24` has one (10 minutes). Both must be added to the launcher in the first leaf.
- D7 Point 2, "prefer a direct route over a blueprint phase". The content-quality gate needs `unit_specs_path` and `manifest_path` (`skills/test-content-quality/scripts/content-quality-core.ts:22-23`). Prep writes them. Recommended: run prep once, freeze its output as the fixed input, then run one `write-batch` unit 3+3 against it.
- D8 Point 3, "before-runs reused while source blobs unchanged". Both existing runners exit 2 on a dirty worktree and build the consumer from HEAD (`run-batch-lane-trace.ts:13`, `run-satellite-live-replay.ts:20-21`). The new runner needs a source revision argument, so before and after are two commits.
- D9 `write-satellite-publish-cadence`: its fixture keys canned model output by the hash of each prompt template (`skills/write-satellite-publish-cadence/test/run-fixture.ts:67`). Rewriting `kit/prompt-templates/*.md` breaks `test:drip-cadence` until the fixture is regenerated. Canned output is not an after-run. Treat these templates as pinned text in the rewrite.

## 2. Gate per Sonnet skill

| # | Skill | Existing deterministic gate on model output | Cheapest valid input |
|---|---|---|---|
| G1 | write-content | content-quality core (`run-batch-lane-trace.ts:41,682`) | trace consumer, prep once, frozen |
| G2 | write-batch | same as G1 | one unit from the frozen prep |
| G3 | write-satellite-content | `verify-network.ts` (`run-satellite-live-replay.ts:91`) | replay fixture network, prep once, frozen |
| G4 | write-satellite-batch | same as G3 | one `contact` page unit (`SKILL.md:20`) |
| G5 | test-meta-tag-batch | `test:meta-content-coverage` (`package.json:31`). Fixture cases only. Use on fresh output is unverified | one `meta-tags` unit (`SKILL.md:18`) |
| G6 | write-satellite-publish-cadence | None on live output. `test:drip-cadence` uses canned output (D9) | none |
| G7 | write-network-link-plan | None on live output. Fixture mode checks scripts. A live run needs WebSearch and Chrome (`test/README.md:11,19`) | none that is cheap |
| G8 | write-draft-landing-copy | None. Its only gate is the model skill in D4 | none |
| G9 | write-draft-pitch-copy | None. Pitch gates bind at assemble to publish (`workspaces/pitch/blueprints/client-pitch-presentation.md:68-69`) | none |
| G10-G14 | meta-batch-slot-6 to -10 | Not needed (D1) | none |

Other members:

- G15 `dev-build-astro`: route `finalize/forms-declaration` is one subroutine with no libraries (`SKILL.md:200,352-353`). Judges are the `verify-*.js` scripts. The smallest runnable fixture site is unverified. `test/emdash-kit/site` is the candidate (`package.json:51`).
- G16 Opus parent: `test-audit-technical-seo` planning scope, with G5 as its worker.
- G17 `arch-create-ia`: none (D3).

Dropped under rule 4 and named: G6, G7, G8, G9, G17. G5 and G16 stay only if the gate check on fresh output holds.

## 3. Is 3+3 enough?

- S1 It is enough to detect a break and not enough to show no change. With a pass or fail gate and 3 after-runs, a fault that fails half of runs is caught 87.5% of the time (1 - 0.5^3). A fault that fails 30% of runs is caught 66% of the time (1 - 0.7^3).
- S2 Do not raise the count. Compare gate finding counts from the gate report as well as pass or fail. This is already covered by "no new failure type" and costs nothing.
- S3 It is too many for full chains. For G1-G4, six runs of the whole chain repeat prep and finalize six times. With D7, six runs cost six worker units plus one prep.
- S4 If a member's 3 before-runs do not all pass, the member cannot be judged at this count. Report it and drop it.

## 4. Result

Runs with an existing scripted judge exist for 4 of the 9 real Sonnet skills (G1-G4) and for `dev-build-astro`. The pilot `arch-create-ia` and four Sonnet skills have none. The operator should decide before leaf 1 whether those five are proven by the 4a diff audit alone or get a new check.
