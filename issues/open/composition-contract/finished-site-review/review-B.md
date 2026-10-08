# Review B

Date: 2026-10-08
Phase: check.review (initial, blind)
Base: `286235e6e7d27ff78da601d7eb83c551466aa106`
Reviewed head: `5f2a98095d6fc65a45a4f0bf3bd4e4092a54315c`
Verdict: **fix**

Read brief, design, plan, implementation report, affected skill/blueprint contracts, capture implementation, routing implementation, fixture recording and tests. Debate is disabled, so positions-B/rebuttal-B do not exist. No peer review read. No code changed or committed.

## Fixes

### F1: The acceptable fixture has no model-judgment proof

Source/criterion: brief done-criterion 2 and plan acceptance criterion 2 explicitly require the known-acceptable fixture to produce no findings. Criterion 4 requires a filled `unproven` record for both cases.

Trace: `finished-site-review.test.ts:33` loads only `recordings/review-unacceptable`; its acceptable-case test at line 391 invokes `SITE_REVIEW_CAPTURE_STUB=1`. `site-capture.ts`'s stub writes empty measurement arrays and a 1x1 PNG, without judging anything or writing site-review/findings. The recording driver fixes its input to `unacceptable/dist`. There is no acceptable-case site-review.json or real judged result in the committed artifacts.

Consequence today: green tests establish an acceptable route census, not that the new review accepts a correct site. The report's claim that every criterion is proven is unsupported. Record a real acceptable review through the consumer, preserve its empty findings and filled unproven record, and replay that evidence. The existing unacceptable recording also explicitly lacks component-library HTML, so it does not prove review of component internals.

### F2: Composition and writer repairs inherit assembly units and output roots

Source: real `development-render-verify` findings whose owner is `design-compose-batch` or `write-batch`, both expressly emitted by the new producer table. `finished-site-review.md:123` resolves every batch producer through the page-assembly derivation in `render-coverage.md`.

Trace: assembly prep `prep/compute-batch-assignments.md:138` emits `unit_type: page`, `path: src/pages/*.astro` beneath the Astro project. Composition prep `design-create-compositions/subroutines/prep/page-planner.md:138` emits `unit_type: custom|template`, `path: custom/*.json|templates/*.json` and the composition read keys. Writer prep `write-content/subroutines/prep/init-manifest.md:75` emits writer unit types, Markdown paths and writer spec paths. The new mapping specifies only assembly unit_id/path and assembly spec resolution; it does not switch to either owner's manifest, copy the required composition read keys, or change output_dir. `parallel.md` copies the envelope verbatim when filtering producers. `batch-lane.ts:395` derives each output path from that unchanged root and unit path.

Consequence today: a writer/composition repair targets an Astro page with assembly identity/spec instead of its owning Markdown/JSON artifact. Required composition reads are missing, and a template finding cannot resolve to its family unit correctly. The recording masks this because every actual finding names dev-assemble-batch, and its fabricated compose handoff points to the assembly manifest. Contrary to the report, no test proves valid design-compose-batch/write-batch repair handoffs.

Hits brief criterion 3, plan D6/D7 and acceptance criterion 3. Derive producer-specific units, specs, required reads and output roots, then verify the resulting handoffs against each real batch contract.

### F3: Missing-action judgment excludes the composition omission it must catch

Source: a service page whose purpose needs a contact action but whose approved composition omitted it. The binding design explicitly assigns review of page purpose to this agent and forbids self-certification by the composer.

Trace: `finished-site-review.md:75` checks for an absent action only “when the approved design shows it” and compares only declared actions. Its producer table at line 90 separately routes an action “the composition never declares” to design-compose-batch. The judgment's precondition excludes that producer scenario.

Consequence today: a composition missing the needed action passes that checklist even when rendering faithfully reproduces the omission. The committed recording only exercises an already-declared action lost in assembly, so it cannot catch this gap. Hits the brief's missing-needed-actions scope and plan D4/D6. Judge page purpose independently of declared-action preservation and prove the composition-omission case without introducing a universal CTA requirement.

### F4: Findings on generated status pages prevent the repair envelope

Source: the actual default 404 and generated thank-you/form-error pages written after assembly by `dev-build-astro/subroutines/finalize/page-assembly-finalize.md:68,202,284`. These finalize-owned pages are part of the published build and need the new status-page review.

