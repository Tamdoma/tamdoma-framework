# Review B — selection-active-set

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `5706d077f17cf5002e6d9743934b5764d1286015`
Verdict: **fix**

Read brief, locked design, plan including implementation notes, implementation report, skill and ponytail guidance. Debate is disabled, so B positions/rebuttal are absent as expected. Did not read the peer review. Worktree was clean before and after review. No code edits or commits.

## Verification

- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 17 pass / 0 fail, contracts ok. Contract warnings concern unchanged backlink-portfolio declarations.
- `bun test --isolate ./.claude/hooks/tests/selection-fields.test.ts ./.claude/hooks/tests/selection-import.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts`: exit 0, 106 pass / 0 fail, 536 assertions. Rerun reason: real writer/handoff wiring and admission concerns below.
- Criterion probes ran production modules and actual selection, gallery, stage, evidence and coverage CLIs against an isolated project. Output is in `review-B-probes.log`. The script and fixture directory were allocated under exported TMPDIR and removed after recording results. No external mutation or grant was needed.
- Reused the report's successful full selftest, count, summary and coverage evidence where no concern required a rerun. No merge checks run. The report's interrupted rendered-review selftest is not a completed base comparison and does not establish a pre-existing failure. Browser-positive single-operator review remains unverified in the report. No new interrupted browser run was made here.
- No AREA.md file changed or was deleted in this diff. Opened the reference index, hook/workflow area entries, coverage INDEX, finalize contract, rendered-review contract, publish contract, blueprint checkpoint and refine contract. Documented behavior changed and the contradictory live instructions are identified with the findings below.

## Fixes

### F1 — No-selection publication still scans the directory

Locations: `generate-gallery.ts:325-327`, `stage-publish-set.ts:23-28` under `.claude/skills/dev-lens-connector/scripts/`.

Source: the normal round-1 publish command in `connectors/publish.md`, with no selection and the criterion-2 project containing three declared variants, one missing output and an extra HTML file. Both consumers call the reader but discard its artifacts when selection is null.

Trace: reader returns `[variant-01-a.html, variant-02-b.html, variant-03-c.html]`; stager returns `[variant-01-a.html, variant-03-c.html, variant-99-stray.html]`. Gallery exits 0, includes the stray and omits the missing planned artifact.

Consequence: publication inputs differ from review/finalization inputs, missing planned outputs disappear, and unplanned variants reach the gallery or trigger a later evidence failure. Violates D1/D9, S2 and criterion 2. Make the reader's declared list authoritative in both no-selection consumers. The newly added `selection-null-state-keeps-glob-behavior` fixture explicitly preserves the wrong contract and needs an expectation based on criterion 2. Publish prose claiming the full directory variant set must follow the same repair.

### F2 — Review hashes and staging omit the imported dependency closure

Locations: `.claude/skills/_shared/scripts/active-set.ts:142-171`, `review-variants.mjs:147`, `stage-publish-set.ts:113-121`.

Source: an outside operator design with HTML linking CSS and a module, CSS loading an image, and the module importing another module. This is also the shape of the existing `selection-import.test.ts` fixture, which copies nested CSS/module files but never exercises downstream review/publication.

Trace: import copies all those files. `selectedArtifactDeps` returns only `css/main.css` and `js/app.js`. Actual stage CLI exits 0 and stages those direct files plus HTML/gallery, omitting `img/bg.svg` and `js/dep.js`.

Consequence: client pages lose styles/images/modules after publishing, and changes to transitive assets are absent from review freshness. Violates the binding correction's same full dependency set for import/review/publication, D5/D10, and criteria 6/7. Share a closure traversal across admission, measured evidence and staging rather than three different parsers. Add a criterion proof that mutates a transitive asset and exercises actual stage/evidence output.

### F3 — Root-absolute references are copied without destination mapping

Locations: `.claude/workflow/scripts/lib/mockup-import.ts:86-125`; `stage-publish-set.ts:55-57`.

Source: the supported outside design containing `/assets/logo.svg?v=1#x`, also represented by `/assets/bg.png` in the real import test. Source-root resolution copies the asset into `mockups/imported/<snapshot>/assets/`, while HTML/CSS bytes keep `/assets/...` unchanged.

