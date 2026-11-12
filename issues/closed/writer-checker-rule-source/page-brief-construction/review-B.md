# Slot B review: page-brief-construction

Date: 2026-11-11
Phase: check.review, initial blind review
Base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`
Reviewed head: `5b9b40871e4f15d668e7fa3e9d0d65bea90b2d26`
Verdict: **fix**

## Fixes

### F1. Repair briefs can read dilutors from before the current verify run's committed swap

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2529`.

Source and trace: the real predeploy dilutor-refresh flow loads `site.dilutorsBySlug` in `loadSite` (444), then calls `applyDilutorResolutions` (2751). When a choice's source body already carries the replacement, that function writes the replacement to `dilutors.json` (1311) and records the applied outcome, without refreshing the site's map. If that page also needs a review or paragraphs repair, the new adapter passes the old map to `pageBrief`. This is a reachable combination of a completed link repair and incomplete page evidence, using the existing real-assembly swap-chain integration.

Consequence today: the emitted repair brief tells the writer the old URL is assigned even though the current record contains the replacement. This violates brief criteria 2 and 3 and plan D3/D6's current-record claim. The existing swap chain ends with no residual page finding, so it does not inspect a repair brief after resolution commits.

Reproduction: in the existing `dilutor swap repair chain: choice unit -> swap repair on real assemble -> applied outcome, no finalize` case, after successful assembly and before pass 3, set the page evidence's `meta_description` to an empty string. Run verify, load the residual page repair brief, and compare its `dilutors` with the current `dilutors.json` row projected to `{url,title}`. Verify succeeds and emits `meta_description_missing_or_invalid`, but the comparison fails:

```json
{"currentDilutors":[{"url":"https://new.example/a","title":"Old Resource"}],"repairDilutors":[{"url":"https://old.example/res","title":"Old Resource"}]}
```

Evidence: `check pb-review-current-dilutors: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-review-current-dilutors-1794403865789-2695523.log`.

Repair: make construction consume the post-resolution records, and keep this residual-repair scenario as the regression proof. This is a product defect, not missing proof machinery.

