# Blind notes: recording Q1-Q3 (slot C)

Evidence tiers: T1 = live code or process text at HEAD, read 2026-11-14. T2 = committed recording meta. No paid call was run.

## Q1. Re-record the rewrite case, hand-edit, or compare minus the key

### Pick

Re-record the rewrite case once, with the driver's `runRewrite` gaining the review session between the writer sync (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:797`) and the extraction rewrite (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:804`), built through the existing `reviewHandoff` helper with `unit_ids` in `extraInputs` (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:299`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:306`) and the lowest-batch rewrite handoff as previous, as the ecommerce driver already passes `batchRels[0]` (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:958`). Reason: three model-facing inputs changed at once (writer handoff items lose `sibling_heroes`, the write-batch rule goes, a whole review session is added to the walk), and the leaf criterion is whole-run behavior: a review edit reaches extracted JSON. Standing design allows a fresh call exactly then, and requires the smallest fresh interaction through the real consumers (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`). Cost: about USD 3.7 expected (old case USD 2.93 over 6 sessions, `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/meta.json:17`, plus one review session at the recorded ecommerce review cost of about USD 0.67 to 0.78, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/meta.json:86`).

Exact paid capture:

- Command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite` (`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/meta.json:3`). It runs alone on a clean committed tree (`.claude/hooks/tests/fixtures/client-voice-spine/website/README.md:14`).
- Sessions: 7 `claude -p` parents, each launched at the capture parent pin sonnet-5-5 high (`.claude/workflow/scripts/lib/phase-capture.ts:31`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:161`) and dispatching one child whose pin the driver checks against the skill's declared pin (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:170`): prep (write-content, sonnet-5-5 high, `.claude/skills/write-content/SKILL.md:6`), write-1 (meta-batch-slot-6, sonnet-5-5 high, `.claude/skills/meta-batch-slot-6/SKILL.md:7`), extract-1 (meta-batch-slot-6 for dev-extract-batch, sonnet-5-5 high, `.claude/skills/dev-extract-batch/SKILL.md:7`), rewrite-prep (write-content, sonnet-5-5 high), rewrite-1 (meta-batch-slot-6, sonnet-5-5 high), review (write-review-copy, opus-5-5 medium, `.claude/skills/write-review-copy/SKILL.md:7`), extract-rewrite-1 (meta-batch-slot-6, sonnet-5-5 high).
- Run limit: at most 2 invocations of the command (one expected, one retry), counting every invocation that reaches a model session. A second failure stops and reports, no third.
- Pins are not re-set to opus medium to satisfy N1 wording: the carries resolve N1 as captures keeping the script launch pin and each skill's checked child pin. The new review child is opus-5-5 medium by its own pin (`.claude/skills/write-review-copy/SKILL.md:7`).
- Smallest free observation before it runs: on the clean leaf tree, `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/check-review-edit-selection.test.ts` passes with the leaf's adjusted tests, proving rewrite emits hero-less ecommerce-shaped units and the selected check works before any paid session starts. The driver validates each handoff before launching its session (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:154`), so the new review handoff shape also gets a free `validate-handoff.ts write-review-copy` run first, before the earlier paid sessions of the case burn money on a bad shape.

### Rejected

