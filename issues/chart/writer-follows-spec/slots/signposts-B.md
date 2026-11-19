# Signposts angles, slot B

Evidence read 2026-11-19: the five INTAKE.md files in full, plus greps of destination source under `.claude/skills/` (matches the reports on every line cited below).

## 1. Missed signposts questions

Q1. Which artifact is the one machine record of per-page facts, and what happens to the old derivations?
- Q1a (rec) `page-plan.yaml` holds every per-page fact (type, template, keyword, tree_parent, office, area). One parser run inside arch-create-ia fills it. Each leaf that adds a field also deletes the consumer's own derivation in the same leaf. Q1b add fields and leave the parsers.
- Evidence: `parseIaRows` has four callers today (`ia-plan.ts`, `check-keyword-duplicates.ts`, `plan-units.ts`, `map-unit-types.ts`). Page-plan keys are strict (`arch-create-ia/kit/contracts.md:266`).
- Steers #694, #696, #703, #707, #710, #711, #719. Without the delete rule, 2a leaves two sources per fact.

Q2. Who lands the page-plan key change?
- Q2a (rec) one early schema leaf in local-page-plan adds all new keys (type, template, keyword, tree_parent) with their writer. Later leaves only read. Q2b each report adds its own key.
- #694, #696/#707, #711 and #703 each add a key to the same strict contract and the same `ia-plan.ts` check, from three charts. Q2b gives four serial merge conflicts on one file.

Q3. Are keyword cells model-written text or script-computed?
- Q3a (rec) a script computes each page keyword from (service main keyword, page role, place or region) and writes it to page-plan. The tree column is a copy. Q3b keep model-written cells with a tighter rule.
- Under Q3a "near me" cannot appear, the geo service rule costs one table row, and #707 reads one field. `ia-plan.ts` has no keyword logic today. The cells are written by `subroutines/mapping/local-pages.md` (model).
- Steers #696, #697, #703 (service-in-geo keyword), #707.

Q4. In-flight projects: how does a project that already passed IA get the new fields?
- Q4a (rec) every new per-page field must be derivable by rerunning a script on already approved artifacts. No model rerun, no checkpoint re-approval, no optional-field fallback. Q4b projects rerun IA. Q4c fields optional with fallback.
- Buffalo is mid-walk with a page plan that lacks every new key. #710 R3 already names this ("existing projects must rerun `plan-units.ts`"). Steers every leaf under Q1.

Q5. One composition rule for a page brief section.
- `assemble-wireframes.ts:135-168` (`pageSection`) is edited by #710 (source, `:149`), #713 (brief precedence, `:152`), #709 (per-page area), #711 (`:131`) and #714 (`:79`), across two charts.
- Q5a (rec) state once in `kit/contracts.md` how a page brief section is built: sidecar value, card value, operator value, page facts, and which wins. Fixed leaf order #714, #710, #713, #709. Q5b each leaf patches its line.
- #713 says no contract defines how sidecar brief and card brief combine. That missing rule is the root of #713 and of the #709 related case.