Trace: the producer table assigns status-page markup to dev-assemble-batch. `finished-site-review.md:125` acknowledges that finalize-written 404 has no assembly repair unit, then instructs recording the finding as `kind: unmappable`. The real adapter rejects that kind and writes no repairs envelope. A direct `mapFindings` probe returned `UNMAPPABLE_FINDING:development-render-verify:unmappable:site-review:/404.html:status-page`. The recording artificially adds 404 and thank-you to its assembly manifest, so the replay misses this real boundary.

Consequence today: a form finding on a normal generated status page blocks emission of all repairs, including unrelated mappable findings, instead of reaching its owning producer or operator. Hits brief criterion 3, design's status-page ownership and acceptance criterion 3. Provide a valid owner/disposition path for finalize-owned routes and prove it using the real finalize ownership contract.

### F5: The documented operator-disposition CLI behavior is absent

Source: rendered-review findings assigned `producer: operator` by the new subroutine, such as an unbindable component-library gap. Plan D6 and acceptance criterion 3 explicitly require printed dispositions and no staging.

Trace: `finished-site-review.md:123` promises `batch-lane repair` prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>`. A live search of `batch-lane.ts` finds no OPERATOR_DISPOSITION implementation and only one producer reference, the coalescing key at line 408. The CLI maps all repairs into units and stages with its supplied skill. The new parallel recipe skips operator entries before calling it, but never prints the promised disposition lines. Additionally, an operator-only pass goes through mapFindings as repairs: [], as verified by a direct adapter probe, so those entries cannot reach the claimed CLI printer.

Consequence today: the documented consumer does not exist. Calling repair on a mixed envelope stages operator entries with the supplied batch skill; following the new recipe skips them without the required printed disposition. Hits plan D6 and acceptance criterion 3. Make the documented dispatch/disposition path match its actual consumer and test operator-only and mixed findings at that boundary.

## Verification

- Ran `bun test ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/skills/test-verify/test/site-capture.test.ts`: exit 0, 24 pass, 0 fail, 144 assertions. These prove capture plumbing and the single-producer unacceptable replay, not F1–F5.
- Reused the report's final-head evidence for hooks:parity (23 pass), contracts:verify (ok) and hooks:selftest (2281 pass). No code changed and no concern requires rerunning those broad checks.
- Inspected the committed real captures and judged record against fixture HTML and design inputs. The three seeded defect classes appear with route, judgment and dev-assemble-batch producer. The unproven array is filled for that case.
- Direct adapter probes: operator-only pass returns repairs: []; finalize status finding marked unmappable throws the named error above. These support the traced real contracts, rather than establishing reachability from handcrafted input alone.
- Worktree clean before and after verification. No .env files read or written. No changed AREA.md files, so no area-pointer listing is required.
- Documented behavior changed in test-verify, targeted repair docs, four blueprints and parallel.md. Reviewed those live contracts and their owning producer prep/finalize docs; F2–F5 record current contract defects.

## Test-Change trailers

Reviewed path rule in registered akrogon's `src/test-files.ts`.

- `7ba00b9f9`: `.claude/hooks/tests/gate-repairs-adapter.test.ts` — “added rendered_review route coverage and passthrough case; no existing expectation changed”. Supported by D6 and the new route kind. Existing route expectations widen to the newly supported kind without dropping a prior case.
- `7ba00b9f9`: `.claude/hooks/tests/validate-handoff-schema.test.ts` — “added rendered_review route coverage and passthrough case; no existing expectation changed”. The actual additions register the new targeted repair input exceptions, supported by the new subroutine's input contract and D7. Trailer description is imprecise but the changes have a real source.
- `85fbc0401`: `.claude/hooks/tests/validate-handoff-schema.test.ts` — “added finished-site-review dist_root required/optional conflict entry, removed 4 stale runner key defects now declared by test-verify; no existing expectation changed”. Supported by the new required dist_root leaf contract and D8's parent input declarations. Removed runner exceptions now have declarations.
- `68c78b056`: `.claude/hooks/tests/finished-site-review.test.ts` — “added; no existing expectation changed”. New file, no changed old expectation to justify.
- `c2c847294`: `.claude/hooks/tests/parallel-execution-mandate.test.ts` — “catalog counts 88->90 and 72->74 to admit the two new targeted/rendered-review lanes; no existing expectation weakened”. Supported by the new composition/writer targeted catalog rows in D7. Numeric catalog expectations change with real catalog entries, retaining all admission/refusal checks.

No test-expectation-source Fix. No Nits held. No operator actions required to complete this review.

## check.repair — 2026-10-08

Starting head: `5f2a98095d6fc65a45a4f0bf3bd4e4092a54315c`.
Repair head: `fa10a62fc`.
Read both initial reviews. Plan/design unchanged. No live model run or recording edited in this pass.

### Repairs and evidence

- **A Fix 1, capture/server portion:** `a26d513be` adds the regression test against the existing shipped `archetype-intent/pass/dist/thank-you.html` build. Before: 0 pass/2 fail, capture throws `HALT: ROUTE_FILE_MISSING` looking for `thank-you/index.html`, and the real HTTP route returns status 404. `f79779ecf` replaces the capture-only mapping with the shared `resolveStaticFile` resolver, used by capture preflight and static HTTP. It selects exact files, extensionless file-format HTML, then directory indexes. Root requests cannot select a sibling `<root>.html`. After: 2/2 pass; `/thank-you` returns status 200 and byte-identical `thank-you.html`, and capture enumerates that published route at 360/1440. Existing directory-format, exact-file, missing-route and traversal server tests also pass. Fixture reshaping and re-recording remain with A below.
- **F5:** `59bc42caf` adds operator-only-pass and mixed-fail CLI tests through real emit/repair, using the committed recording's real assembly entry. Before: 0 pass/2 fail; pass drops operator findings and mixed repair stages two units without a disposition line. `350948063` retains/prints dispositions and excludes them from batch staging. Checking the live `advance-phase.ts:387` boundary showed that operator entries must also stay outside its blocking `repairs[]` list. `976e99374` corrects the test expectation with that cited source (0 pass/2 fail), and `fa10a62fc` stores operator entries under `operator_dispositions`, validates that field once in the envelope parser, and prints it in repair. Final result: 2/2 pass. Operator-only pass has empty repairs and one printed disposition, zero handoffs; mixed fail retains only the recorded assembly repair and stages one assembly handoff. Other routes' existing emit behavior stays covered by the adapter tests. Parallel dispatch instructions print dispositions once before dispatching producer groups.
- **F3, prompt contract:** `929de0347`. Before: the missing-action checklist checks absence only “when the approved design shows it.” After: it explicitly includes actions the approved composition omitted, derives necessity from approved page purpose/spec/content, distinguishes composition omission from assembly loss, and preserves optional/conditional actions without a universal CTA rule. The producer table now explicitly identifies assembly-lost actions and structures. Before/after evidence is the commit diff. Live model proof remains with A below.
- **F4, routing contract:** `59bb740e3`. Before: finalize-written 404 has no assembly unit, so the prompt produces `kind: unmappable`, preventing the repairs envelope. After: findings with no owning batch unit retain `kind: rendered_review` and become operator dispositions, citing the actual owning artifact/phase; the prompt names `dev-build-astro/finalize/page-assembly-finalize` for generated 404/thank-you/form-error pages and prohibits inventing assembly rows. It updates site-review producer/verdict after binding. Before/after evidence is the commit diff. The F5 CLI tests prove these operator dispositions survive both operator-only and mixed cases without blocking other repairs.

### Handed to A

- **F1:** required live runs. Record acceptable and unacceptable cases through the final consumer prompt, supplying the approved component-library HTML, preserving acceptable empty findings and both filled unproven records, and extending replay proof. Existing recording remains untouched and does not prove the revised prompt.
- **F2:** missing planned producer-specific unit mapping/dispatch in D6/D7. Implement owning composition/writer manifest resolution, unit types, artifact/spec paths, required read keys and output roots; prove valid custom/template/writer repair handoffs. The current shared assembly mapping and manual per-producer envelope filtering remain insufficient. This planned unit is handed to A under the skill's missing-planned-units exception, not converted into operator dispositions.
- **A Fix 1 remainder:** reshape the two leaf fixture dists to the shipped file-format emit and re-record/replay through the real browser. B fixed preflight and HTTP resolution with the owning build fixture; the current directory-format model recording is still insufficient. Required live-run/fixture proof stays together with A.
- **F3 proof remainder:** include a purpose-needed action absent from the approved composition in the refreshed live proof. The prompt is repaired, but an existing recording of an assembly-lost declared action does not prove this case. Exercise finalize-owned status findings without fabricated assembly rows when refreshing the routing proof for F4.

### Final verification

- `bun test ./.claude/skills/_shared/libraries/static-http.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/operator-dispositions.test.ts ./.claude/hooks/tests/finished-site-review.test.ts`: exit 0, **33 pass / 0 fail**, 170 assertions.
- Adapter plus operator plus recording replay tests: exit 0, **30 pass / 0 fail**, 192 assertions.
- Configured parity check: exit 0, **23 pass / 0 fail**.
- Configured contracts check: exit 0, **contracts: ok**, with pre-existing backlink-portfolio warnings.
- Configured test command `bun run hooks:parity && bun run contracts:verify`: exit 0.
- Configured test_changed command `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0.
- Final-head `bun run hooks:selftest`: exit 0, **2281 pass / 0 fail**, 16355 assertions, 154 files, 101.63 seconds. Temporary log was under exported TMPDIR; terminal result retained here. No merge_checks run.
- Acceptance 1: census/error tests pass, and the shipped file-format source now resolves through the same HTTP/preflight function. Acceptance 2/4/5: unacceptable replay still passes, but acceptable judgment, refreshed prompt/component-internals evidence and both final fixture records remain unproven pending A. Acceptance 3: assembly/operator CLI outcomes pass; composition/writer owning-artifact dispatch remains F2. Acceptance 6: all named commands pass. These partial proofs are not a merge-ready claim.
- No old test expectations deleted or weakened. `976e99374` carries `Test-Change: .claude/skills/test-verify/test/operator-dispositions.test.ts advance-phase.ts rejects nonempty repairs at gate close; operator-only findings must preserve an empty repairs array while retaining dispositions` in its final trailer block. Other test additions are new files.
- No .env access, operator action or reusable Nit held. Review artifacts stay in the authoritative leaf. Code changes committed in this worktree, with no unrelated changes.