- Hand-edit the recorded handoff with the edit recorded. Standing design says recordings are re-recorded, never hand-patched (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`). It would also falsify the worker log link: the recorded log's `## Rewritten units` section lists sibling hero texts the writer no longer receives (`.claude/hooks/tests/client-voice-spine.test.ts:1306`).
- Compare minus the key and drop sibling assertions. Link 1 deep-equals the emitted item against the recorded item (`.claude/hooks/tests/client-voice-spine.test.ts:1303`), so dropping the key from the comparison hides exactly the input change the leaf makes, link 2 must be deleted anyway, and the new review step gets no recorded proof at all. Replaying an old writer session that received `sibling_heroes` proves nothing about today's writer.
- Re-record only the new review session standalone (no whole case). No existing driver records a mid-walk session against a live rewrite state; building one is replay machinery, which standing design separates from committing a recording (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`), and it would not prove the edit reaches extracted JSON through the real extraction rewrite (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:808`).

### Evidence

- T1, 2026-11-14: link 1 emits a real rewrite in a temp repo and deep-equals against the recorded item, which is typed with `sibling_heroes` (`.claude/hooks/tests/client-voice-spine.test.ts:1216`, `.claude/hooks/tests/client-voice-spine.test.ts:1303`); link 2 asserts the sibling log section (`.claude/hooks/tests/client-voice-spine.test.ts:1315`).
- T1, 2026-11-14: the rewrite driver today runs sync then goes straight to extraction rewrite, with a fail if a later create prints handoffs (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:797`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:801`).
- T2, recorded 2026-10-09: rewrite meta lists 6 sessions and USD 2.93 total (`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/meta.json:5`, `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/meta.json:82`).

### Pitfalls

- Session folder numbering shifts when the review session is inserted (extract-rewrite becomes the 7th). Removed by checking consumers first: no test hardcodes the old numbered session dirs, and handoffs are matched by filename pattern (`.claude/hooks/tests/client-voice-spine.test.ts:1234`).
- The review edits nothing, so the recording proves the step ran but not that an edit reaches JSON. Removed only by the Q3 assertion deriving the edited set from the recording and by link 3 still proving token flow (`.claude/hooks/tests/client-voice-spine.test.ts:1321`); see my extra question.
- A failed first capture is retried silently past the grant. Removed by the run limit above written into the leaf grant.

### Question the fork does not ask

Should the rewrite fixture plant a guaranteed sibling repeat (for example through the saved-source edits) so the recorded review must edit a selected page? Without a plant, the only proof of the transferred sibling job may be a review that changed nothing.

## Q2. Which recorded website reviews re-record

### Pick

Re-record two: `review/website` and ecommerce `equivalent-fact`. The rest stay, with the reason stated in the consuming tests (below). Reason: these two are the smallest fresh interactions whose expected outcomes the changed lane sentences govern. `review/website` plants a discretionary repeated passage that must end up at most once (`.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts:115`, `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts:119`) under the new precedence sentence, judged by the stage-5 plant checks (`.claude/hooks/tests/client-voice-spine.test.ts:1907`). `equivalent-fact` expects the review to leave a reworded known purchase fact untouched (`.claude/hooks/tests/capture-purchase-facts.test.ts:274`), which is exactly the purchase-fact exception, and its verdict then checks every fact present on every product page (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:844`). Cost: about USD 1.25 plus USD 1.59 at recorded prices (`.claude/hooks/tests/fixtures/client-voice-spine/review/website/meta.json:22`, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/meta.json:22`).

Exact paid captures:

- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website` (usage at `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:27`). Sessions: 2 parents at sonnet-5-5 high (`.claude/workflow/scripts/lib/phase-capture.ts:31`); children write-review-copy at opus-5-5 medium (`.claude/skills/write-review-copy/SKILL.md:7`) and the lane's test-verify session, which the record case always runs after the review (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:18`). Run limit: at most 2 invocations.
- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant equivalent-fact` (`.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/meta.json:3`). Sessions: 3 parents at sonnet-5-5 high; children prep write-content sonnet-5-5 high (`.claude/skills/write-content/SKILL.md:6`), write meta-batch-slot-6 sonnet-5-5 high (`.claude/skills/meta-batch-slot-6/SKILL.md:7`), review write-review-copy opus-5-5 medium (`.claude/skills/write-review-copy/SKILL.md:7`). Run limit: at most 2 invocations.
- Smallest free observation before either runs: the replay tests over the old recordings pass on the leaf tree (`bun test ./.claude/hooks/tests/capture-purchase-facts.test.ts -t equivalent-fact` and the stage-5 plant tests in `.claude/hooks/tests/client-voice-spine.test.ts:1907`), proving fixture, plants and check script are intact so a paid run fails only on model behavior, not on a broken driver.

What states why the rest stay valid: one comment at each consuming test naming the lane change and the unchanged duty its plants exercise: omit/contradict at `.claude/hooks/tests/capture-purchase-facts.test.ts:249` (insert and correct onto the record value, driven by the unchanged purchase-fact step, `.claude/hooks/tests/capture-purchase-facts.test.ts:251`), good at `.claude/hooks/tests/capture-ecommerce.test.ts:150` (structural recording checks plus verdict), local S6 at `.claude/hooks/tests/local-area-facts.test.ts:58` (area-fact year and record price plants, `.claude/hooks/tests/local-area-facts.test.ts:79`, `.claude/hooks/tests/local-area-facts.test.ts:88`). The investigation behind each comment, per standing design, is the lane diff mapped to conditions: the selection and untouched-comparison sentences trigger only when `unit_ids` is present, which no staying recording carries (whole-directory reviews), and the precedence sentence exempts repetition of a correct required fact, while omit inserts a missing one, contradict corrects a wrong one, and the S6 plants are single wrong values, not repeats (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`).

