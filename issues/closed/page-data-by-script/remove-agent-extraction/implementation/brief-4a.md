# Implementation brief 4a: blueprints, orchestrator docs and repair lanes (U4a)

Worktree: `/home/ivan/.akrogon/worktrees/framework/remove-agent-extraction-u4` (all reads/edits here only). Leaf branch base commit: `d9da60ecf9302a6c71e1114d068d124574b6cb16`.

## 1. Goal

Re-skill the website extraction phase to the zero-unit vacuum phase, delete the website extraction rewrite/repair lanes from orchestrator docs, and clean mirror references out of the remaining docs/proof writers (leaf plan decisions D3, D4, criteria 2, 4 and the criterion-1 doc pins unit 1 does not own).

## 2. Numbered acceptance criteria

1. In `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` and `.claude/workspaces/global/blueprints/_template.md`: the phase `development-data-extraction` no longer carries `skill: dev-extract-batch` — in the three website blueprints it is re-skilled to `skill: dev-build-astro` keeping `parallelizable: true` and its scope, because the phase survives as the zero-unit vacuum phase (with zero extraction units the batch-lane advance already no-ops and the finalize output_dir close sweep runs; `dev-build-astro` declares `parallel_mode: internal` so a parallelizable phase re-skilled to it stays schema-valid). In `_template.md` the extraction phase is DELETED entirely instead (the template is website-flavored; check what the template actually models first — if it is generic with both lanes, mirror the website-blueprint re-skill instead and report the choice with evidence). No other phase in any blueprint changes. Every prose mention of dev-extract-batch in these four files (phase tables, narrative sections like line 633/1218/1234/1429 in local-business-website.md) is removed or rewritten to the spine-derivation flow; the landing blueprint `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` is NOT yours and must not be touched.
2. `.claude/workflow/orchestrator/parallel.md` "### Selected-page rewrite" section: (a) it gains a sentence stating the website lane extracts nothing and goes straight to the build entry (the pin regex is `/website lane extracts nothing/i` — use that exact wording or a clear equivalent containing it), (b) every remaining sentence coupling extraction rewrite/sync/finalize/approved-save to website pages is removed or re-scoped to the agent-extracted offer lane (the pin checks sentences containing both "website" and extract/finalize/approved unless they contain "extracts nothing"/"derived"/"never agent-extracted"/"no extraction"), (c) `approved-page-data` never appears in the section. Note step 3 today already reads "When the website extraction manifest has `units: []`, go directly to step 5" — the rewrite should make the website lane unconditionally skip extraction (the manifest IS always empty on the website lane now) while keeping the offer-lane extraction rewrite exactly as written. Keep the repair-exit sentence "For a derived file, correct the authoritative writer page or composition." verbatim elsewhere in the file (pin asserts it).
3. `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`: remove the write-batch lane's extraction steps — line ~166 currently routes through "extraction rewrite + sync, data-extraction-finalize rerun, approved-page-data save"; it must route through Selected-page rewrite steps 1-5 as parallel.md defines them AFTER your parallel.md edit (writer re-spec/rewrite/review, then build entry — no extraction, no finalize, no approved save). Line ~167's design-compose-batch lane drops its extraction-rows/`--units` matching instructions (that matching existed to re-extract; with derivation the build entry covers it). The file must never name `dev-extract-batch`, `extraction rewrite`, `data-extraction-finalize` or `approved-page-data save` afterwards, and must still name Selected-page rewrite and the build entry in the write-batch lane (pin regexes: `/write-batch[\s\S]{0,600}Selected-page rewrite/` and `/write-batch[\s\S]{0,900}build entry/`).
4. `.claude/hooks/tests/page-data-guidance.test.ts` line ~87: remove the carve-out line `const stripped = text.replace(/src\/offers\/<slug>\/data\/_approved/g, '');` and any `_approved` reference in that test — the read-model files it scans no longer carry mirror paths, so stripping the mirror literal is unnecessary. Verify the scanned read-model files genuinely contain no `_approved` before removing the carve-out; if one does, fix the read-model file only if it is docs (grep first; report what you find), otherwise return a mismatch.
5. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`: the offer privacy file is read at `src/offers/<slug>/data/pages/privacy.json`, never `data/_approved/pages/privacy.json` (check current text; fix whichever line names the mirror path).
6. `.claude/workflow/scripts/lib/blueprint-fixture.ts` and `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`: strip `_approved` planting/reading — the fixtures they build carry derived data at the spine paths. These are proof/fixture writers: adapt them minimally so dependent tests pass (find consumers by grepping the script names in test files; run those tests).
7. `.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts`: same strip — check how it plants or reads `_approved` and migrate to the derived path.
8. `.claude/hooks/tests/phase-decomposition-rules.test.ts`: update whatever assertions pin the old blueprint extraction phase shape (grep for dev-extract-batch/extraction in it first) so they assert the re-skilled vacuum-phase shape instead. If it has no such assertions, leave it and report.
9. `package.json`: remove the `test:approved-page-data` entry (line ~105) and its reference inside `framework:verify:rest-b` (or whichever aggregate script names it — grep). Careful: `test:check-extracted-entries` stays (another unit's mechanism but the entry stays regardless).
10. Removal-pins criterion-2, 4, 5-doc pins flip green; the pins you own in criterion 1 (`page assembly reads the offer privacy file at the working path`, `fixture and proof writers no longer plant or read the mirror` for the two scripts and offer-privacy runner, `page-data-guidance no longer carves out an offer mirror path`) flip green. Pins owned by other units stay red; ignore those. NOTE: the pin `fixture and proof writers` also reads `writer-proof.test.ts` which unit 5 deletes — not your concern.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-detail-2.md` and `scout-extract-batch.md` (read-only).
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/plan.md` decisions D3/D4.
- `.claude/workflow/orchestrator/parallel.md` whole Selected-page rewrite + Round Dispatch sections.
- The four blueprint files' extraction-related regions.
- `.claude/hooks/tests/removal-pins.test.ts` (read-only green target).

## 4. Change list and needed interfaces

Owned paths: the four blueprint files; `parallel.md`; `finished-site-review.md`; `page-data-guidance.test.ts`; `page-assembly.md`; `blueprint-fixture.ts`; `run-formspark-build-wiring-proof.ts`; `offer-privacy/run-fixtures.ts`; `phase-decomposition-rules.test.ts`; `package.json`. Do NOT edit: `advertising-landing-page.md` (kept-lane proof — must stay untouched), `check-extracted-entries.js` and its corpus, `coverage.md`/`content-extraction.md` (unit 1), outcome-evaluator files, emdash tree, anything under `fixtures/`, `dev-extract-batch` skill tree.

Chunks that must land first: none (parallel with all other units; edits are disjoint). Shared test resources: none.

Commits: 1-3. Test-file commits carry `Test-Change: <exact path> <source and reason>` trailers (page-data-guidance.test.ts, phase-decomposition-rules.test.ts, and any fixture/proof writer that counts as a test file under `src/test-files.ts` — check the path rule).

## 5. Do-not, reasons and exceptions

- Do not touch the landing blueprint or any kept-lane behavior — it is the proof the lane survives. Exception: none.
- Do not delete the extraction PHASE from the three website blueprints — it survives re-skilled; deleting it would break phase ordering the pin checks. Exception: `_template.md` per criterion 1's evidence rule.
- Do not rewrite parallel.md's offer-lane extraction steps — they are kept behavior; only website coupling goes. Exception: none.
- Do not run `git stash`; WIP-commit then `git reset --soft d9da60ecf9302a6c71e1114d068d124574b6cb16` and recommit. Exception: none.
- Return a mismatch with evidence instead of changing scope. Exception: a revised brief from A.

Restating: the exclusions protect the kept lane and parallel workers; only A authorizes deviations.

## 6. Ordered steps

1. Read the inventory files and target files; build the exact edit list per file.
2. Edit the blueprints (criterion 1); verify with grep that no dev-extract-batch mention remains in the four files.
3. Edit parallel.md (criterion 2) — the most delicate step; read the pin regexes in removal-pins.test.ts first and test your text against them mentally.
4. Edit finished-site-review.md (criterion 3).
5. Edit the smaller surfaces (criteria 4-8) and package.json (criterion 9).
6. Run targeted commands; iterate.
7. Commit(s) with trailers; report.

Advisory size: about 12 files, under 60 turns. Beyond that, mismatch.

## 7. Commands

Via `akrogon run-check --name <label> -- <cmd>`, citing printed `check <label>: <exit> <path>` lines:

```
akrogon run-check --name u4a-pins -- bun test --isolate .claude/hooks/tests/removal-pins.test.ts
akrogon run-check --name u4a-guidance -- bun test --isolate .claude/hooks/tests/page-data-guidance.test.ts
akrogon run-check --name u4a-decomp -- bun test --isolate .claude/hooks/tests/phase-decomposition-rules.test.ts
akrogon run-check --name u4a-offer-privacy -- bun test --isolate .claude/skills/dev-build-astro/test/offer-privacy/*.test.ts
```

For blueprint-fixture and formspark consumers: grep the test files first, run the consuming suites you find (name them u4a-<consumer>). Verify no dangling references with `rg 'approved-page-data'` and `rg '_approved'` limited to your owned files — zero hits outside removal-pins.test.ts.

## 8. Done-when, evidence and report

Done when criteria 1-10 hold and your pins are green. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check-label log citations>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
