# Implementation report: writers-write-full-unique-pages

Slot A, implement, 2026-11-25. Mode: subagents, wave 1 with three workers (U1-U3), wave 2 (U4 capture) by A.

## Refresh

- Before wave 1: base 880da6e233 → 7addeb4788, head f7ab6414d0 → 214ad013e5. No conflicts. No main commit touched an owned path.

## Changed files and reasons

| Commit | Unit | Files | Reason |
|---|---|---|---|
| 94e1706259 | U1 | `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` | D1/D2: `inputs.sibling_place: {parent_route}` on `geo_area`, `geo_service` and town `city_service` specs; untagged parent link after the lock link; stale mark dropped; `SIBLING_PARENT_MISSING` exit 1; header comment. |
| f604017c16 | U3 | `write-review-copy/subroutines/lanes/website.md`, `test-verify/subroutines/verify/content-writing-coverage.md` | D10: T9 (Facts loads `primary_location`, `sibling_place`, `reviews`; record definition; steps 4, 8, 9, 12) and T10. |
| 232c1d69a8 | U2 | `write-content/libraries/writer-brief.md`, `kit/contracts.md`, `kit/templates.md`, `SKILL.md`, `subroutines/units/custom-page.md`, `subroutines/prep/extract-unit-specs.md` | D5-D9: T1, town rule, T2, record definition, T6, #844 link rule, T3 comments, `sibling_place` in contracts and the Step 2.6b allowlist, Step 5c mark and exit code, child-links carve-out, grid subheads. |

The D11 grep found no unit file to edit (F3 holds).

Worker returns, folded:
- U1: 20/20 `stage 8|wfu-c4`, driver-inputs 7/7, typecheck 0. No limitation.
- U2: C6 0, units grep no hit, 13 text-test files 200/200, client-voice-spine 197 pass / 3 fail (the 3 `unique-pages` replay cases waiting on U4). No limitation.
- U3: 6 text-test files 379/379, client-voice-spine same 3 known fails. Noted: `content-writing-coverage.md` still lists "the spec's internal link" as a cross-page non-defect. Left as is: the design (refresh 2026-11-24) keeps the verify step's repeat check unchanged, and the 2a repeat line is a writer instruction.

## Proof results

All on lane head 232c1d69a8 unless stated.

| Criterion | Command | Result | Log |
|---|---|---|---|
| C4 | `bun test ./.claude/hooks/tests/ia-spine.test.ts -t "stage 8\|wfu-c4"` | 20 pass (94e1706259, after U1 pick) | `check-lane-u1-carry-wfu-1795576462651-1158628.log` |
| C4, F1 | `bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` | 7 pass | `check-driver-inputs-1795576549575-1178715.log` |
| C5, C7, C8 | `bun .claude/skills/_shared/scripts/inject-context.ts write-batch renders/service-page.json` | exit 0, render holds T1, town rule, record definition, T6, link rule, carve-out | `check-render-service-page-1795576539888-1176024.log` |
| C5, C7 | same with `renders/custom-page.json` (happy `services` spec) | exit 0, custom-page carve-out lines 924-951 | `check-render-custom-page-1795576540049-1176196.log` |
| C5, C8 (D11) | `grep -rnE "used as recorded\|No record, no claim\|Insert links\|at least [0-9]+ (internal )?links" .claude/skills/write-content/subroutines/units/` | exit 1, no hit | `check-units-area-rule-1795576540145-1176348.log` |
| C6 | `bash -c '! grep -nE "target_word_count.*word_ceiling\|Step 5c; section word ceilings" ...'` | exit 0 | `check-c6-comments-1795576540237-1176479.log` |
| typecheck | `bun run hooks:typecheck` | exit 0 | `check-typecheck-1795576548796-1176573.log` |
| checks.cheap | configured `cheap` command | exit 0, 20 s | `check-cheap-1795576577268-1181405.log` |

## Paid capture (U4)

- Grant: readiness.yaml `grants[0]` (`by: standing`, 2026-11-23, operation `capture-website.ts --case <the leaf's synthetic case>` in akrogon run-check, claude CLI login on this host).
- Budget: `capture-website.ts` takes no budget parameter (no env or flag in `capture-website.ts` or `capture-shared.ts`), so none is passed. History: `capture-website-spec-sections` 299 s and 329 s green, `wfs-capture-website-happy` 394 s green. Expected 6-10 minutes. Run in the background and waited on its exit.
- Run: `akrogon run-check --name capture-website-unique-pages -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case unique-pages` on 232c1d69a8. Exit 0, wall 398 s (case 397 s). Sessions: prep 132 s 0.81 USD, write-1 183 s 0.56 USD, verify 81 s 0.71 USD. Total 2.08 USD. Absence check: case dir and evidence root absent, 0 trust entries. Log `check-capture-website-unique-pages-1795576993498-1195639.log`.
- Committed unchanged as 15cb736122 (47 driver-written files, one `Test-Change:` trailer each). No consumer repo written, nothing hand-patched.
- Not a slow-run leaf beyond this one capture: no in-branch fix, no reused stage, no blocked check.