### Rejected

- Re-record all six. Local alone is 7 sessions recorded at about USD 8.57, with the review only one of them (`.claude/hooks/tests/fixtures/client-voice-spine/local/recording/meta.json:223`), and its driver can resume mid-case only on an intact interrupted consumer, not as a fresh partial re-record (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:153`). All six totals about USD 20 at recorded prices, past the session cap, for stages whose governing text did not change.
- Re-record none; state validity for all. The repeat precedence sentence directly governs the `repeated_passage` plant outcome (`.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts:119`) and the equivalent-fact leave-untouched outcome (`.claude/hooks/tests/capture-purchase-facts.test.ts:274`). Reusing both without a fresh run is silently reusing an input whose effect was not investigated by observation.
- Re-record all four ecommerce cases. Omit and contradict prove insert and correct duties whose lane text the leaf does not change (`.claude/hooks/tests/capture-purchase-facts.test.ts:251`, `.claude/hooks/tests/capture-purchase-facts.test.ts:270`); equivalent-fact's full case already re-runs prep and write, so its review also re-proves fact presence on freshly written pages through the verdict (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:844`).

### Evidence

- T1, 2026-11-14: stage-5 replay judges recorded after-copy against the plants and checks the review child ran at the live pin, which the leaf does not change (`.claude/hooks/tests/client-voice-spine.test.ts:1894`, `.claude/hooks/tests/client-voice-spine.test.ts:1907`).
- T1, 2026-11-14: S6 plants are a shifted area-fact year and a planted self-pay price against the record price (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:135`).
- T2, recorded 2026-10-18 to 2026-10-20: each ecommerce case is 3 sessions (`.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/meta.json:81`); the website review recording is 2 sessions (`.claude/hooks/tests/fixtures/client-voice-spine/review/website/meta.json:59`).

### Pitfalls

- `capture-review.ts` writes a hardcoded `capture_command` without `--lanes` into meta (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts:542`), so a `--lanes website` run records a command that would re-record every lane. Removed by the leaf grant naming the real command; optionally the driver string is fixed in the same leaf, which is test-input provenance, not machinery.
- The validity comments rot at the next lane edit. Removed by wording each to the specific changed sentences (selection, untouched comparison, repeat precedence) and plant kinds, so a different future edit does not match the stated reason.
- The new `unit_ids` frontmatter is read by every lane's review session, not only website. Removed for website by the two re-records; see my extra question for the other lanes.

### Question the fork does not ask