Q6. How do sibling place pages differ (#709 has an expectation, no design)?
- Q6a (rec) difference comes from per-page inputs: own area name in the brief (from route facts), own area facts (#719), own reviews (#720), own keyword (#707). Section set varies only by data: a local section whose per-page input is empty is dropped by script. No shuffled order. Q6b script rotates section order per page. Q6c a model writes each page brief.
- Q6b makes pages look different without being different, the doorway pattern the operator wants to avoid. Q6c is 77 model calls per site and a new drift source.
- Also add a page-role target to operator overrides (`required_topics` is keyed by stem and section only, `kit/contracts.md:278-290`). Today role conditions live in topic text.

Q7. What is a "sibling" in "none shared with siblings" (#719)?
- Q7a (rec) no fact is used on two pages. Inside one town, facts are split by subject match first (pest fact to that pest page, general fact to the geo page). Q7b only pages of the same type in different towns count.
- Alden has 8 entries and 3 pages (geo, bed bugs, cockroaches). Q7b lets all three carry the same 8.
- Selection needs a subject on each entry. If `facts/local.md` entries carry none, the field belongs where the fact is created (write-research-voc), not in a guess inside `allocate-area-facts.ts`. Six units already ran out, so supply is a research gap that no allocator fixes.

Q8. Records keyed by page (#720): one-off file name or a declared shape?
- Q8a (rec) declare the shape of `customers/google-reviews-by-page.md` in admin-add-business-records and the discovery list, parse it once at prep, carry it by route to `inputs.reviews`, and halt on a route the page plan lacks. Q8b add the file name to the list and let the writer read it.
- `_shared/business-data-discovery.md:32` is a fixed file list. No framework file names the record (grep, 0 hits). The record was made ad hoc on 2026-11-11, so its shape is unowned.

Q9. Who owns child link lists? Two locked seeds disagree.
- #711 step 4: the writer renders child links as a `child-listing` table from `inputs.internal_links`.
- #721 D4 keeps for custom-page "framing copy only. Composition renders that list from the IA", and destination `custom-page.md:181,210,236` says "Never list child pages".
- Q9a (rec) the writer places links only when `inputs.internal_links` entries name that section (#711 path). The custom-page rule is reworded to cover every other case. One sentence in writer-brief § 7. Q9b leave both and let the writer choose. Ask the m-buffalo-exterminators agent which the local patch does.

Q10. Open reports without a decision (#706, #708, #715): fix at the source or add a path?
- #706 (rec) class `challenge` is "not checkable by script", not "dead". It does not halt the build and is not withdrawn. Rejected for tonight: an attestation ledger with TTL, which adds a human step and a file. #313, #695 and #706 are one class: the probe is not a browser. #695 is already in chart `satellite-build-blockers`. Check for overlap before dispatch.
- #715 (rec) the network plan assigns a homepage scene type per site from a pool, as slug pools do, so sameness is not created. No new review check (consistent with 3a).
- #708 (rec) evidence paths for `applied_content` resolve against the review's declared deliverables, not the mockup folder only.

Q11. Overnight load.
- Q11a (rec) cap parallel leaves and land #705 first. #705 is the misleading second failure after a timeout under CPU starvation. Many leaves running `framework:verify` at once is that condition, with nobody awake to read the reds. Q11b full parallel dispatch.

## 2. Disagreements with A's draft

X1. Signpost 1 (order). Use writer-follows-spec, local-page-plan, place-pages, wireframe-brief-control, with #705 dispatched first of all.
- place-pages consumes fields local-page-plan produces: service-in-town `area` and role (#703 open half), keyword (#696), type (#694), `tree_parent` in the page plan (#711 step 3). 1a builds consumers before producers.
- The reason for 1a is weak. Buffalo runs on local patches (#721 intake, Urgency), and under 7a it picks up framework changes only at its next update. Landing place-pages second does not unblock it tonight.

X2. Signpost 2a wording conflicts with a locked seed. #710 has `plan-units.ts` derive `office` into route facts at wireframe prep, not the IA. Reword 2a to "written or derived once, by one script, and read as a named field after that". Under Q1 the `officeOf` rule could live in the IA script, but #710 is locked, so keep its location and make #719 and R4 read that same field.

X3. Signpost 4a contradicts 7a and misses stale recordings.
- 4a copies fixtures from Buffalo files. 7a says leaves do not read the consumer repo. Pick: the door copies the needed files once into the chart folder at charting, and leaves read only those.
- The committed recording contradicts the new rules: `fixtures/ia-spine/ia/buffalo/run/ia.md` holds "mouse exterminator near me buffalo" (#696 intake). Model-stage recordings cannot be re-recorded without a paid model run. Add: a leaf may hand-edit a recording to the new contract and must list each edited file in its done evidence. #710 flags the same for `wf-c1`, `wf-c5a`, `wf-c5b`.

X4. Signpost 6a needs one exception inside chart 1. #718 edits `custom-page.md` Step 4 (`:159-181`), and #721 D4 replaces that step in all 17 unit files with a keep-list that omits the status block.
- Land #721 first, then #718 adds its block under the new single step.
- #721 D7 also closes #718's uninspected gap (`custom-page.md:133` requires `seo.keywords` on a no-keyword page).
- #718 "no hook" holds only if status pages arrive with `hero-minimal`. Confirm wireframing emits sections for SECONDARY utility pages. If not, the status block has no brief to trigger on.

X5. Signpost 3a holds, with a gap in #712. No script can tell whether a topic asserts a business fact, so the fix is rule text at pool-stems plus one edit to `writer-brief.md:27`. "or the unit spec" lets a competitor topic count as a source. Change it to records only.
- #721 D1 ("covers every `required_topics` entry") and #712 both edit writer-brief. Land #721 first and have #712 add "a required topic never licenses a claim the records lack".

X6. Signpost 5a: agree. Note #707 already forces all three scopes (separator and title tag rule), so that leaf is large. Split the keyword-source fix (item 7, the prerequisite) from the title tag rule (items 0-6).

## 3. Missed needs-sheet rows

N1. Outward actions overnight: closing 21 GitHub issues and Discord broadcasts per completed leaf (broadcast-issue). Record as covered by the mid-turn message of 2026-11-19, so the merge slot does not stop to ask.
N2. Paid model launches are not "none". Lifecycle slot A (Opus 5.5 high) and three consultants are paid and operator-named. Write "none for proof".
N3. Client data in framework fixtures (#720, #719, #716): no real reviewer names or review text. Use made-up reviews. Keyword volumes, place ids and public office data are fine.
N4. DataForSEO (#696, #697, #703, #716): no live call. Proof uses saved answers (`search-volume-129fb5bfdf2d62cf.json`, the three business-info files) copied at charting. #716 must work from already saved responses so existing projects need no paid refetch.
N5. #706: one free GET to jcadonline.com at charting to record the challenge headers. Leaves use the recorded headers.
N6. #715 and #708: no image generation and no live Lens call. Hand fixtures only.
N7. Questions to the m-buffalo-exterminators agent (Q9, X4): allowed by the door message. Its answers are evidence, not operator decisions.
N8. Release: confirm merges to main do not publish to the `tamdomasource` pull remote on their own. If they do, Buffalo's next update lands mid-walk on the new contracts (Q4). Unverified.
N9. Ruled out: no key, account or grant is needed for any of the 21 reports.

## 4. Systemic root causes

RC1. Two records describe the same pages (the `ia.md` tree and `page-plan.yaml`), and each consumer parses for itself. Explains #694, #703 (INDUSTRY passed four phases), #707, #711 (`parent` vs tree parent), #718.
RC2. The stem is the authoring unit and the page is the unit of truth. Page briefs are copies of stem data with no per-page layer. Explains #709, #710, #713, #714 and the role-targeting case.
RC3. A borrowed read stands in for the page's own facts (query as keyword, parent read as area, first office as source). Explains #707, #709, #710, #703, #696.
RC4. Gates test that a reference resolves or a shape exists, against the same shared value that is wrong, so wrong output passes. Explains #710, #712, #713, #715, #721, and the finalize log's unchecked self-report in #710.
RC5. A stage creates a value that no consumer is declared for, so it is dropped silently. Explains #716 (coordinates), #720 (reviews), #719 (7 of 8 facts unused), #694 (registry).
RC6. A type vocabulary is accepted upstream and refused downstream. Explains #703, #718, #714 (two section-id vocabularies).
RC7. One rule is copied into many files and only some copies are updated. Explains #721 (17 unit files, quickref, templates), #707 (title tag rule in 4 files), #721 D2 (area-facts rule in 4 files).
RC8. A competitor observation becomes a client requirement with no record test at the point it becomes required. Explains #712 and the heat-treatment case.
RC9. A script probe or process-wide state stands in for the real actor. Explains #706 with #313 and #695 (probe is not a browser) and #705 (process env as the project root).
RC10. A per-unit quota or rule is fixed in code, not driven by what the data holds. Explains #719 (1 or 2 facts), #697 (volume-only region), #715 (one relevance rule sends every site to one scene).
