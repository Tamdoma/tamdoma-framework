# Small truths

## Question

Eight framework reports where a named file states or does something the live path does not. Each question settles one report (Q2 settles #966 and #991 together). Line numbers are from the seeds and drift; read the named functions.

### Q1 · How does `variants[].optional` stop escaping handoff validation (#993)?

`.claude/hooks/types/contracts.ts` `ManifestVariant` declares only `when` and `required`. Live SKILL.md frontmatter carries `variants[].optional` (for example `test-audit-technical-seo`). `.claude/hooks/validation/validate-handoff-schema.ts` walks only `variant.required` in `validateManifestStructure`, `buildInputTypeMap`, `activeManifestEntries`, `activeVariantInputs` and `validateInputBounds`. The only reader of the field is a test helper reaching it through a JSON cast.

- a. Add `optional?: ManifestEntry[]` to `ManifestVariant` and walk it wherever `required` is walked; delete the test cast (C, map).
- b. Flatten: move each live `variants[].optional` entry into the skill's top-level `inputs.optional`, remove `optional` from the variant shape, have the manifest check refuse it, and delete the test cast (B, map, reduces code). Open: does any variant-only optional key change behavior when it becomes valid for every variant?
- c. Close: no observed bad handoff.

### Q2 · What happens to migrate-to-baseline's comment-blind scanners and marker-based classifiers (#966, #991)?

`.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` (1,283 lines) is live: `subroutines/phases/version-migration.md` runs it, and it was last changed 2026-11-18. Its scanners (`balancedEnd`, `hasTopLevelComma`, `enclosingBrace`) track quotes but not comments, and `classifyCspShape` matches `experimental:` on raw text, so `// experimental: { csp: true }` classifies `legacy` and `stepCsp` splices a multi-line block into the comment. Classifiers judge `legacy` by markers, never by whether the transform output parses, so a mangled transform halts late as `MIGRATION_CANDIDATE_UNBUILDABLE`. `@babel/parser` ^7.26.0 is a root dependency of the framework.

- a. Close both, and record for the operator whether migrate-to-baseline.js should be deleted outright (C, map).
- b. Replace the hand-written scanners with `@babel/parser` on the config and layout text, only if the script's runtime (`node` in a consumer project) resolves it; else close (B, map).
- c. Keep the scanners, and have preflight parse each `legacy` transform's output, halting `PREFLIGHT_UNRECOGNIZED_SHAPE` naming the file when it does not parse. Adds code.
- Signpost 6a governs: fix a live legacy surface only when the fix replaces hand-written scanning with less code, else close.

### Q3 · What happens to the old `kit/thank-you.astro` seed that sniffs for `gtm.js` (#979)?

The generated thank-you page comes from `generate-status-pages.mjs` with `kit/status-lead.js`, which takes a stamped transport and never sniffs. `kit/thank-you.astro` still sniffs. `subroutines/analytics/ga4-direct.md` and `gtm.md` name "the thank-you page seed", and `arch-create-analytics-config/test/open-event-items.test.ts` reads `kit/thank-you.astro` as the seed for its emission check.

- a. Delete `kit/thank-you.astro`; point the two docs and the test at `kit/status-lead.js` (B, C, map), after proving no prose hands the kit file to a worker (C).
- b. Keep the file and replace its sniff with a stamped transport.
- c. Close: nothing copies the file into a site.

### Q4 · How do the batch skills and their authoring guidance stop teaching `allowed-tools: [Read, Write]` with a `!` bun startup line (#985)?

`_template/SKILL.md` and `workflow/orchestrator/parallel.md` teach `[Read, Write]` for writer and composition batch skills. Four live `context: fork` batch skills (`test-check-batch`, `design-variant-batch`, `test-schema-batch`, `test-meta-tag-batch`) have `!` inject-context lines and no Bash. The pooled `meta-batch-slot-*` skills, which carry Bash, render the worker through `inject-context --render`, which is the path the reports say runs today.

- a. Add Bash to the four and correct the template rule and parallel.md, with no launch (B, map).
- b. First one direct fork launch (paid, standing grant) proving whether `[Read, Write]` still blocks the `!` line under current Claude Code, then a (C, map).
- c. If no path invokes a batch skill directly, the batch skills' own `allowed-tools` (and `!` lines) are dead config: remove what the pooled render does not use and make the template say batch workers run only through a pooled slot. Reduces code, if the render ignores the worker's frontmatter.

### Q5 · Where does the background-video controller tell autoplay denial from a self-inflicted abort (#980)?

`design-create-mockup/kit/video-playback.md` holds the reference controller mockup builders emit: `video.play().catch(offerManual)`, and its rule says any rejection sets `controls`. A `pause()` during a pending `play()` rejects with `AbortError`, so a playing video shows native controls. The regression fixture and the probe were fixed; three other fixture pages copy the ungated form.

- a. Gate `offerManual` on `NotAllowedError` in the kit controller and its rule text only; leave fixture pages whose tests do not exercise this path.
- b. As a, plus the three fixture pages.
- c. Close.

### Q6 · What does a verify-fixtures runner do when `--fixtures-root` names one fixture's own folder (#960)?

`render-paragraph-coverage` and `image-slot-coverage` `verify-fixtures.ts` `fixtureDirectories(root)` look only at children of `root`, so a leaf fixture folder collects zero cases; render-paragraph-coverage then prints nothing and exits 0. Their `collect-all.test.ts` and `halt-log.test.ts` pass `--fixtures-root` with a parent folder.

- a. `fixtureDirectories` returns `root` itself when it holds the marker file, and a run that collects zero fixture cases fails naming the root.
- b. Only the zero-case failure.
- c. Close.

### Q7 · How does a lint error stop hiding behind 29,500 warnings and infos (#968)?

`package.json` `lint` is `biome lint .claude integrations shared` (biome 2.5.13). The tree holds about 5,200 warnings and 24,300 infos, and the default diagnostics cap of 20 can leave the one error unprinted while "Found 1 error" still shows.

- a. The lint script prints only error-level diagnostics (`--diagnostic-level=error`), so whatever fails the command is what is printed. Charting proof: one planted error is printed on a copy of the tree.
- b. Raise `--max-diagnostics`.
- c. Close.

### Q8 · Which commit does the fixture release publisher build from (#971)?

`admin-factory-update/test/release-publisher.ts` `publishRelease` passes `ref: "main"` to `buildReleaseCommit`. A fixture that checks out another commit and publishes fails one call later with an unrelated `git rm` error. `framework-history/wrangler-removed.fixtures.ts` works around it with `update-ref refs/heads/main`.

- a. Build from `HEAD`, and delete the workaround in `wrangler-removed.fixtures.ts`. Charting proof: `buildReleaseCommit` with `ref: "HEAD"` on a detached HEAD.
- b. Keep `main`, and refuse at the publish call when HEAD differs from `refs/heads/main`, naming both.
- c. Close: test harness only.

### Q9 · What happens to the two permanent files with `.temp` paths named after closed leaves (#976)?

`test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` sets `CONSUMER` to an absolute path on one machine (`/home/ivan/.../.temp/proof-34b/consumer-pass-two-review`). `workflow/scripts/check-context-acceptance.test.ts` runs its "stale 38af4c4 evidence" case only when `.temp/context-acceptance/38af4c4` exists, which it does not, so the test passes without checking anything.

- a. Derive `CONSUMER` from the script's own `ROOT`; delete the never-running stale-evidence test after naming the test that covers the same repaired cases.
- b. As a, plus rename the leaf-named folders to neutral names.
- c. Close: `.temp/` is gitignored.

### Carries

- Signposts (A's picks under Full autopilot, forks/signposts.md `## Taken`): 1a keep only a defect on a live path and fix it by changing or deleting code, close mechanisms with no live site or whose only fix is a guard against unwritten code; 2a narrow blocking authority; 6a delete a legacy surface with no live caller, fix a live one only when the fix replaces hand-written scanning with less code, else close. 3a correction: no new shared fixture primitive.
- Operator 2026-12-02 door message 2, verbatim: "Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants."
- Operator 2026-12-02, verbatim "test in the backgroun" and "this is annoying" (A's reading: no probe or test opens a visible window).
- Shared opening map: issues/chart/issue-loops/slots/map-merged.md, loops L2 (split truth: docs and templates vs live code) and L5 (absence reads as pass), chart 4 forks F4.1 to F4.4.

## Findings

Blind notes: slots/small-truths-A.md, -B.md, -C.md; merged in slots/small-truths-merged.md; rebuttals slots/small-truths-rebuttal-B.md, -C.md; final-shape checks slots/small-truths-final-B.md, -C.md on slots/small-truths-final.md.

Research (all better-than-training, repo source and probes, 2026-12-02; no outside practitioner source applies to these repo-internal mechanisms, searches not run):
- Q1: `validate-handoff-schema.ts` has no unknown-key refusal; `manifestInputsToValidate` checks top-level optionals only when typed or bounded; all moving entries are plain string or path (A,B,C). `handoff-resolver.ts` `allManifestEntries` lists top-level optional, so the two path keys gain `checkOverlayEntryPath` (C, confirmed B). A `route: 'redirect-inventory'` handoff resolves the subroutine manifest, which already declares both keys top-level, so a proof must resolve route-less against SKILL.md's manifest (B, final check). `validateManifestStructure` sees only the handoff skill's manifest; `scan-skill-shape.ts` is what reads subroutine manifests, so the refusal must live there too (C, final check).
- Q2: probe, `classifyCspShape` on `// experimental: { csp: true },` returns `legacy` and `stepCsp` mangles it (B,C). `@babel/parser` resolves from the script folder; six sibling scripts require it (B,C). Scanners total 57 lines; babel cannot read `.astro` layouts; sibling babel checkers take 313 lines to classify two blocks (B).
- Q3: no worker is handed `kit/thank-you.astro`; `kit/status-lead.js` holds `gtag('event', 'generate_lead'` (A,B,C).
- Q4: `.claude/settings.json` holds `Bash(bun:*)` (added 149aa5ffe1, 2026-10-05), pinned by `page-line-contract.test.ts`; a direct `claude -p` dispatch of `design-variant-batch` with `[Read, Write]` started 2026-10-09 (`hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/session.json`); the 2026-09-18 failure ran in an untrusted scratch workspace that ignored the allow list (`issues/closed/batch-dispatch-lane/batch-startup-permissions/implementation/report.md`) (C, B, A verified).
- Q5: `record-mockup-video.ts` `assertVideoMarkup` needs only `setAttribute('controls'` or `controls = true` present (A read 2026-12-02). Fixture `variant-01-bg.html` has a pinned sha256 and never calls `play()` under reduced motion (B).
- Q6: probe, render-paragraph-coverage on a leaf root exits 0 silent; image-slot-coverage on a leaf or empty root fails ENOENT on `all-resolved-pass` (B).
- Q7: three probes, biome 2.5.13 on scratch copies of the linted tree: default output omitted the planted `noUnsafeOptionalChaining` error ("Found 1 error", "Diagnostics not shown: 29744"); `--diagnostic-level=error` printed it with file and position, exit 1; clean tree exit 0 (A, B, C). Visibility depends on file sort order (C).
- Q8: three probes: `buildReleaseCommit` with `ref: "main"` on a checkout detached elsewhere fails `git rm --cached` ("staged content different from both the file and the HEAD"); `ref: "HEAD"` builds a release whose parent is HEAD and whose tree has no `issues/` (A, B, C). Only `wrangler-removed.fixtures.ts` moves `main` (B,C).
- Q9: `.temp/context-acceptance/38af4c4` exists nowhere; no package.json script runs `check-context-acceptance.test.ts`; no test omits `late_token` (A,B,C). Nothing reads `CONSUMER` or `RUN_REL` besides the script (B,C).

## Charting proofs

Free observations only; no paid probe, no budget.
- biome-error-level: `node_modules/.bin/biome lint [--diagnostic-level=error] .claude integrations shared`, cwd a `git archive HEAD` copy of `.claude integrations shared biome.json` at 538f99ce31 in A's scratchpad, plus planted `integrations/zz-planted.ts`; identity: local user, no credential; biome 2.5.13; 2026-12-02. Result: default exit 1, planted file never printed; error-level exit 1, `integrations/zz-planted.ts:1:101 lint/correctness/noUnsafeOptionalChaining` printed; planted file removed, error-level exit 0. Cleanup: scratch copy only, repo untouched. Limits: does not prove the cheap suite's parallel runner prints the lint member's output in full.
- release-from-head: `bun probe.ts` importing `admin-factory-update/scripts/release-build.ts` `buildReleaseCommit` on a `git clone --shared` of the repo at 538f99ce31, detached at HEAD~40 (b95225d7e5), `drops: ["issues/"]`, `previousRef: null`; identity: local user; git and bun 1.4.5; 2026-12-02. Result: `ref: "HEAD"` built 8d9abe5333 with parent b95225d7e5 and no `issues/` in its tree; `ref: "main"` threw the `git rm` error. Cleanup: scratch clone, repo refs untouched. Limits: does not run the factory-update fixture suite.

## Taken

A's picks under Full autopilot, 2026-12-02. Not operator words.

Q1 b, Q2 a, Q3 a, Q4 d, Q5 a, Q6 O2, Q7 a, Q8 a, Q9 b (recording untouched, no stub).

- Q1 b. Flatten every live `variants[].optional` entry (SKILL.md and subroutine manifests) into top-level `inputs.optional`; delete entries duplicating an existing top-level key, merging their scope wording into its description; remove variant objects left with no `required`. `validate-handoff-schema.ts` `validateManifestStructure` and the `scan-skill-shape.ts` variant walk each refuse a variant key other than `when` and `required` (C final check: the scan is the only reader of subroutine manifests). `ManifestVariant` stays `when` and `required`. The test cast and `variants.optional` branches in `validate-handoff-schema.test.ts` go. The two path keys now get the resolver's overlay path check; proven route-less against SKILL.md's manifest, since a `redirect-inventory` route already resolves the subroutine manifest that declares them top-level (B final check). Reason: the variant field changes no validation outcome, so it is pure complexity, and removing it removes the type gap. Rejected: a (five walks for no outcome, two ways to say optional), c (live split truth). Dissent: none.
- Q2 a. Close #966 and #991 under signposts 1a and 6a; the retirement of migrate-to-baseline.js is recorded for the operator. Reason: babel cannot replace the layout scanners, so no fix replaces hand-written scanning with less code; the failure is a late halt on a temp copy with a known workaround. Rejected: b (adds a second parsing method), narrow b on CSP only (C's second, regression risk on a shape no site has shown), c (a guard per lesson), A's d masking pass (withdrawn: not less code, B). Dissent: none.
- Q3 a. Delete `dev-build-astro/kit/thank-you.astro`; `arch-create-analytics-config/test/open-event-items.test.ts`, `subroutines/analytics/ga4-direct.md` and `gtm.md` name `kit/status-lead.js`. Rejected: b (a second seed nothing ships), c (the test checks a file no site receives). Dissent: none.
- Q4 d. No batch skill frontmatter changes. `_template/SKILL.md`'s batch allowed-tools rule and `workflow/orchestrator/parallel.md`'s allowed-tools clause each say: the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so a batch skill's `allowed-tools` lists only the tools its own steps use. Reason: the four skills start today (2026-10-09 recording under current settings); adding Bash contradicts `test-check-batch`'s "Never use Bash". Rejected: a (B withdrew it), b (the recording already is the launch), c (direct callers exist; the render needs the ten `!` lines). Dissent: none.
- Q5 a. The kit controller's `offerManual` runs only when `err && err.name === 'NotAllowedError'`; the rule sentence says native controls appear when autoplay is denied. Fixture pages unchanged. The leaf runs `assertVideoMarkup` on the gated form and confirms `media-asset-integration.md` holds no second controller copy. Rejected: b (pinned hash, recorded outputs), c (ships visible controls on playing videos). Dissent: none.
- Q6 O2. render-paragraph-coverage `verify-fixtures.ts` only: `fixtureDirectories` returns `[root]` when `root` holds `expected.json`, and a run collecting zero fixtures fails naming the root. image-slot-coverage unchanged (fails loudly already). Rejected: a on both (a second mode in the image runner for a command no code caller uses), b alone (C's first pick; one more line makes the brief-written command work). Dissent: B would also add the zero-case check to image-slot-coverage before the canonical case.
- Q7 a. `package.json` `lint` becomes `biome lint --diagnostic-level=error .claude integrations shared`. Rejected: b (cap goes stale, floods logs), c. Dissent: none.
- Q8 a. `admin-factory-update/test/release-publisher.ts` `publishRelease` passes `ref: "HEAD"`; the `update-ref refs/heads/main` workaround in `framework-history/wrangler-removed.fixtures.ts` is deleted. `-f` on `git rm --cached` in `release-build.ts` not taken: no caller builds a ref that differs from its checkout once the publisher uses HEAD, and CI checks out `GITHUB_SHA`. Rejected: b (a guard to keep an unwanted input), c. Dissent: B and C would add `-f`; C called it unneeded for #971.
- Q9 b with the recording untouched. `test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` `CONSUMER` becomes `path.join(ROOT, '.temp', 'capture-analysis-validation', 'consumer')` and `RUN_REL` `path.join('.temp', 'capture-analysis-validation', 'run')`; the committed recording files are not edited; the script is not launched (paid capture). `workflow/scripts/check-context-acceptance.test.ts` loses `OLDEV` and the stale-evidence test, with no replacement: the deleted case never ran and no suite runs the file. Rejected: a (keeps closed-leaf names for the same edit), c. Dissent: B and C want a missing-`late_token` stub.
- Split: three standalone issues in framework, parallel, no blocked-by: `flatten-variant-optional` (#993), `status-lead-seed` (#979), `small-truth-fixes` (#960, #968, #971, #976, #980, #985). #966 and #991 close at the handoff review.
- Recorded for the operator, not charted: retire migrate-to-baseline.js if no consumer predates the baseline (B,C); one batch dispatch path (B,C); orphaned `kit/form-error.astro` (B,C); `check-context-acceptance.test.ts` runs in no suite (C); three other absolute `/home/ivan/...` paths in `context-acceptance-consumer.ts`, `blueprint-run.ts`, `run-shape-inline-trace.ts` (C).