Does the injected context for landing, pitch and satellite reviews include the changed write-review-copy frontmatter (new `unit_ids` input), and if so what states why their recordings stay valid? Q2 lists only website reviews, but the frontmatter edit is skill-wide (sibling-owner Taken Q4: frontmatter gains `unit_ids` while Step 4 body is not edited).

## Q3. What `website-rewrite.test.ts:237` asserts after the change

### Pick

c2 asserts the exact stale-record set: a real create after the recorded walk emits exactly the selected units whose final recorded page bytes no longer hash to their writer `artifact_revision`, and no untouched unit. The expected set is derived in the test from the recorded writer `unit-outcomes.json` hashes against the recorded final pages, not from parsing the review log and not by calling `unfinishedUnits` (that would restate create's own rule, `.claude/skills/_shared/scripts/batch-size-fit.ts:120`). When the review edits nothing the derived set is empty and the old assertion holds as the special case. The recorded `batch-lane create after rewrite` script step stays, now placed after the review session in the driver, and the driver's hard fail on printed handoffs goes (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:801`); the test reads emitted items from the handoff dir the way c1 does (`.claude/hooks/tests/website-rewrite.test.ts:221`) instead of asserting empty stdout. Reason: create's rule is unfinished units (`.claude/skills/_shared/scripts/batch-size-fit.ts:131`) and a complete record stays current only while its artifact hashes match, which a review edit breaks by design (sibling-owner Taken Q2 names the stale record as accepted). Cost: the test now pins an uncomfortable truth (a later plain create would re-emit review-edited pages) instead of hiding it; fixing that is the seeded follow-up D raised, not this leaf.

### Rejected

- Keep "a real create emits nothing" (`.claude/hooks/tests/website-rewrite.test.ts:237`). It fails in exactly the case the leaf exists to prove, a review that edits, and pressures the recording toward a no-edit review.
- Drop c2. It is the only replay assertion that untouched units stay complete and current through the walk, which is why plain create is not a substitute for the rewrite lane; signposts 3a changes tests that encode the removed part, it does not delete unrelated guards.
- Assert create emits exactly both rewrite ids. Whether the review edits one, both or neither selected page is model behavior; the assertion must derive from the recording, not from the selection.
- Make the driver resync or refresh writer records before the create step so "emits nothing" survives. A second writer sync writes `pending` for edited units and Taken Q2 forbids it on this walk; refreshing records is the new part already rejected in sibling-owner.

### Evidence

- T1, 2026-11-14: the replay copies the recorded writer content dir, which includes `manifest.yaml` and the outcome store beside it, then runs a real create (`.claude/hooks/tests/website-rewrite.test.ts:198`, `.claude/hooks/tests/website-rewrite.test.ts:203`).
- T1, 2026-11-14: create emits unfinished units only (`.claude/skills/_shared/scripts/batch-size-fit.ts:124`), and the recorded store carries one artifact hash per unit page (`.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook/unit-outcomes.json:14`).
- T1, 2026-11-14: K1 already observed the mechanism free: after an edit with no sync the status text stays `complete`, after a sync the edited unit goes `pending` (sibling-owner Taken, Proofs K1).

### Pitfalls

- The hash-derived set and create's emitted set differ because `input_revision` also changed (a spec edited after the writer attempt). Removed by the assertion failing loudly on any difference, with the mismatch investigated, not absorbed into the expected set.
- The recorded scripts step still runs before the review in the driver, so its stdout proves the pre-review state only. Removed by ordering in the pick: writer sync, review, then create-after-rewrite (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:799`).
- Asserting on create stdout text ties the test to print format. Removed by reading emitted handoff items from disk (`.claude/hooks/tests/website-rewrite.test.ts:221`).

### Question the fork does not ask

Should the new c2 also assert that the stale set is exactly the pages the review log lists under `## Edits`? That would tie the outcome store, the review log and create together, but it parses a model-written table; the purchase-facts replay already parses that table's shape (`.claude/hooks/tests/capture-purchase-facts.test.ts:262`), so precedent exists either way.