Destination requested: `check.fix` for the Handed to A items.

## check.review re-check — 2026-10-08

Repair base: `fa10a62fccfa550542fd1915d5d23b841a510e3c`.
Reviewed head: `5a336c2d90f31f17abdccf620c8872e8ec82e552`.
Verdict: **fix**.
Reviewed only A's repair diff and the relevant live producer contracts. No code edited or committed.

### Earlier findings

- **F1 closed:** acceptable and unacceptable real consumer recordings now exist. Acceptable has pass/empty findings; both fill unproven, enumerate all four routes at both widths, and include component-library HTML. Metadata records source, revision, date and command; transcript/session evidence identifies the test-verify fork.
- **A Fix 1 closed:** both fixture dists now use the shipped file-format paths, including `services/drain-clearing.html` and `thank-you.html`. The new real PNG captures are full viewport width and distinct by route; real file-format capture/HTTP regression tests pass.
- **F2 partially repaired, still blocking:** the recorded custom composition and writer findings now use their owning artifacts, required reads and producer output roots, and replay through valid producer handoffs. The new template binding instruction is wrong, as detailed below.
- **F3 closed:** the new live unacceptable recording finds the purpose-needed contact action omitted by the composition, routing it to design-compose-batch. A separate assembly-lost home action goes to dev-assemble-batch.
- **F4/F5 closed:** no status-page assembly rows are fabricated. The real /404.html locale finding cites finalize ownership and survives under operator_dispositions. Emit and repair replay stages only batch units and prints the operator disposition; acceptable emit remains an empty repairs envelope.