## Proof results after the capture (head 15cb736122)

| Criterion | Command | Result | Log |
|---|---|---|---|
| C1-C3 record | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "unique-pages"` | 3 pass | `check-spine-unique-pages-1795577001444-1215756.log` |
| C3 evidence | `bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <unique-pages manifest.yaml>` | `{"candidates":[]}` | `check-c3-repeat-evidence-1795577001545-1215886.log` |
| whole spine | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` | 200 pass | `check-spine-all-1795577066830-1232796.log` |
| checks | `akrogon verify` | `verify leaf 15cb736122: green`, 23 s | verify receipt |

## Recorded facts for the reviewing seat (not a verdict)

Recording root: `.claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/artifacts/workspaces/website/`.
- Specs: `chatham-nj.yaml` and `new-providence-nj.yaml` carry `sibling_place: {parent_route: /bed-bugs/}`. `primary_location` is Chatham and New Providence (R5 holds: prep chose the page's own town). `bed-bugs.yaml` and `homepage.yaml` carry no mark.
- `service-pages/bed-bugs.md`: 18 sections, 1039 words before METADATA. `inspection-and-treatment` 116 words under `word_ceiling: 90`. `what-are-bed-bugs` 118, `signs-of-bed-bugs` 84, `how-bed-bugs-get-in` 65. Open names guarantee (no terms recorded), cost, service-area and the "same day" starting point.
- Town pages: `new-providence-nj.md` 409 words, `chatham-nj.md` 366 words, 8 sections each. No repeated passage across the batch.
- Model-choice criteria C1, C2, C3 and the writing part of C8 are read by the reviewing seat on these files. A judged none of them.

## Known limitations

- R2: Buffalo-shaped and SAB plans with parentless `geo_area` entries now stop prep at Step 5c with `SIBLING_PARENT_MISSING` (designed).
- R3: existing website, ecommerce, local, review and verify recordings are stale in content only. None re-recorded.
- R4: grid subhead copies in design-create-compositions fixtures and `service-area-grid.md:77` keep the old wording.
- `content-writing-coverage.md` keeps "the spec's internal link" as a cross-page non-defect (verify's repeat check is unchanged by design).

## Unverified criteria

None mechanically. C1, C2, C3 and C8's link placement are model choices left to the reviewing seat's reading of the recording.

## Removals

None.

## Base and head

Base 7addeb4788. Committed head 15cb736122.

## check.fix (slot A, 2026-11-25): review-B Handed to A F1, F2

- Refresh: origin/main still 7addeb4788 at start and at handoff. No branch move.
- Prior reviewed base/head 7addeb4788 / 15cb736122. Repair before head 361e5abb2f (B's F3 repair). Handed-off base/head 7addeb4788 / b70659279a (f03b780bd5 plus a trailer-only commit citing the 5 renamed recording paths).
- Repair commits:
  - c86e88e592 (U5 worker, brief-5.md): writer-brief § 5 adds that a record backs only the detail it states. The § 4 town rule adds that the hero is about the place, the business's own offer is shared material and its sections carry the parent link, and an untied area row is not own material.
  - 151799257a (A, one line, after recapture 1): an incomplete detail stays out of the copy whole, and a town section with no own material is never left blank.
  - 5445dc048b (A, one line, after recapture 2): the town hero holds no shared material, and each shared point is made once per page.
  - f03b780bd5: recapture 3, 42 driver-written paths committed unchanged, one `Test-Change:` trailer each.
- No test written or edited. No removals.

### Paid captures (grant readiness.yaml grants[0], no budget parameter exists)

| Run | Head | Wall | Cost USD | Result | Log |
|---|---|---|---|---|---|
| recapture 1 | c86e88e592 | 478 s | 2.38 | exit 0. Verify `fail`: Chatham `testimonials` blank. All three pages kept "same day" while naming it under Open. Discarded, evidence `implementation/red-recapture-1/`. | `check-capture-website-unique-pages-fix-1795578218402-1300354.log` |
| recapture 2 | 151799257a | 434 s | 2.18 | exit 0, verify pass, "same day" gone. Both heroes restated the parent's inspection-before-quote pitch, and Chatham the same-technician pitch too. Chatham made the inspection-first point in five sections. Discarded, evidence `implementation/red-recapture-2/`. | `check-capture-website-unique-pages-fix2-1795578771461-1684477.log` |
| recapture 3 | 5445dc048b | 406 s | 2.16 | exit 0, verify pass. Committed as f03b780bd5. | `check-capture-website-unique-pages-fix3-1795579235999-2363219.log` |

Total for check.fix: 6.72 USD over 9 sessions (3 × prep, write-1, verify). Each absence check: case dir and evidence root absent, 0 trust entries.

### Proof results

| Criterion | Command | Head | Result | Log |
|---|---|---|---|---|
| C5 | write-batch renders (service-page, custom-page) | 5445dc048b | exit 0 both | `check-fix3-render-*-1795578799*.log`, `-1795578800*.log` |
| C5 text | the 4 writer-context text-test files | 5445dc048b | exit 0 | `check-fix3-text-tests-1795578806568-2341861.log` |
| checks.cheap | configured `cheap` | 5445dc048b | exit 0 | `check-cheap-1795578827482-2345818.log` |
| C1-C3 record | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "unique-pages"` | recording of f03b780bd5 | exit 0 | `check-fix3-spine-unique-pages-1795579252110-2457507.log` |
| C3 evidence | `find-repeated-passages.ts <manifest.yaml>` | same | `{"candidates":[]}` | `check-fix3-c3-repeat-evidence-1795579252203-2457629.log` |
| whole spine | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` | same | exit 0 | `check-fix3-spine-all-1795579263700-2457709.log` |
| checks | `akrogon verify` | f03b780bd5 | `verify leaf f03b780bd5: green`, 22 s | verify receipt |

### Recorded facts for the reviewing seat (not a verdict)

- No page states a "same day" timing. Each page names the gap under Open.
- Town heroes speak of the place and the Summit office only.
- Each shared point appears once per page, inside a sentence linking `/bed-bugs/`.
- New Providence keeps the D.M. review and an apartment shared-wall FAQ. It now leaves out new-providence-04 as well, reasoning that naming its neighborhoods would imply service no record backs.
- Chatham has no review. Its testimonials section holds the owner credential with the parent link. All three Chatham rows are under Open.
- Phone numbers in the town pages are plain text this run, not `tel:` links.

## check.fix 2 (slot A, 2026-11-25): review-B re-check Handed to A F1, F2. Failed exit

- Refresh: origin/main still 7addeb4788. No branch move.
- Prior reviewed base/head 7addeb4788 / b70659279a. Branch head at stop: 336387bf41. The committed recording is still recapture 3 (f03b780bd5). No recording was committed in this pass.
- Correction to the check.fix 1 record: "Each page names the gap under Open" described recapture 2, not the committed recapture 3. On recapture 3 only `bed-bugs.md` names the timing gap, as review-B states.
- Repair commits (writer-brief § 4 town rule only, no locked sentence changed, no test written):
  - b8eb9dff41: the link sits in the shared point's own sentence. Each shared point (FAQ answers included) and the office address and hours appear once per page. A detail § 5 keeps out is still named under Open.
  - 336387bf41: town hero lines are persuasive and used on no other page, and a map location is no tie.
- Proofs on 336387bf41: renders exit 0 (`check-fix5-render-*`), text tests exit 0 (`check-fix5-text-tests-1795580489830-3274360.log`), cheap exit 0 (`check-cheap-1795580509353-3278126.log`).

### Paid captures (grant readiness.yaml grants[0])

| Run | Head | Wall | Cost USD | Result | Evidence |
|---|---|---|---|---|---|
| recapture 4 | b8eb9dff41 | 522 s | 2.41 | exit 0. It met both handed items: both town Open notes name the timing, links sit in the shared sentence, office details appear once. Verify `fail`: three `bed-bugs` H2s copied `heading_directive`. Both town heroes used the same bland lines, and Chatham used chatham-01 as own material. | `implementation/red-recapture-4/`, `check-capture-website-unique-pages-fix4-1795580442244-2889472.log` |
| recapture 5 | 336387bf41 | 497 s | 2.31 | exit 0. It met F1 and the F2 items: kept-out timing under Open on all pages, every Chatham row under Open, shared points once and linked. Verify `fail` on cross-page repeats: both town pages restate the parent's same-technician sentence, and Chatham restates the owner-credential sentence. | `implementation/red-recapture-5/`, `check-capture-website-unique-pages-fix5-1795581009176-3289915.log` |

Each absence check: case dir and evidence root absent, 0 trust entries. Total check.fix spend 11.44 USD over 15 sessions (5 captures).

### Blocker

- Criterion: C3 (each town page its own page) together with the content-writing-verify gate the `unique-pages` replay requires.
- Attempted operation: writer redo of the recorded F1/F2 choices by `capture-website.ts --case unique-pages` under grants[0], five captures across two check.fix passes, each after a writer-brief repair naming the harm.
- Observed result: each repair fixed the named harm, and each capture broke a different rule.
  - Recaptures 1, 4 and 5 failed verify (a blank section, copied headings, cross-page repeats).
  - Recapture 2 repeated the parent pitch in the heroes.
  - Recapture 3 passed verify but missed the town Open notes and repeated shared points on Chatham.
  - The writer-brief text alone does not hold the town pages to C3 and the verify gate in one run.
- Identity: claude CLI login on this host, inside the grant. No consumer repo written.
- Lead for the owner: Chatham's spec has no own material tied to bed bugs beyond the place and the office. The owner note in `inputs/unique-pages/business/locations/summit/geo-areas.md` ("Chatham | older single-family houses") never reaches the spec, because `allocate-area-facts.ts:89-90` drops a place's folder row when research rows were picked for it. Every town section therefore falls back on shared material, and that is where verify's repeat check and C3 collide.
- Owner: operator / chart.
- Next action: decide one of three options, then re-prompt:
  - O1: accept the recapture 3 shape and judge the remaining items as Nits.
  - O2: chart a design change that gives town pages own material (folder rows beside research rows) or adjusts verify's repeat check for linked shared material on town pages.
  - O3: narrow C3 for towns with no tied own material.

## check.fix 3 (slot A, 2026-11-25): operator decision O1

- Input: design.md "Operator decision (Ivan Juras, 2026-11-25): town pages accept recapture 3". review-B F1 and F2 are now Nits. No paid capture in this pass.
- Refresh: base 7addeb4788 → 41a7a83323, head 336387bf41 → 860a758c95, no conflicts. Main changed `.claude/hooks/tests/client-voice-spine.test.ts`, so every proof below reran on the new head.
- Prior reviewed base/head 7addeb4788 / b70659279a. Handed-off base/head 41a7a83323 / 860a758c95. Since review the branch adds fa941438b0 and 860a758c95 (rebased b8eb9dff41 and 336387bf41, writer-brief § 4 only). The committed recording is still recapture 3 (rebased f03b780bd5).
- The two writer-brief commits are kept. Under O1 they stay if the committed recording still passes against them, and it does: see the proof results below.
- No test written or edited. No removals.

| Criterion | Command | Head | Result | Log |
|---|---|---|---|---|
| C1-C3 record | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t "unique-pages"` | 860a758c95 | exit 0 | `check-o1-spine-unique-pages-1795590666257-860747.log` |
| whole spine | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` | 860a758c95 | exit 0 | `check-o1-spine-all-1795590677881-860860.log` |
| C3 evidence | `find-repeated-passages.ts <manifest.yaml>` | 860a758c95 | `{"candidates":[]}` | `check-o1-c3-repeat-evidence-1795590677974-863975.log` |
| C4 | `bun test ./.claude/hooks/tests/ia-spine.test.ts -t "stage 8\|wfu-c4"` | 860a758c95 | exit 0 | `check-o1-carry-wfu-1795590679631-864057.log` |
| C4, F1 | `bun test ./.claude/hooks/tests/recording-driver-inputs.test.ts` | 860a758c95 | exit 0 | `check-o1-driver-inputs-1795590680380-864856.log` |
| C5, C7, C8 | write-batch renders (service-page, custom-page) | 860a758c95 | exit 0 both | `check-o1-render-*-17955906805*.log`, `-17955906806*.log` |
| C5 text | 4 writer-context text-test files | 860a758c95 | exit 0 | `check-o1-text-tests-1795590686679-865418.log` |
| C5, C8 (D11) | units area-rule grep | 860a758c95 | exit 0 (no hit) | `check-o1-units-area-rule-1795590686770-867451.log` |
| C6 | comments grep | 860a758c95 | exit 0 | `check-o1-c6-comments-1795590706036-869189.log` |
| typecheck | `bun run hooks:typecheck` | 860a758c95 | exit 0 | `check-o1-typecheck-1795590694462-867524.log` |
| checks.cheap | configured `cheap` | 860a758c95 | exit 0 | `check-cheap-1795590726090-869285.log` |
| checks | `akrogon verify` | 860a758c95 | `verify leaf 860a758c95: green`, 22 s | verify receipt |
