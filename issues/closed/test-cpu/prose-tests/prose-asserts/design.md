# Design: prose-asserts

## Binding decisions, verbatim

### CPU, not caps (operator, 2026-10-14)
"No caps at all" / "I dont want any slowdowns." / "The solution is to never allow the tests to take up so much CPU, thats crazy."
Reason: the host has no CPU cap (akrogon.slice CPUQuota infinity) and three concurrent verifies drove load past 60, turning timing-sensitive tests red. The fix is less work per test run.
Foreclosed: a verify lock, a run permit, CPU quotas, longer timeouts, fewer parallel lanes.

### Old tests are suspect (operator, 2026-10-14)
"Keep in mind, these tests were done a long time ago with older LLMs, I'm sure their architecture is bad, ninefficient and not very useful." / "I agree with all these, but we need to go even deeper"
Reason: much of the CPU is tests re-running other tests, copying whole trees, rebuilding the same fixture, or driving a browser where a file read proves the same thing.
Rule that follows: delete before rewriting, rewrite before adding. Keep every assertion that catches a real regression nothing else catches.

### No blueprint test level, no selector (D9, operator "Ok, lets go with all your recommendations", 2026-10-14)
Consultants B, D and E all measured that blueprints do not partition the code (the three website blueprints share one 22-23 skill set, 41-44% of source is shared, 62-66% of recent commits touch shared code, 237 cross-skill import lines with cycles). A selector was tried and removed (946 s median against 500 s for the full run).
Foreclosed: a blueprint-level suite, a changed-path test selector, a periodic main run.

### Leaf runs cheap, merge runs the full verify once (D10, same approval)
Framework issues/config.yaml: `checks: {cheap: bun run framework:verify:cheap}`, `merge_checks: {verify: bun run framework:verify}`, `merge_covers: [cheap]`. A leaf proves its own criteria with its own lanes through `akrogon run-check`. Merge runs the full verify once on the final tree.

### Cuts approved (D11, same approval)
C1 render-satellite, C2 hooks selftest, C3 fixture installs, C4 compiled-schema reuse, C5 deploy gate-wiring captures; A1 tests that re-run other tests, A2 review-round proof and replay harnesses, A3 browser matrices, A4 tests of the test runner, A5 prose-wording tests. A6 (deleting skills no blueprint uses) is a separate operator decision and is excluded from every leaf.

### Evidence
Baseline numbers in each brief come from one sequential per-lane run on framework main 65c6a36e0, idle host, 2026-10-14 (bash `time`, CPU-s = user + sys). Shell time misses detached children (workerd, reaped browsers), so lanes with detached children use wall time. Per-file hooks times come from the junit report of the hooks:selftest command (`bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests`), summed per file. A "selftest timings run" in a brief means that command.

## Standing design

Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How it applies here:
- The product is the test code and the cost of running it. A test change is proven by the behavior it still catches, not by its existence.
- Delete before rewriting. For each deletion, name the remaining test that still catches the same bug. If nothing catches it, say why the coverage was worthless. Judge the deletions as one batch.
- A rewritten test shows one deliberate break turning it red, reverted after. A product fix (for example a skipped encode or a cached validator) shows its test failing before and passing after.
- Keep real boundaries: real browser, real process, real ffmpeg or real build. Use each one once, where it is the only place the failure shows. Do not mock what the deleted test exercised for real.
- No new machinery. Do not add a runner, pool, cache service, lock or selector. Use the existing helpers and plain module-level reuse.
- Prove cost with a before and after run of the same command at whatever load the host has, recorded in the report with the command, the 1-minute load and the numbers. A complete green run under its cap passes. A run over its cap is rerun once and the better complete run is judged; still over is red, with both runs recorded. Shell `time` misses detached children, so lanes that spawn workerd or reaped browsers are judged by wall time.
- Leaf checks run `cheap`. A leaf changing hooks tests also runs `hooks:selftest` through `akrogon run-check`. The merge runs the full verify once.

## Leaf architecture
Owned: assertions that read committed markdown, in any test or verify script. This leaf only edits or deletes those assertions. It does not restructure the files.

Starting classification, 2026-10-14. It covers 44 of the files outside `.claude/hooks/tests` that read markdown. P means prose and is deleted. F means frontmatter and L means literal token, and both are kept.
- `integrations/tests/seo-spider-subroutines.test.ts`: many P sentences next to L tokens, from about line 91 to 290. This is the largest file.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`:
  - P assertions: :3089 ('11 or more units is refused') and the :3574-3588 rubric sentences.
  - Kept: the :3544-3552 pins (F/L).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts:~134-150` (voice sentence, P).
- `.claude/skills/write-satellite-publish-cadence/scripts/verify-shape.ts:84-86` (validationChecks phrases) and its 40-80 word description count.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:348` (description sentence).
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js:229,233` (phrases).
- `.claude/skills/test-verify/test/spec-contracts.test.ts:51-54,149-151`: these anchor on prose phrases. Replace each anchor with a parsed one, or delete the case.
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts:142-143` ('60 characters', '160 characters').
- `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js:25` ('Files Touched').
- `integrations/tests/lens.test.ts:~92-115`: the README CSP table is kept equal to the module by hand. Delete it, or generate the table.
- `data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs:242-246` and `research-article-scripts.test.mjs:288-291`: these regex the script's own hardcoded prompt sentences. Delete them unless a sentence is a parsed instruction.

Hooks side, not yet classified. D scope F11 counts 23 hooks tests that assert on committed markdown prose. E scope F4 class 4 counts about 50. Examples: `docs-identity-proof`, `deliverable-notice`, `frontmatter-fence-closure`, `local-area-facts`, `log-facts-contract`. Classify each one by the same rule before deleting it.

Kept by decision. These are runtime mechanisms, not wording tests:
- the Repairs epilogue hash (`.claude/workflow/scripts/check-gate-run-receipts.ts:73-80`)
- the prompt-template content hashes keying canned output (`write-satellite-publish-cadence/test/run-fixture.ts:71-72`, `scripts/verify-canned-prompts.ts:36`)
- the generated-file equality check (`contracts-verify.ts:1169-1186`)
- `satellite-ledger-instructions.test.ts`. It guards a writer rule: no instruction may tell an agent to write a ledger by hand.

Evidence: E scope F4 class 4, D scope F11, B scope F6 ("Do not blanket-delete checks of Markdown: blueprint frontmatter, routes and literal commands are runtime inputs").

Excluded: any non-markdown assertion, and files owned by other test-cpu leaves except their prose lines. Edits there are prose-only, so merges rebase cleanly.