### F2 remaining Fix: new template binding compares unit_type to the family name

Realistic source: a real website TEMPLATE family page whose approved composition is `templates/service.json`, written by design-create-compositions and subsequently reviewed in development-render-verify. The live planner contract `design-create-compositions/subroutines/prep/page-planner.md:155` emits `{unit_id: service, unit_type: template, path: templates/service.json}`. Its explanation at line 169 and design-compose-batch's batch.units map permit only custom/template unit types.

Repair defect: the newly added `finished-site-review.md:133` instruction says, when the route uses `templates/<family>.json`, to match the `unit_type: <family>` unit carrying that path. For the real service producer output, it searches for unit_type service even though the existing owning unit is unit_type template with unit_id service.

Consequence today: a purpose-needed action omitted by a real service-family composition cannot bind to its actual design-compose-batch unit under the new instruction. The following unbindable rule changes it to operator disposition, so the batch producer never receives its repair even though its correct unit exists. This is an error introduced by A's producer-specific mapping repair and leaves the original F2/brief criterion 3/plan D6-D7 contract unsatisfied.

Fix the template predicate to the real producer contract: unit_type template, matching family on unit_id and/or templates/<family>.json path. Prove the TEMPLATE branch with a representative producer unit, including its required repair reads and producer output root. The current recordings' composition manifests have only unit_type custom, so the replay cannot catch this error. This is a functional serialized-state mismatch, not a prose-wording concern or a new acceptance criterion.