Trace: snapshot asset exists, but `mockups/assets/logo.svg` (the path resolved under the review server's variantsDir root) does not. Staging reports the reference in `skipped` and publishes no asset for it.

Consequence: the imported design cannot render its root-referenced assets in review or publication. Violates the binding source-root/destination mapping correction and criterion 6. Preserve query/fragment suffixes while mapping URLs to the actual snapshot location and serving prefix contract. Copying a file alone is insufficient. Test through the serving/staging boundary, not only copied bytes.

### F4 — In-directory operator admission does not validate local dependencies

Location: `.claude/workflow/scripts/select-mockup.ts:282-297`.

Source: the documented `select <artifact-path>` branch for a direct-mode design already under the project's mockups directory. It checks only the artifact itself and immediately writes state.

Trace: actual selection CLI on `operator.html` containing `<img src="missing.png">` exits 0, records a selected hash/path and operator log row, despite the missing required file.

Consequence: a broken local design is admitted and replaces the previous selection. The planned admission contract explicitly verifies the artifact's local dependency set (D6). This is a named gap in criterion 5 and S3. Validate the complete local closure before the state write and retain prior state on failure.

### F5 — Pairing rejects admitted operator filenames

Locations: `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:16-26`, coverage `INDEX.md` algorithm 7.

Source: operator design `operator.html` selected by the real writer, or imported `index.html`. `runCoverage` reads the selected active set correctly, then `pairMockups` still requires the batch-variant naming regex.

Trace: actual CLI selection exits 0. Actual run-coverage CLI on its producer handoff exits 2 with `PAIRING_UNMATCHED_FILE: operator.html has no writer counterpart for variant fan-out mode`. The imported artifact also fails the production pairing function with the equivalent `index.html` error.

Consequence: the content gate blocks supported operator artifacts regardless of content. Violates S2/S3, D6/D9 and criteria 2/5. Pair the selected artifact with the actual content requirements without requiring a batch filename. Update the live INDEX instruction and add an actual admitted operator/imported filename coverage case.

### F6 — Evidence checker uses the staging root to interpret the writer's source path

Location: `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts:107-110,154`.

Source: the real writer records `.spec/workspaces/website/deliverables/design/mockups/site/operator.html`; the documented publish flow copies it into a different staged directory. The checker passes that staging root to `readActiveSet`, which leaves a selection outside the root in its source-path form.

Trace: real clean select exits 0, gallery/stage exit 0, accepted summary hashes the unchanged operator HTML, then actual check-review-evidence CLI exits 1: `REVIEW_EVIDENCE_STALE: staged set contains no variant HTML`. The reader compares the original repo/absolute source path to staged relative paths. For batch filenames the initial regex can pass, but the later live map still uses the source path as the summary key.

Consequence: genuine unchanged selections cannot pass publication evidence. Existing connector fixtures use a variants-relative selection path and therefore miss the writer/checker integration. Violates D9/D10 and criteria 5/7. Resolve the selection against its source variants directory and map the artifact/dependency keys explicitly to the staging root. Add an integration using actual writer output.

### F7 — Outside imports lose operator provenance in the active set

Locations: `.claude/workflow/scripts/select-mockup.ts:307`, `.claude/skills/_shared/scripts/active-set.ts:127-130`.

Source: normal outside-path import writes `selection_log.source: imported`. The reader treats every unplanned selected artifact whose last source is not exactly `operator` as `planned`.

Trace: production reader on the imported selection returns `provenance: planned`, although no plan entry names it. Existing import tests assert the log spelling but do not assert the reader's provenance.

Consequence: the admission output identifies an operator-provided design as generated/planned and cannot fulfill the operator provenance contract used to discharge generation inventory. Violates S3, D1/D6 and criteria 5/6. Normalize imported selections into the public operator provenance and prove the full writer-to-reader result.

### F8 — No freshness check runs between selection and refine

Locations: `.claude/hooks/infrastructure/handoff-resolver.ts:393-414`; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`; blueprint checkpoint Selection machine.

Source: operator/client chooses a reviewed artifact after publication, then its HTML or local assets change before the checkpoint dispatches `mockups-refine`. This is the scenario explicitly named by criterion 7. The new resolver reads only selected_artifact_path and tests existence. The refine contract adds path selection but no hash/evidence check. The only new freshness checker is called by publication Step 2.6, before the later selection/refine transition.

Trace: search for `selected_artifact_hash`, `check-review-evidence`, and `selectedArtifactDeps` across hooks, workflow and design-create-mockup finds no pre-refine comparison. The writer always hashes current HTML on selection and does not compare accepted summary evidence. Therefore changing HTML before re-selection resets the selection hash, while changing a dependency does not change that hash at all.

Consequence: refine can consume changed bytes with stale prior review evidence. Violates S4, D10 and criterion 7. Enforce the freshness outcome at admission/refine boundary against the accepted summary and complete local closure, preserving the deliberate refine-round review exemption. Existing tamper cases mutate staged publication files and do not catch this timeline.

## Test-Change assessment

The path rule in akrogon's `src/test-files.ts` was read. Trailer list for base..reviewed head follows below. Judged the cited sources against actual diffs:

- Count fixture/runner replacement is justified by S1/D7 and the >=1 criterion. No old two-variant-failure contract should remain.
- Existing coverage expectations retain the unmatched-file HALT and add a fixed filename reference. Fixture plan seeding reflects the declared-plan contract. No regression assertion was removed from that fixture.
- Handoff/re-entry tests add assertions for D9/D2. Existing overlay precedence remains an allowed explicit override. Vocabulary conflicts follow the existing skill-optional/subroutine-required mode pattern.
- Connector helper rename repairs shadowing without removing expectations. Newly added publication null-selection assertion is incorrect (F1). New tests do not prove actual writer paths (F6) or transitive freshness (F2/F8).
- Several early trailers omit exact matched test paths, and the final citation-only commit supplies most of them. Those metadata shortcomings alone establish no behavior defect. The later edge-fixture trailer describes an expected pairing-output change, while the actual old HALT remains and only a filename assertion was added. The source is still the S1 widening plus retained unmatched artifact contract.

No operator actions. No separate reusable Nits retained. Fixes require code/test/docs repairs, not operator credentials. Review does not authorize changing the design or plan.

## Test-Change trailers (verbatim)

```text
5706d077f selection-active-set: Test-Change citations for wave test edits
Test-Change: .claude/hooks/tests/handoff-resolver.test.ts added selection-first resolution cases for chosen_variant_path precedence (U6); no existing expectation changed
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts added re-entry clearing assertion for selection fields (U7); no existing expectation changed
Test-Change: .claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures/edge/unmatched-variant-html/expected.json updated expected pairing output for the widened variant-\d+- name regex (U1); old expectation contradicted the free-count decision
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-count-2/_batch-assignments.yaml fixture updated under the >=1 count rule (U3); old 2-variant-fail expectation no longer fails
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-count-2/_variant-assignments.yaml fixture updated under the >=1 count rule (U3); same reason
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-count-2/manifest.yaml fixture updated under the >=1 count rule (U3); same reason
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-runner.test.ts updated seeded-failure names after fail-count-2 fixture change (U3); self-test expectation tracks the fixture set

8d602c195 selection-active-set: regenerate hook checksums

e3d3463c1 selection-active-set U7: clear selection on blueprint re-entry, document selection machine
Test-Change: added offer-walk replay asserting re-entry nulls the three selection fields and resets selection_log while blueprint, phase, current_phase_index, and blueprint_bindings survive.

c175f7bd1 selection-active-set lane: dedupe writeSelectionState helper shadowing publish fixture cases
Test-Change: renamed U5's hashing variant of writeSelectionState to writeHashedSelectionState — hoisted duplicate shadowed U6's selection-state writer, so publish fixtures ran against an unwritten workspace-state.md

ef180b571 selection-active-set: regenerate hook checksums

2312eac53 selection-active-set lane: nested-artifact staging paths, non-variant staged HTML evidence, manifest vocabulary declarations
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added KNOWN_REQUIRED_OPTIONAL_CONFLICTS entries for assignments_path (subroutine-required/skill-optional mode-variant input, same class as refine's chosen_variant_path); no existing expectation changed

6a7afd751 U6: selection-aware publish set and chosen_variant_path resolution

08585ab79 selection-active-set U5: evidence freshness + finalize/repair consumers
Test-Change: verify-connector-fixtures.ts gained publish-evidence-selection-{clean,tampered-artifact,tampered-asset} cases

eb9e386a3 U4: outside-path import with dependency-closure snapshot

dd24d4fdd U3: free variant count and single-candidate not_applicable verdicts
Test-Change: variant-plan-runner.test.ts renamed fail-count-2 references to fail-count-0; no expectation semantics changed
Test-Change: variant-plan-fixtures added pass-count-1 and pass-count-12, repurposed fail-count-2 to fail-count-0; no existing expectation changed (free variant count S1 removes fixed-3 gate)
Test-Change: check-review-summary.ts self-test gained not_applicable cases and missing-variant became zero-variants

b75cd4ebc selection-active-set U2: selection writer, field guard, fork refusal

8a1b50816 selection-active-set U1: active-set reader + pairing/review consumers
Test-Change: .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts selection-active-set U1: assignment seeding + selection-mode fixture support and active-set assertions
Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs selection-active-set U1: self-test generates per-case plans, adds stray-html-skipped, missing-output, and single-no-requirements cases

```

## Phase result

`akrogon phase selection-active-set check.repair --slot B --verdict fix` returned `recorded`. B verdict is recorded. The initial review waits for the peer verdict. This result does not establish movement to repair.

## 2026-10-07 — check.repair B

Started from both initial reviews at `5706d077f17cf5002e6d9743934b5764d1286015`. A recorded no Fixes. B repaired F1–F7. Current repair head (superseded by final verification below): `5718502852d977563b6a59fad1548fd950fa0285`. No plan/design edits, operator actions or unrelated changes. No additional Nits adopted from A; A N4 is resolved by F5.

### Repairs and fail-before/pass-after evidence

| Fix | Test commit(s) | Repair commit(s) | Evidence |
| --- | --- | --- | --- |
| F1 | `737e48077`, `86a7a4e85` | `c52e494df`, `c55e17ce8` | `repair-F1-before.log`: reader/publication lists differ (0 pass, 1 fail). `repair-F1-after.log`: 1 pass. `repair-F1-loop-before.log`: loop gallery lacks final.html; `repair-F1-loop-after.log`: 4 pass. Gallery/stager now use the declared round-1 set. Loop gallery matches final.html staging. |
| F2 | `f39c9c714`, `26ad3d5aa` | `084ad42fe`, `571850285` | `repair-F2-before.log`: transitive image/module absent; `repair-F2-after.log`: 2 pass. `repair-F2-js-src-before.log`: static copied-module src asset absent; `repair-F2-js-src-after.log`: 5 pass. Import, review hashes, admission and staging share mockup-dependencies.ts, including CSS url/import, module import/src, and cycle deduplication. Actual staging retains dependencies and tampering a transitive staged module fails evidence. |
| F3 | `232757ac2`, `f6cdd0157` | `dc51cd615`, `370efe010` | `repair-F3-before.log`: root URL still points outside snapshot; `repair-F3-after.log`: 3 pass. `repair-F3-rendered-before.log`: real browser loads HTML but records `/assets/style.css` failures (0 pass, 1 fail). `repair-F3-rendered-after.log`: real rendered review passes (1 pass, 4 assertions, 33.53s). Root HTML/CSS/module URLs map relative to the snapshot with query/fragment suffixes kept, and reviewer URL encoding preserves directory separators. |
| F4 | `b257cc630` | `38dd55792` | `repair-F4-before.log`: admission returns 0 with a missing transitive CSS asset; `repair-F4-after.log`: 10 pass, prior state unchanged on refused admission. |
| F5 | `f0bf83901` | `cfc1e6ed2` | `repair-F5-before.log`: actual admitted operator.html coverage exits 2; `repair-F5-after.log`: 11 pass. Operator provenance bypasses batch filename rules while real writer requirements still apply. Planned unmatched filenames retain their existing failure. INDEX.md updated with the actual contract. |
| F6 | `d02bed4f1` | `a9919123d` | `repair-F6-before.log`: real writer -> staging -> evidence exits 1 on unchanged bytes; `repair-F6-after.log`: 12 pass. Checker requires --variants-dir, resolves the recorded source path there and compares source-relative evidence keys to the staged tree. Documented invocation and all callers updated. |
| F7 | `f4aaea9d5` | `769e6201f` | `repair-F7-before.log`: imported writer result reads as planned; `repair-F7-after.log`: 5 pass. Actual imported writer-to-reader provenance now reports operator. |

Every behavior Fix has a separately committed failing regression before its code repair. F1/F3 also have separately committed follow-up regressions for the real loop/browser boundaries. B added exact-path Test-Change trailers for modifications to matched existing test files. No co-author trailers.

Existing connector fixture expectations were corrected in `1ad998fb3` and `49316b4cf`: criterion 2 requires a declared plan plus the actual missing planned filename, and criterion 7 reserves final.html for loop rounds. The materialization fixture contains variant display names and now runs in round 1. Those are cited contract corrections, not assertions removed to make broken code pass. Final connector suite remains 59/59. Hook checksums regenerated in `df24e0f86` after the last hook-tree edit.

### Handed to A

- **F8 — pre-refine freshness enforcement.** This exceeds B's repair pass: the missing unit must enforce freshness at the actual refine dispatch/admission boundary (including explicit chosen-path overrides and the refined final.html exemption), not only republishing. A should reuse the now-complete dependency hashes and the source-root mapping, prove HTML and transitive-asset edits between accepted review and actual refine dispatch are refused, and prove a fresh review permits the transition. The [check-issue skill](/home/ivan/.codex/skills/check-issue/SKILL.md) permits handing off “work B judges too large for its pass.” No existing accepted summary or refreshed selection hash by itself establishes freshness. No plan/design change is requested.

### Done-criterion proof disposition

1. N=1/N=12 plan CLI and variant-100 pairing: `repair-variant-plan.log` (18 fixture cases plus 2 aggregation tests), `repair-coverage.log` (30 pass). Finalize's active-set instruction and no fixed-count gate retained.
2. Declared/missing/stray plus selected-only sets: coverage fixtures and `repair-publication.log`; new actual no-selection gallery/stager input equality test. Operator selection reader/pairing/staging/evidence covered by hook and connector tests. Finalize and repair instructions continue to consume the reader.
3. Single-candidate not_applicable: `repair-summary.log`; full rendered-review process suite result recorded below when complete.
4. Exclusive selection writer and fork refusal: full hook suite including selection-fields.test.ts; the same real Write/Edit/Bash hooks stay exercised.
5. Operator admission/provenance/real requirements: actual writer-to-reader, writer-to-coverage and writer-to-staging/evidence regressions. Real browser single-imported-artifact review records section_ids [hero], complete HTML/CSS hashes and zero failed requests (`repair-F3-rendered-after.log`). Non-vacuous-review selftest result recorded below when complete. No fake dispatch record added.
6. Outside import closure/root mapping/query/fragment/isolated failure: real import tests and new publication/browser tests. Import negative case still checks prior state and mockups byte-identical after an unresolved required file.
7. Publication freshness and loop exemption: connector tamper/refine cases plus transitive-asset tamper case and final.html gallery regression pass. **Pre-refine freshness remains blocked by F8 and is handed to A.**
8. Blueprint re-entry clearing: full hook suite includes enter-blueprint CLI replay. No clearing changes were needed.

### Checks completed so far

- `bun run hooks:selftest`: 2228 pass, 0 fail across 148 files (115.30s). Repeated after the repair follow-ups: 2228 pass, 0 fail, 18005 assertions (121.14s), `repair-final-selftest.log`.
- `bun run hooks:parity && bun run contracts:verify`: parity 17 pass; contracts ok. The guarded `test_changed` command with the required AKROGON_BASE check also exits 0, satisfying the same parity/contracts aliases. Existing backlink-portfolio warnings are outside this diff.
- `bun run hooks:typecheck`: exit 0, `repair-typecheck.log`. Explicit strict TypeScript checking of the shared dependency module and both new connector test files also exits 0.
- `bun run test:variant-plan`, coverage fixtures, summary checker: exit 0 (`repair-variant-plan.log`, `repair-coverage.log`, `repair-summary.log`).
- `bun run test:lens-connector`: 59/59 fixture cases and 5/5 new tests, including real rendered imported-design review (`repair-lens-connector.log`). The later static-src regression separately passes in `repair-F2-js-src-after.log` and is registered in this same test command.
- `git diff --check`: clean after removing B's introduced whitespace. Working tree clean. Tests clean their isolated fixtures on both success and failure.

No merge checks run. No base comparison needed: every red B regression has a traced cause in the reviewed implementation and turns green with its repair. The real browser test completed normally before and after. The full rendered-review selftest completed normally; its final result and the F2 diagnostic correction are recorded below.

### Final verification and repair head

Final repair head: `deb37c7e7f249f59e253eb083beb488ea78aae8d`. Working tree and diff whitespace checks are clean. F1–F7 are repaired; F8 remains the sole handoff to A.

F2 follow-ups:

- `03356d3e9` preserves missing/outside dependency states as review diagnostics, while admission/import/staging remain strict. The first complete rendered-review run failed `root-absolute` and `two-variants` because B's initial strict hash traversal aborted the audit on missing assets (`repair-rendered-review.log`). This is a traced F2 repair cause, not an unrelated/base failure. After this correction, the identical full command passed all 16 cases (`repair-rendered-review-after.log`). Existing P1 failure assertions were retained.
- `3b95b6468` adds the failing disappearance-of-live-transitive-asset assertion before the strict freshness correction in `03356d3e9`. `repair-F2-missing-live-before.log` fails while intact staged bytes conceal a missing source asset; `repair-F2-missing-live-after.log` passes and the checker returns REVIEW_EVIDENCE_STALE.
- Entry/source-root symlink compatibility regressions introduced by shared traversal were caught in `33038d65c` and `fe59fb31b`, then repaired in `24fa99ad4` and `deb37c7e7`. Logs: `repair-F2-entry-before.log` / `repair-F2-entry-after.log`, `repair-F2-source-root-before.log` / `repair-F2-source-root-after.log`. The entry and source root now normalize together before copying; supported aliases still produce an existing snapshot artifact.

Final results:

- Final required parity/contracts and guarded test_changed command: exit 0, parity 17 pass and contracts ok.
- Final required hooks:selftest: exit 0, 2228 pass / 0 fail, 18005 assertions, 148 files, 118.53s (`repair-last-selftest.log`). Criterion-4 guard/writer and criterion-8 re-entry proofs stay green.
- Final strict source/new-test TypeScript check: exit 0 (`repair-source-final-typecheck.log`). Final selection/import tests: 17 pass / 0 fail (`repair-selection-final.log`).
- Final connector command: 59/59 fixture cases plus 7/7 publication/browser tests (`repair-lens-final.log`). The later source-root alias addition passes in `repair-F2-source-root-after.log` (6 publication tests); it preserves the same successful live browser path.
- `bun run test:variant-review`: exit 0, all 16 real rendered/negative cases plus all 11 summary-state cases pass (`repair-rendered-review-after.log`). The earlier report's interrupted >60s run was insufficient to label this suite an environment hang. The complete run passes when allowed to finish.
- Full renderer artifacts, including screenshots and measured JSON, moved from the script's temporary worktree output to `review-B-rendered-evidence/` in this authoritative leaf. The generated worktree output directory was removed. Isolated test fixtures were cleaned by their success/failure teardown.

All done-criterion proofs were run or inspected at their prescribed boundaries. Criterion 7 remains incomplete specifically at pre-refine admission/dispatch (F8). Its publication tamper/closure and loop-round exemption proofs pass. No operator action or merge check is pending in B's pass. Request check.fix for A's remaining F8 work, not merge.

### Actual phase result

`akrogon phase selection-active-set check.fix --slot B` returned `moved check.fix`. A now owns the remaining F8 implementation and proof.


## 2026-10-07 — B check.review after A check.fix

Prior reviewed/repaired head: `deb37c7e7f249f59e253eb083beb488ea78aae8d`.
Reviewed head: `deca67296aea67697a2023ee2e144624cfe2cc52`.
Scope: only the four-file repair diff in `deca67296` (F8), the affected refine contract and its live callers. No code edits or commits in this review.

F1–F7 remain repaired. F8 now has a pre-application CLI gate in refine Step 1, including explicit overrides. Its accepted-summary comparison and strict complete dependency walk refuse edited HTML, edited CSS and deleted transitive assets in the eight passing self-tests. The existing Step 1 manifest requirement still limits final.html re-entry to a prior refine round. However, the new gate rejects a valid workflow path form, so criterion 7 is not complete for all supported refine inputs.

### F9 — Fresh canonical refine paths are rejected by the new gate

**Fix.** Introduced by `deca67296`, `check-refine-freshness.ts:46–59`.

Realistic source: `skill-dependencies.yaml:64` supplies chosen_variant_path as `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/variant-*-*.html`. Explicit chosen-path handoffs also support that canonical form. The live resolver tests existence using `repoRelative(candidate)` but preserves the original path when assigning handoff inputs (`handoff-resolver.ts:217–222`, `880–912`). The shared active-set reader already resolves `/.spec/` through `resolveRepoPathField`; the new checker does not.

Trace: the new Step 1 command passes chosen_variant_path to the checker. `resolveVariantAbs` treats `/.spec/...` as a filesystem-absolute path rather than resolving it inside the repository. With --variants-dir it falls into the outside-root branch, which additionally refers to undeclared `variantArg` and exits 1 with `variantArg is not defined`. Omitting --variants-dir also retains the incorrect filesystem path. This is a new admission failure for valid, unchanged, accepted review bytes, not a pre-existing check failure.

Proof: `recheck-refine-paths.log` records the real checker against the same production-shaped mockup directory and accepted summary. Filesystem-absolute and `.spec/...` inputs exit 0 with accepted evidence. The equivalent `/.spec/...` input exits 1 with the ReferenceError above. The fixture was created under exported TMPDIR and removed in finally. This path form is grounded in the actual dependency contract and resolver, not only the fixture.

Consequence: a valid round-1 refine handoff halts before applying annotations despite fresh evidence. Hits S4/D10, criterion 7's fresh-review admission outcome, and F8's explicit-override coverage. Resolve canonical repo fields through the existing path helper before containment/hash checks, preserve true filesystem-absolute and variants-relative forms, fix the diagnostic variable, and add a CLI regression for the canonical handoff form showing fail-before/pass-after.

### Verification and trailers

- `bun .claude/skills/design-create-mockup/scripts/check-refine-freshness.ts --self-test`: exit 0, 8/8. Recorded in `recheck-refine-selftest.log`. Its existing cases use filesystem-absolute paths and therefore miss F9.
- Canonical path CLI comparison: absolute and repo-relative controls pass, virtual repo-root form fails. Recorded in `recheck-refine-paths.log`.
- `git diff --check`: exit 0. Worktree clean.
- A's recorded parity, contracts, hook selftest and connector results were inspected. The repair does not change those implementations, so no unrelated broad rerun was needed. B's completed 16-case rendered-review evidence remains applicable to unchanged rendering code.
- Test-Change trailers in `deb37c7e..deca67296`: none. The repair adds inline self-tests in a new script and changes no existing path matched by the test-file rule. No existing assertion, fixture or output was removed.

Verdict: **fix**, for repair-introduced F9. Request check.repair for B's minimal path-resolution repair. No operator action is required.

Actual phase result: `akrogon phase selection-active-set check.repair --slot B --verdict fix` returned `moved check.repair`.


## 2026-10-07 — B check.repair for F9

Start head: `deca67296aea67697a2023ee2e144624cfe2cc52`.
Final head: `60784483094b015fce20216e9a5ce9940c6f1a27`.

F9 repaired with two separate commits:

- `69d3e2207`: adds real CLI regression tests for canonical /.spec and repo-relative paths, real absolute paths, variants-relative paths, nested imported artifacts, root auto-discovery, changed transitive assets, and outside-root refusal. Fail-before: exit 1, 0 pass / 3 fail (`repair-F9-before.log`). Canonical admission and the typed refusal both reached `variantArg is not defined`.
- `607844830`: resolves .spec and /.spec fields through the existing resolveRepoPathField helper, resolves other paths against the supplied root, keeps containment enforcement, and fixes the diagnostic's parameter name. Removes the path-layout regex and unused relative-path return. Registers the new CLI tests in test:variant-review. Pass-after: exit 0, 3 pass / 0 fail (`repair-F9-after.log`). No existing assertion, fixture or recorded output was changed. Neither commit modifies an existing file matched by the test-file rule, so no Test-Change trailer is required.

### Done-criterion evidence

1. Free count and variant-100: test:variant-plan exits 0 (including the newly discovered CLI tests, 5/5) and coverage fixtures exit 0, 30/30. Logs: `repair-F9-plan.log`, `repair-F9-coverage.log`.
2. Declared/selected sets, missing outputs and stray exclusion: reader/pairing fixtures above, connector fixtures 59/59 and real publication tests 6/6 all exit 0. Logs: `repair-F9-connector.log`, `repair-F9-publication.log`.
3. Single-candidate not_applicable and acceptance: check-review-summary --self-test exits 0, 11 cases (`repair-F9-summary.log`).
4. Writer exclusivity and fork refusal: hooks:selftest exits 0, 2228 pass / 0 fail, 18005 assertions, 148 files, 116.66s (`repair-F9-selftest.log`). Dedicated selection/import tests also exit 0, 17/17 (`repair-F9-selection.log`).
5. Operator admission and provenance: dedicated selection/import tests above pass. Inspected the prior completed 16-case rendered-review proof and its retained measured artifacts, including single-no-requirements and imported-design rendering. That renderer, admission and provenance code are unchanged by F9, so their completed browser evidence remains applicable under the rerun rule. Evidence: `repair-rendered-review-after.log`, `review-B-rendered-evidence/`.
6. Outside import, full closure and atomicity: selection/import tests plus publication tests above pass, including missing dependency and source/entry alias cases. No import or closure implementation changed.
7. Pre-refine freshness and loop exemption: check-refine-freshness --self-test exits 0, 8/8 (`repair-F9-freshness.log`), and the new CLI tests pass for fresh canonical paths with and without an explicit root, refuse changed transitive bytes, and preserve root containment. Connector freshness/refine-round cases pass. test:mockup-refine exits 0 for the two-round baseline (`repair-F9-refine.log`). F8 and F9 are now satisfied.
8. Blueprint re-entry: the complete hook suite above passes its selection-clearing replay case.

### Required checks and final state

Required parity/contracts and the guarded test_changed command exit 0. The guarded log captures parity 17/17 and contracts: ok (`repair-F9-test-changed.log`). The unchanged optional backlink output-shape warnings remain warnings. Explicit strict TypeScript checking of the changed checker and its new test exits 0 (`repair-F9-source-typecheck.log`). git diff --check exits 0 and the worktree is clean.

No merge checks were run in this repair pass. No Fix, operator action, Handed to A item, or reusable B Nit remains. Request merge.

Actual phase result: `akrogon phase selection-active-set merge --slot B` returned `moved merge`.


## 2026-10-07 — B solo merge, attempt 8d8998ce-2b2c-403c-9ac1-749990bb7b3f

Prior reviewed head: `60784483094b015fce20216e9a5ce9940c6f1a27`. Old base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Rebase target and refreshed AKROGON_BASE: `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b` (origin/main). Resolved head: `85f6f9711f96e1adf73d43ae2fe6d57d6bb9c926`. Range comparison is saved in `merge-range-diff.log`.

Main deleted pretool-bash-astro-init.ts and replaced it with pretool-bash-lease.ts. Resolved the modify/delete conflict by retaining main's live lease observer and moving this leaf's forked selection-writer refusal there, retargeting the added selection test to the live hook. Lease refresh/fail-open behavior for unrelated commands is preserved. Both true behaviors pass 18/18 combined selection/lease tests. Checksum conflicts retained the target's entries during replay, followed by regeneration after all hook writes. No existing assertion or fixture was removed. No auth or network fixture grant is needed for these local checks.


### F10 — Required schema-version merge gate refuses selection fields

Rebase target: `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b`. Tested head: `85f6f9711` (resolved solo rebase).

The required framework:verify merge check reports `SchemaVersionBumpRequired` from test:schema-version-bumps, with unbumped_paths containing `.claude/schemas/state-workspace.schema.yaml` and repair text requiring a top-level version bump. The leaf adds selected_artifact_path, selected_artifact_hash and selection_log while retaining version `1.1.1`. This is a leaf-caused producer-contract change, not an unrelated base defect.

Standalone `AKROGON_BASE=d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b bun run test:schema-version-bumps` also exits 1, recorded in `merge-schema-version.log`. Full framework output is in `merge-framework-verify.log`; the configured no-exit-on-error suite is being allowed to finish before the repair handoff.

All configured ordinary checks already completed with exit 0: parity, contracts, test, guarded test_changed, and selftest (2190 pass / 0 fail, 148 files, 99.76s). Individual results are recorded in merge-parity.log, merge-contracts.log, merge-test.log, merge-test_changed.log and merge-selftest.log.


### Final merge-check result

`bun run framework:verify` completed with exit 1. Its sole failed child is `test:schema-version-bumps`, refusing the unchanged top-level version in state-workspace.schema.yaml. The framework fast group completed green. The remaining core commands completed, including 145 rendering tests, 59 connector fixtures and real imported-design browser tests, all 16 rendered variant-review cases, 11 summary cases, 8 refine freshness cases and 3 new canonical-path CLI tests. The final variant-review group completed in 503.09s. See `merge-framework-verify.log`.

The generated rendered-review artifacts were retained as `merge-rendered-evidence/` and their worktree output directory removed. The suite-created untracked Python __pycache__ was removed. No source changes were made after the tested head `85f6f9711f96e1adf73d43ae2fe6d57d6bb9c926`.

F10 requires a schema version bump for the added selection fields, followed by the schema producer check and the configured checks. This is a merge-check repair for A, not an operator action. No merged --check or push was attempted because the required merge gate is red. Request check.fix under attempt `8d8998ce-2b2c-403c-9ac1-749990bb7b3f`.

Actual phase result: `akrogon phase selection-active-set check.fix --slot B --attempt 8d8998ce-2b2c-403c-9ac1-749990bb7b3f` returned `moved check.fix`. No push or completion occurred, so no broadcast applies.


## 2026-10-07 — B check.review after F10 repair

Prior reviewed/rebased head: `85f6f9711f96e1adf73d43ae2fe6d57d6bb9c926`. Reviewed head: `4f0aaba1402addbf7c78234956a31dd35b2b6c8c`. Inspected only A's repair diff: one line changing state-workspace.schema.yaml's version from 1.1.1 to 1.1.2. The selection fields and runtime behavior are unchanged. No documented behavior changed and no AREA.md is affected.

F10 is repaired. `bun run test:schema-version-bumps` exits 0, records preVersion 1.1.1 and postVersion 1.1.2, and reports zero unbumped_paths for both index and worktree. Evidence: `recheck-F10-schema.log`. The same gate previously exited 1 in `merge-schema-version.log`, establishing fail-before/pass-after.

`bun run hooks:parity && bun run contracts:verify` exits 0, parity 17/17 and contracts: ok (`recheck-F10-checks.log`). The existing backlink output-shape warnings remain warnings. git diff --check exits 0 and the worktree is clean. The prior full framework check's other passing results remain relevant to this version-only repair. No full merge check was run in this review pass.

Test-Change trailers in `85f6f9711..4f0aaba14`: none. The repair modifies no test-file-rule path or assertion, fixture or recorded output. F1–F9 remain satisfied, with no new repair-introduced defect, open operator action or reusable B Nit. No code edits or commits were made during review.

Verdict: **ready**. Request merge.

Actual phase result: `akrogon phase selection-active-set merge --slot B --verdict ready` returned `moved merge`.


## 2026-10-08 — B solo merge, attempt 06de5927-779b-4311-849a-5c3edabd6940

Prior reviewed head: `4f0aaba1402addbf7c78234956a31dd35b2b6c8c`. Old base: `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b`. Fetched and rebased onto `a1805af10e1013460b5c0891f6a5ec7373049cc8` (origin/main), then refreshed AKROGON_BASE. Resolved head: `4ea5e87628c916fb9549dcc02ce2ad2fe0338b81`. `merge2-range-diff.log` records the required old/new range comparison.

Resolved index.ts validation-order comment by keeping main's removed placeholder gate and this leaf's selection guard. Runtime hunks merged mechanically. Resolved generated checksum conflicts by regenerating after the last hook write, retaining all current hook entries (`merge2-checksums.log`). The schema bump to 1.1.2 is retained. No assertion or fixture was removed. Worktree started clean. Local tests require no auth grants.


### Merge2 checks and interrupted merge gate

Tested head: `4ea5e87628c916fb9549dcc02ce2ad2fe0338b81`. Rebase target and refreshed AKROGON_BASE: `a1805af10e1013460b5c0891f6a5ec7373049cc8`.

Every configured ordinary check completed with exit 0: parity, contracts, test, guarded test_changed, and selftest. Hook selftest: 2292 pass / 0 fail, 156 files, 151.86s. Evidence: merge2-parity.log, merge2-contracts.log, merge2-test.log, merge2-test_changed.log, merge2-selftest.log.

Required merge command `bun run framework:verify` terminated with exit 143. Final output:

```text
framework:verify:core | Signaled: SIGTERM
error: script "framework:verify" exited with code 143
```

The fast group completed green. The schema producer gate reports empty unbumped_paths, so F10 remains repaired. The rendering suite completed with 145 pass / 0 fail. No failed assertion, TypeScript error or child exit-code failure is reported before the interruption. The final variant-review browser group had not completed and was executing its low-contrast fixture at the last process inspection. No framework/browser process remained after termination. The source or sender of SIGTERM is not established by the log, so this is an incomplete execution, not evidence of a code defect or a base defect. Full evidence: `merge2-framework.log`.

Retained partial browser artifacts in `merge2-rendered-incomplete-evidence/` explicitly as incomplete evidence. Removed their worktree output directory and the suite-generated untracked Python __pycache__. The worktree is clean and no code changed after the tested head.

The required full merge gate has no successful terminal result. Per merge-issue's red-check ending, request check.fix under attempt 06de5927-779b-4311-849a-5c3edabd6940. The repair owner should investigate the termination and obtain a completed configured gate run. No speculative source change is justified by this signal alone. No merged --check, push or completion was attempted.

Actual phase result: `akrogon phase selection-active-set check.fix --slot B --attempt 06de5927-779b-4311-849a-5c3edabd6940` returned `moved check.fix`. Nothing was pushed or completed. No broadcast applies.


## 2026-10-08 — B re-check after interrupted merge-gate follow-up

Prior reviewed/rebased head and reviewed head are both `4ea5e87628c916fb9549dcc02ce2ad2fe0338b81`. The repair range is empty. A changed no code, test, assertion or fixture. No documented behavior changed, no AREA.md is affected, and there are no new Test-Change trailers to assess.

Inspected implementation/report.md and the complete `merge2-verify/framework-verify-A.log`. A reran `AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8 bun run framework:verify` on this unchanged head. The log records all 10 configured fast children and all 129 configured core children completing, with no missing command, failed assertion, TypeScript error, signaled command or nonzero child exit. Fast group completed in 164.59s and core group in 1989.75s. The final core terminal result is `Done in 1989.75s`, after the last invariant-adherence command.

The formerly incomplete browser group now completes in 503.24s: 16 rendered cases, 11 summary cases, 8 freshness cases and 3 canonical-path CLI tests pass. The schema-version gate remains green with empty unbumped_paths. This completes the missing execution evidence. The previously green ordinary checks on the exact same head remain applicable.

The report attributes the SIGTERM to concurrent-suite resource contention. The available evidence shows correlation, not the identity or cause of the terminating signal. That cause remains unconfirmed and does not invalidate the subsequent complete green run. No code defect or operator action is established.

F1–F10 remain satisfied. No repair-introduced defect or reusable B Nit exists. Worktree and git diff --check are clean. No code changes, commits, or merge-check reruns were made in this review pass because the head is unchanged and the missing full-run evidence is now present.

Verdict: **ready**. Request merge.

Actual phase result: `akrogon phase selection-active-set merge --slot B --verdict ready` returned `moved merge`.


## 2026-10-08 — B solo merge, attempt cb8bb527-01ed-4df4-99e0-73da3c609774

Prior reviewed head: `4ea5e87628c916fb9549dcc02ce2ad2fe0338b81`. Old base: `a1805af10e1013460b5c0891f6a5ec7373049cc8`. Fetched and rebased onto `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0` (origin/main). Refreshed AKROGON_BASE matches that target. Resolved head: `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Required old/new comparison: `merge3-range-diff.log`.

Main changed hook/log-contract implementations, so prior successful checks cannot establish this integrated head. All source commits replayed mechanically. The sole conflict was generated checksums; regenerated from the complete hook tree after the last hook write (`merge3-checksums.log`). No assertion, fixture or recorded output was altered during rebase. Worktree began clean.


### Merge3 green checks

All configured ordinary checks completed with exit 0: parity, contracts, test, guarded test_changed and selftest. Hook suite: 2347 pass / 0 fail, 160 files, 156.27s. Evidence: merge3-parity.log, merge3-contracts.log, merge3-test.log, merge3-test_changed.log and merge3-selftest.log.

Required `bun run framework:verify` completed with exit 0 on `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Fast group completed in 170.38s and core group in 1951.04s. Every configured child has a completed successful result. The full variant-review group completes in 503.67s, including all 16 rendered cases, 11 summary cases, 8 freshness cases and 3 canonical-path CLI tests. Schema producer gate stays green. Full result: merge3-framework.log.

Retained completed browser artifacts as merge3-rendered-evidence/. Removed their worktree output directory and the suite-created untracked Python __pycache__. No code changes followed the tested head. git diff --check is clean and no scoped change is outstanding. There are no configured advisories or unresolved B findings.

Lifecycle pre-push check returned `ok` for attempt cb8bb527-01ed-4df4-99e0-73da3c609774 and tested head e077b26b850e1f83bc53cf3be1a7e827193283c1. Completion owner phase-outcomes briefs were read in this session and gathered in merge3-completion-briefs.md before push.

Actual phase result: `akrogon phase selection-active-set merged --slot B --attempt cb8bb527-01ed-4df4-99e0-73da3c609774` returned `moved merged` with exit 0. The lifecycle command owned the push and state move. It printed no issue complete or epic complete line, so no broadcast applies to this leaf merge.
