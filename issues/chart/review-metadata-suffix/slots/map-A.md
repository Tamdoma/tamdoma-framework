# Map A: review-metadata-suffix

Slot A, 2026-11-11, HEAD `46f03ccc3a`. Written before reading B's map.

## 1. The defect

Report #597 holds. Probe: `check-review-edit.ts record website` on a scratch copy of `.claude/hooks/tests/fixtures/client-voice-spine/review/website/before`, then four edits to `core-pages/homepage.md`, each followed by `check`. Scratch folder under the session scratchpad, deleted, checkout untouched.

| case | edit | exit | finding |
|---|---|---|---|
| P1 | one value under Handoff Notes changed | 0 | none |
| P2 | whole suffix deleted, delimiter kept | 0 | none |
| P3 | delimiter moved to right after frontmatter, so the whole copy sits after it | 0 | none |
| P4 | delimiter line removed | 1 | `metadata_delimiter count=0 expected=1` |

Cause: `websitePage` stores `metadata_delimiters` as a count of lines equal to the delimiter. `comparePage` reports only a count other than 1. `section_ids` and `approved_spans` are scanned over the whole file, so a delimiter that moves does not change them.

## 2. What the suffix holds

The writer's `## Handoff Notes` (Completed, Decisions, Open). `write-content/kit/contracts.md` "Every page MUST include": item 3 the delimiter, item 4 Handoff Notes, and the note "Everything after this line is writer-internal metadata and MUST NOT appear in rendered pages". `write-content/libraries/writer-brief.md`: "`<!-- METADATA -->` before `## Handoff Notes`". No title, no meta description and no meta mapping sits there. The meta mapping is a separate planning file, `meta-mapping.md` (`dev-build-astro` `meta_mapping_path`). Fixture pages confirm it: every suffix is a notes block of 225 to 926 bytes.

## 3. Readers of the suffix

None. Three copies of `truncateAtMetadataBoundary` cut the page at the first line that contains the delimiter and drop the rest: `dev-build-astro/scripts/check-extracted-entries.js`, `dev-build-astro/scripts/extract-template-family.ts`, `design-create-compositions/scripts/check-candidate-bindings.js`. With no delimiter they cut at the first `##` heading matching a fallback name (`Handoff Notes` among them, `_shared/constants/metadata-boundary.json`). `dev-build-astro/scripts/verify-metadata-boundary.js` scans built `src/data` for leaked fallback headings and reads no page. No hash or freshness record over website page files was found (Haiku trace, grep of `.claude/skills`, `.claude/hooks`, `.claude/workflow`; not exhaustive).

Reader and check differ: readers match a line that contains the delimiter and take the first, the check counts lines equal to it.

## 4. Harm

- P1, P2 (suffix value changed or deleted): no site effect. Nothing reads it.
- P4 (delimiter removed): refused today. Without the refusal the readers would still cut at `## Handoff Notes`.
- P3 (delimiter moved up, or a second delimiter-bearing line added above the notes): the readers drop every section below the first match. Copy vanishes from the build. The check passes when the count stays 1. This is the one damaging case, and it is not the one the report names.

Evidence of behavior: 6 recorded review runs, 28 pages (review/website 6, local/recording 6, ecommerce contradict-fact, good, equivalent-fact, omit-fact 4 each). Suffix identical before and after on all 28. Body changed on 26. No recorded review touched a suffix or moved a delimiter. The model follows the lane text.

Cost of the promise, observed once: `review/website/log.md` Decisions says the writer's note "H1 matches the SEO title" became wrong after the review fixed the contact H1, and "That text is protected, so it was not changed". A stale note nothing reads.

## 5. Reviewer side

`write-review-copy/subroutines/lanes/website.md` Process step 3 is the only suffix promise. SKILL.md does not mention the delimiter. On a finding, Step 6: "fix your own edit and rerun", then HALT. Of the four kept things, three are compared by value (frontmatter, section ids in order, approved spans). The fourth is compared by count only.

"Taste remarks go to Handoff Notes" in SKILL.md Step 4 means the review log's own `## Handoff Notes`, not the page's. The recorded log confirms that reading.

## 6. Does the rule earn its place

- "Suffix stays byte-identical" as a blocking comparison: no. Outcome prevented: none, nothing reads the suffix. Valid work it would refuse: a reviewer correcting a writer note its own edit made false (seen once, above).
- `metadata_delimiter` count: weak. It refuses removal, which the fallback heading already covers, and two delimiters, which is harmless when the extra one is below the first. It misses the damaging case P3.
- The outcome worth preventing is "copy the review was given no longer reaches the build". What states it: every section marker that sat above the delimiter still sits above it.

## 7. Shapes

- O1. Compare suffix bytes in the check. Adds a refusal that protects nothing. Changes the `before.json` shape, so stored records from older runs and 2 committed `before.json` fixtures meet a new field. Against the session's direction.
- O2. Narrow the lane text: keep the single delimiter line, drop "and everything the brief places after it". One line of instruction text. The check is untouched. Instruction and check then say the same thing. Nothing that blocks changes. Model-facing text changes, no script acceptance changes (session precedent: writer-checker-rule-source paid-proof C4, text-only change, free proof, no paid run).
- O3. O2 plus make the delimiter check state the real outcome: section ids before the delimiter unchanged. Replaces the count. Catches P3 and P4. Changes what blocks, so it is the operator's decision. No evidence a model ever does P3.
- O4. Delete the promise and the count check together. The fallback heading still cuts the notes. Removes a refusal, the operator's decision. Leaves P3 open as today.
- O5. No change. Close #597: the gap is real and harmless. The lane text keeps an unchecked promise the model obeys at zero cost.

Whole class (instruction and check disagree about what stays): O2 removes it for this lane by making the text match the check. O1 removes it by adding code.

## 8. Sibling promises, same script

Not traced beyond the website lane by A. `comparePage` also leaves out: heading lines, text between sections, order of approved spans relative to sections. The lane does not promise those. Landing, pitch and satellite lanes: for B's map and for framework-check-review.

## 9. What pins the check

`review-copy-edit.test.ts` (clean edit passes, structural break gives the lane's finding), `check-review-edit-selection.test.ts` (`--units`), `client-voice-spine.test.ts` (recorded `before.json` against recorded trees, `check.json` reproduced), `local-area-facts.test.ts`. Two committed `before.json` files hold `metadata_delimiters`. O2 touches none. O1 and O3 change the record shape and must read an older record.

## 10. In flight

A `before.json` lives beside a review log for the length of one review run. A stricter check (O1, O3) could meet a record written by the older script only if a review is cut in half by an update. O2 and O5 cannot refuse anything new.

## 11. Forks

- F1. What happens to the unchecked promise: narrow the text (O2), enforce it (O1), or leave it (O5).
- F2. Whether the delimiter check should guard the real outcome (O3) or go (O4). A change to what blocks. No recorded failure behind it. A candidate for framework-check-review, not needed to settle #597.

## 12. Split

One destination, one leaf at most (O2): one sentence in `lanes/website.md`. No prerequisite, no paid proof, no input, no grant. F2 is recorded for framework-check-review.

The working statement ("the check should compare the suffix") is the wrong change. The suffix is discarded by every reader.