### F2. Dilutor-choice title still has two constructions with different values

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2556`.

Source and trace: for a pending `dilutor_refresh` idea, prep's real producer constructs `title: 'Dilutor choice ' + idea.idea_id` (`prepare-briefs.ts:577`). Repair instead uses `title: 'Dilutor choice ' + bucket.slug`, where the slug already contains `dilutor-choice-<cycle>-<idea>`. Both pass those different fields to the shared builder. The base-produced prep snapshot for `cycle-1` / `idea-d1` records the producer's actual title.

Consequence today: a choice repair changes a shared field even with unchanged idea records. Prep emits `Dilutor choice idea-d1`, while repair emits `Dilutor choice dilutor-choice-cycle-1-idea-d1`. This violates the brief's three permitted differences and criterion 2's shared-field equality for every fixture kind. Plan D6 retained the old synthesized title formula, but that decision does not satisfy the brief. The schema-validity test checks identity and update fields, so it misses this difference.

Reproduction: run the existing `a dilutor-choice repair brief validates against the page brief schema` case and compare its title with the prep producer's title for the same idea. The committed byte-baseline snapshot is an independent producer reference, not the helper under test. The comparison fails with the two values above.

Evidence: `check pb-review-choice-title: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-review-choice-title-1794403905728-2776232.log`.

Repair: derive the choice fields from the same idea record as prep, preserving prep bytes, and prove shared-field equality for the choice route. Do not replace the producer expectation with the repair formula.

## Verification audit

- Read brief, design, plan, implementation report, full product diff, changed tests, baseline fixture construction and referenced snapshot. Reviewed the live prep/verify phase docs, skill entry point, quickref's brief contract, page schema, both input adapters, ranking inventory and real dilutor resolution/assembly flow. No `AREA.md` is changed. The documented invocation and writer-field contracts remain valid.
- The builder extraction preserves prep's field order and values. Saved window precedence, absent direction support, schema validation, topic bindings and update handling remain in place. Chrome and display branches are unchanged.
- Read back kept logs with `akrogon log`. The current-head `pb-suite-head` run reports **797 pass, 0 fail, 38 files** after the final test and product changes. It runs `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts`, covering the planned files without filtering. No leaf change skips or disables a planned test or runner.
- `check cheap: 0 .../implementation/check-cheap-1794403688814-2454353.log` records the configured install, ownership guard and `framework:verify:cheap` check. The report says cheap includes `test:satellite-content`, but the current package runs that suite in `framework:verify:rest-d`. This is not missing evidence here because `pb-suite-head` separately ran the entire current suite. No configured check was red.
- `pb-c5-post` proves prep byte identity. `pb-v-post` proves the four added criterion cases. Read the base T2/T4 failures and the deliberate-break T1/T5 failures. The deliberate break turns both prep and repair tests red. The report's T6 phrase “10-entry list” describes diff lines, not ten dilutors. The actual expected list has two entries. This does not change the proof.
- The two review proofs reused temporary copies of the existing integration tests with absolute imports and the extra assertions described above. Product and committed tests were never edited. The first proof ran the configured setup under the install lock before using dependencies. Both ran through `akrogon run-check`, ended normally with completed check lines, and their logs were read back. These failures directly exercise leaf criteria and are not unrelated base reds.
- No paid or live operation was launched. There are no grants or count bounds for this leaf. All 31 kept `check-*.log` files match 31 `check_end` records in `issues/timings.jsonl`, with no missing or unexplained files.
- No proof-command correction, lesson removal, or changed documentation pointer is present. No operator action or Nit is held. No full check rerun was needed for an unchanged head with current evidence.

## Test-Change trailers in base..HEAD

1. `c4911de825`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds four criterion cases, rewrites the direction/voice repair assertion against the current direction file, rewrites the contact_form_fact case to assert stale-field drop, and re-plants the schema-invalid halt on a manifest slug the brief schema refuses; source: leaf plan T1-T4, U1-U3`
   Accepted: the brief's current-record rule replaces snapshot expectations, while the invalid composed-brief halt remains exercised through the actual schema boundary.
2. `c4911de825`: `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts adds the byte-for-byte baseline case plus fixture; source: leaf plan T5, brief criterion 5`
   Accepted: adds an independent base-produced snapshot test and removes no existing expectation.
3. `05379d6185`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds dilutors.json rows matching the manifest's placed dilutor in the swap-chain and withdrawn-suppression fixtures; source: production link-allocator always writes the row for a placed link and the brief dilutors field now derives from current records per leaf plan D5`
   Accepted: `link-allocator.ts:243` emits each page's assigned URL/title/source/time row, and `applyDilutorSwaps` updates the URL in that record. These fixture corrections preserve existing behavioral assertions and model the real allocator output.

Checked the changed-file rule in akrogon's `src/test-files.ts`. All modified pre-existing test files have the required trailers. Baseline JSON files and the baseline helper are new files.

## 2026-11-11 check.repair

Started from reviewed head `5b9b40871e4f15d668e7fa3e9d0d65bea90b2d26`. Read both initial reviews. A held only N1 (unused import), so the repair scope is B's F1 and F2. No locked decision, test-expectation correction, live action, missing machinery or operator action needs a handoff. The plan now has the required dated implementation note tying post-resolution records and choice fields to brief criteria 2/3 and the three permitted differences.

### F1 repaired