### Verification and Test-Change evidence

- Ran `bun test ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts ./.claude/skills/test-verify/test/operator-dispositions.test.ts`: exit 0, **37 pass / 0 fail**, 314 assertions. These cover the repaired recordings/custom/writer/operator paths and capture contract, but not template composition binding.
- Reused final-head report evidence: hooks:parity 23/0, contracts:verify ok, hooks:selftest 2290/0. No code changed in this re-check and the template-prompt concern does not require another broad check run.
- `792ee1fd6` trailer: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts — added writer_content_path to the finished-site-review LEAF_DECLARED_INPUTS optional row to match the leaf's new declared optional input; no existing expectation changed`. Source is the repair's actual parent/subroutine optional input declaration. The changed table is justified.
- `38dcb107b` has no Test-Change trailer. Inspected its changed old replay assertions/recorded outputs against the brief's two judged fixture outcomes, the owning-producer requirement, file-format build source, and the freshly captured inputs/transcripts. The replacement assertions reflect those real sources; no old regression scenario was removed without replacement. No test-expectation-source Fix.
- The action-label regex change in `233bc5161` preserves the whitespace escape in the browser-evaluated expression. It does not change the model prompt, and the recordings explicitly describe the prior measurement limitation; it does not invalidate the recorded judgments used here.
- No changed AREA.md files. Followed the changed review/parallel/blueprint input documentation and the existing planner/batch contracts. No .env access, operator action or Nit held. Worktree clean.

Destination requested: `check.repair` for F2's remaining template binding Fix.

## check.repair — 2026-10-08, template binding

Starting head: `5a336c2d90f31f17abdccf620c8872e8ec82e552`.
Repair commit: `573bfde28` (`fix: bind template review findings to template producer units`).
Latest re-check has only F2's template predicate Fix. Earlier findings remain closed.

**F2 instruction repaired:** before, the template branch says to match `unit_type: <family>`; after, it says to match `unit_type: template` with family on `unit_id` or `templates/<family>.json` on `path`. Compared the corrected instruction to the actual planner's service unit (`unit_id: service`, `unit_type: template`, `path: templates/service.json`) and the design-compose-batch custom/template unit map. The real service unit now meets the written binding rule. The before/after commit diff is the doc-Fix evidence. No prose-wording test, code change, test expectation change or recording edit.

### Verification

- `bun test ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts ./.claude/skills/test-verify/test/operator-dispositions.test.ts`: exit 0, **37 pass / 0 fail**, 314 assertions.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0. Parity **23 pass / 0 fail**; contracts **ok** with the existing backlink-portfolio warnings. This executes the configured parity/contracts/test/test_changed checks.
- Final repair-head `bun run hooks:selftest`: exit 0, **2290 pass / 0 fail**, 16509 assertions, 154 files, 104.53 seconds. Temporary log under exported TMPDIR removed after retaining its terminal result here. No merge_checks run.
- Acceptance 1/6: capture census, error cases and all named checks pass. Acceptance 2/4/5: existing real fixture records still replay and have filled unproven, but they predate this prompt correction and cover only custom composition units. Acceptance 3: custom/writer/operator dispatch replay passes; the repaired template instruction matches the live producer contract, with live TEMPLATE consumer proof still required below. No merge-ready claim.
- No .env access, operator action, reusable Nit or uncommitted code change. Plan/design unchanged. No temporary script/helper retained.

### Handed to A

- **F2 live proof:** required live run through the corrected prompt with a real TEMPLATE-family producer unit, including its required repair reads and owning output root. Refresh the acceptable/unacceptable recording evidence after this prompt change, and replay the template producer's resulting repair handoff. Per the check-issue skill, required live runs belong to A. B repaired the instruction and verified the producer contract, but the current all-custom recordings cannot prove the template branch.

Destination requested: `check.fix` for required live proof only.


## check.review re-check — 2026-10-08, template live proof

Repair base: `573bfde287e8d181349b4b3d8b97654f7119a6b5`.
Reviewed head: `787c6a855d24d993d46ee931778a19533c39cc8a`.
Verdict: **ready**.
Reviewed only the new live-recording/fixture/replay repair diff. No code edited or committed.

### Earlier findings

**F2 closed:** both refreshed real test-verify sessions use the corrected prompt revision `573bfde28`. The new `/services/water-main-repair` file-format route has an owning composition manifest row with `unit_id: service`, `unit_type: template`, and `path: templates/service.json`. The unacceptable session emits a missing-action finding bound to that real producer row, with its composition spec_path, composition producer_output_dir, both service content files, component-map, tokens and service wireframe reads. The template-specific replay verifies those fields and stages the resulting design-compose-batch handoff beneath the composition output root. The missing booking action is visible in the actual mobile PNG, while the acceptable mobile PNG contains the booking button. This proves the previously untested template branch without inventing an assembly owner or replacing it with an operator disposition.

F1, F3, F4, F5 and A Fix 1 remain closed. The refreshed unacceptable run has nine findings and preserves the custom composition, assembly, writer and finalize-owned operator cases. The acceptable run passes with empty findings. Both records cover five routes at 360/1440 with real captures and filled unproven records. The prior capture and operator CLI regressions remain covered. No new blocking defect introduced by this repair.

### Verification and Test-Change evidence

- Ran `bun test ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts ./.claude/skills/test-verify/test/operator-dispositions.test.ts`: exit 0, **38 pass / 0 fail**, 372 assertions across four files.
- Reused current-head report evidence: hooks:parity **23/0**, contracts:verify **ok**, hooks:selftest **2291/0**. The targeted rerun addresses the changed fixture/replay proof. No unresolved concern requires another broad run. No merge_checks run.
- `787c6a855` has one multiline `Test-Change:` trailer naming `.claude/hooks/tests/finished-site-review.test.ts` (route census/counts 4→5, PNGs 8→10 and the new template missing-action row) and `.claude/skills/test-verify/test/site-capture.test.ts` (route/capture counts 4→5), citing the fifth template-family route. The original brief does not name that fifth route, but the latest F2 repair handoff requires template-family live proof and the newly captured source actually includes it. The changed expectations match those real inputs and recordings. Existing regression scenarios remain covered. No test-expectation-source Fix.
- No AREA.md changes. README changes describe the actual fifth route and recorded template proof. The producer-binding contract itself is unchanged from B's reviewed correction.
- No .env access, operator actions, reusable Nits or temporary helpers held. Worktree clean before this artifact append.

Destination requested: `merge` with verdict `ready`.


## merge — 2026-10-08, solo attempt 62386bcb-3c6b-4fec-b6a7-250a076abea0

Prior reviewed head: `787c6a855d24d993d46ee931778a19533c39cc8a`. Old base: `286235e6e7d27ff78da601d7eb83c551466aa106`. Rebased onto `origin/main` at `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57`. Resolved head: `62095a35126748c21117e9a73579653365b15c66`. Refreshed AKROGON_BASE to that target.

Resolved test-verify optional-input conflict by retaining main's assignments_path/state_path and this leaf's four review inputs. Retained current main's six-skill catalog and added this leaf's two targeted entries: 78→80 total, 62→64 non-units, unchanged 16 units. Source is the actual retained main catalog plus this leaf's two new rendered-review registrations, replacing obsolete 88→90 counts. Generated checksum conflicts resolved by running the repository generator on each combined tree. No test scenario removed. Full `git range-diff <old-base>..<prior-head> <target>..<resolved-head>` recorded in `implementation/merge-range-diff.txt`; other changes are unchanged or context shifts from main.

### parity

Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && bun run hooks:parity`. Exit: 0. Log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/finished-site-merge-f_rn557z/parity.log`.

```text
(pass) write-edit-baseline: read_tool_passthrough [20.21ms]
(pass) write-edit-baseline: write_deliverable_quoting_coming_soon_allowed [22.71ms]
(pass) write-edit-baseline: write_deliverable_coming_soon_allowed [25.39ms]
(pass) write-edit-baseline: write_deliverable_quoting_bracket_name_allowed [24.56ms]
(pass) write-edit-baseline: write_partner_identity_bracket_name_blocked [21.80ms]
(pass) write-edit-baseline: write_partner_identity_valid_slug_allowed [23.30ms]
(pass) write-edit-baseline: write_workspace_state_quoting_client_placeholder_allowed [24.36ms]

 23 pass
 0 fail
 23 expect() calls
Ran 23 tests across 1 file. [1049.00ms]
```