- Reproduction commit `8da7c06a2`: a completed replacement body with a pending choice and incomplete page metadata enters the real verify boundary. Verify commits the new dilutor URL, then emits a residual repair. The regression independently expects that replacement in both the current record and the brief.
- Product commit `74f9672c4`: `applyDilutorResolutions` refreshes the site's writer-facing map from the exact parsed record it commits. Loading and refreshing use the same projection, so all consumers of that site's map see current URL/title pairs without leaking allocator-only fields into briefs.
- Search result: this module loads that map once, and `applyDilutorResolutions` is its only in-run dilutor record writer. Refreshing there covers both page checks and repair construction, including newly inserted source-page rows. No extra reread or fallback was added.
- Red on unchanged product: `check pb-f1-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-f1-red-final-1794404194132-3241812.log`.
- Green after repair: `check pb-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-f1-green-1794404212552-3262598.log`.
- Both commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'a residual repair after a completed dilutor swap'`. The initial `pb-f1-red` additionally ran setup under the configured lock. Its uncommitted test named a nonexistent erased type, corrected before the final red run and reproduction commit. Both red runs reached the same URL mismatch.

### F2 repaired

- Reproduction commit `bd6f31ff3`: adds one assertion to the planned choice-schema case, comparing its title with the independent base-produced prep snapshot for the same idea. No existing expectation changed.
- Product commit `df55a288f`: `dilutorChoiceFields` owns the shared choice field construction for prep and repair. Repair finds the original idea record by the existing unit-ID match and reuses that entry for its update block. Prep's bytes remain governed by the unchanged baseline test.
- Search result: the `Dilutor choice` title formula now exists only in `page-brief.ts`, called by both producers. Choice buckets originate in `choiceBucket` with the open cycle and original idea ID, so the matching idea is an upstream invariant. No fallback title or new refusal was introduced.
- Red: `check pb-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-f2-red-1794404242676-3292862.log`.
- Green: `check pb-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-f2-green-1794404275885-3338365.log`.
- Both commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'a dilutor-choice repair brief validates'`. Read all four cited red/green logs back through `akrogon log`.

### Repair trailers

- `8da7c06a2`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the F1 residual repair case after a completed dilutor refresh; source: real predeploy choice-to-swap flow commits dilutors.json before repair construction, while incomplete page evidence still requires a repair`
- `bd6f31ff3`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the F2 choice-title comparison against independent base-produced prep output for the same idea; source: prepare-briefs resolveSiteIdeas emits the original idea ID in the title and brief criterion 2 requires the same current shared fields in repair`

Only the two bug reproductions were written in this pass. Product fixes are separate commits. No docs or index change is required. A's unused-import Nit remains deferred and has no reusable lesson held by B.

### Planned proof reruns on repaired head

Repaired head: `df55a288f` (base unchanged at `ffa7d3117b`).

- `check pb-repair-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-repair-suite-1794404329327-3356656.log`: `bun run test:satellite-content` executes the unfiltered planned test files plus the rest of the satellite-content suite. **798 pass, 0 fail, 38 files**. This includes the planned proofs written by A, both bug reproductions, schema validation, fixed windows, absent direction, stale-record refresh and prep byte identity. No test or helper changed after this run.
- C6 was rerun because the construction and its callers changed. Temporarily changing only the shared construction's `dilutors` field to `[]` makes the planned repair proof T1 and prep byte proof T5 fail. The original file was restored in a `finally` block, byte for byte.
- `check pb-c6-repair-t1: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-c6-repair-t1-1794404355150-3512394.log`.
- `check pb-c6-repair-t5: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-c6-repair-t5-1794404355817-3515224.log`.
- `check pb-c6-repair-restored: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-pb-c6-repair-restored-1794404364326-3529932.log`: both planned tests pass after restoring the construction. All four logs were read back through `akrogon log`.

All six criteria have current evidence. Both Fixes are repaired, there are no items handed to A and no operator actions. No paid/live operations, grants, or count bounds were used. The worktree is clean and no temporary proof helper remains.

Final configured verification: `akrogon verify` reports `verify leaf df55a288f9b0905fd0d07de6c132b9c4c11f048d: green`. Receipt recorded on the committed repaired head. `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/page-brief-construction/implementation/check-cheap-1794404423633-3581864.log` was read back with `akrogon log`; typechecks, lint and the configured checks completed. No merge checks were run in this seat.