### contracts

Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && bun run contracts:verify`. Exit: 0. Log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/finished-site-merge-f_rn557z/contracts.log`.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### test

Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && bun run hooks:parity && bun run contracts:verify`. Exit: 0. Log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/finished-site-merge-f_rn557z/test.log`.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### test_changed

Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`. Exit: 0. Log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/finished-site-merge-f_rn557z/test_changed.log`.

```text
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[6] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[7] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md has malformed outputs_written[8] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[1] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md has malformed outputs_written[2] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[0] (expected path + description)
contracts: warn - .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md has malformed outputs_written[1] (expected path + description)
contracts: ok
```

### selftest

Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && bun run hooks:selftest`. Exit: 1. Log: `/tmp/akrogon-1000/finished-site-review-f58469cb253d/finished-site-merge-f_rn557z/selftest.log`.

```text
(todo) stage 8: csp-effective-policy-check — served-policy check on served response headers


1 tests failed:
(fail) replay: unacceptable findings -> emit -> per-producer repair > per-producer batch-lane repair stages producer-correct units; operator dispositions never stage [39.03ms]

 2507 pass
 2 todo
 1 fail
 17419 expect() calls
Ran 2510 tests across 174 files. [100.31s]
error: script "hooks:selftest" exited with code 1
```

### Blocking merge integration failure

Tested head: `62095a35126748c21117e9a73579653365b15c66`. Rebase target: `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57`. `hooks:selftest` completed with exit 1: 2507 pass, 2 todo, 1 fail. Failing test: `replay: unacceptable findings -> emit -> per-producer repair > per-producer batch-lane repair stages producer-correct units; operator dispositions never stage`, at `.claude/hooks/tests/finished-site-review.test.ts:434`.

Actual producer CLI output:

```text
error: dev-assemble-batch repair failed: log-facts-unresolved: log is in neither the facts format nor the old Coverage-line format; add frontmatter facts (coverage, units, inventory, local_plans) per the log-facts contract.
Expected: 0
Received: 1
```

The real replay cannot stage the assembly producer repair against current main's log-facts contract. A must reconcile the replay/producer log inputs with that contract while retaining the recorded consumer findings and all producer dispatch assertions. This is a red configured check, not an advisory. The earlier parity/contracts/test/test_changed commands passed. Merge verification was not run after the blocking selftest result. No push or completion occurred. No operator action or .env access. Full failing log remains at the path recorded above. Destination requested: check.fix.


## check.review re-check — 2026-10-08, merge log-facts repair

Repair base: `62095a35126748c21117e9a73579653365b15c66`. Reviewed head: `a80d10a2873650d8232372917b368829f46a1e1f`. Verdict: **ready**. Reviewed only A's single-file repair diff. No code edited or committed.

The blocking merge replay failure is closed. `stageGateHandoff` adds result DONE and coverage complete to the temporary staged log copy. The original committed recording is unchanged. Its actual log documents all three render-minimal subroutines running and all nine findings being emitted, so DONE describes completed execution rather than a passing review verdict. Current `batch-lane.ts` parses this execution outcome and rejects FAILED/residue while permitting completed execution with repair findings. The change satisfies that live contract without mocking the emit or repair CLI, altering recorded findings, or removing dispatch assertions. Earlier findings remain closed. No new defect introduced.

Verification: `bun test ./.claude/hooks/tests/finished-site-review.test.ts` exits 0, **22 pass / 0 fail**, 285 assertions. The previously failing real per-producer repair replay now passes, including assembly, composition/template, writer and operator dispositions. Reused A's current-head report evidence: hooks:selftest **2508 pass / 2 todo / 0 fail**, parity **23/0**, contracts **ok**. Merge verification remains for the next merge pass.

Test-Change trailer in `a80d10a28`: `.claude/hooks/tests/finished-site-review.test.ts staged gate log gains result/coverage facts per the log-facts contract (batch-lane repair requires a parseable DONE outcome); no expectation changed, no recorded output altered`. The cited source is the live batch-lane parseLogFacts/outcome gate and shared log-facts parser. The prior recorded execution provides the completed-route evidence. This is a justified replay-input adaptation to main's current contract. No test expectation was weakened.

No documented runtime behavior changed, no AREA.md changes, no .env access, no operator action or reusable Nit held. Worktree clean. Destination requested: merge with verdict ready.
