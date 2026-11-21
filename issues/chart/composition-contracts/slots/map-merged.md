# Merged map: composition-contracts

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-21, framework main 0977bcd96b). Tags name the slots whose own map holds the line.

## M1 · #742 phone set

- Structured record exists: `facts/gbp-profiles.yaml` `offices[].phone`, read by `admin-add-business-records/scripts/business-facts.ts` `readGbpProfiles` (absent file throws `MISSING_BUSINESS_DATA`; `factsFileExists` tells absent from present). The writer already copies these phones (`write-content/subroutines/prep/extract-unit-specs.md` "Office phones") (B,D). A's map missed it and rejected a record read as a prose parse (A); withdrawn.
- O1 (B,D): the checker reads the office phone set itself from a business-data path flag; the contact rule becomes set membership. Writer and checker share one source. D: expected set = office phones plus `--phone`; B: record wins when present, scalar `--phone` only without a record. Both: absent record = today's behavior; malformed record throws.
- O2 rejected (B,D; A withdrew): Buffalo's agent-typed comma list. The agent that wants the finding gone writes the expected list; Buffalo's notes show different lists per file (D, `_composition-notes.md`); B ran it: adding the third number to the list passes it.
- Rejected (D): derive the business dir from `<asset_root>` (landing passes the output path there).
- Open: does the record alone arm the rule when `--phone` is absent (D Q1: yes when the record flag is given)? Finding text for a one-member set stays as today (D R4). Set membership cannot prove right-office-on-right-page (B,D R2), a stated limit.
- Model-facing: Gate 13 commands and the `--phone` sentence in `composition-validator.md` (A,B,D). Recordings delivering that file: composition-spine `stage-2`, `finalize`, `landing/finalize` (B,D; A checked `Gate 13` is in each transcript). declared-surfaces `composer` does not contain Gate 13 (A grep).

## M2 · #743 explicit media identity

- Facts (A,B,D): `image-slot-assignment.ts` labels every custom fill and `by_page` member `reviewed`; the publisher resolves `reviewed` only through the bundle (`containedIdentity`) or the brand lane; Buffalo's fill is the photo-map `output_path`, byte-identical to the bundle copy (B checked all four hashes). `mockup-bundle.ts` `stageMockupBundle` copies each `output_path` to `assets/photos/<same relative path>` and writes `assets/provenance.json` (B,D).
- Three writers of custom `media_path` (D): Step 6b enrichment, direct mode (`input-resolution.md` points at the managed tree), `targeted/missing-slots.md` (writes a pool `source_path`).
- O1 (B): composer prose in `page-composition.md` Step 6b: the mockup `src` resolved against the mockup folder. Fixes one writer of three (D); changes the compose delivered prompt (composition-spine `design-compose-batch`, `landing/compose`, `stage-2`, declared-surfaces `composer`) (B).
- O2 (A, withdrawn after D): the assigner relabels pool-path fills as pool picks. D found the second reader: `reviewed` is exempt from `shared_identity` (`image-slot-assignment.ts` check, tests pinning repeated explicit fills), so relabel raises false gaps.
- O3 (D): the publisher's reviewed branch adds one exact lookup after bundle and brand: the identity equals a photo-map entry's `output_path` or `source_path` and the recorded hash equals that entry's hash for that path kind; it publishes the entry's derivative under the verbatim identity, as the brand alias does. Anything else still throws by name. No prose, no recording input, all three writers fixed. B's objection to publisher widening names bytes or basename joining, which O3 does not do; B's provenance concern remains: open for B's rebuttal.
- Pitfalls (D): hash meaning differs by path kind (R7); keep `site-media-publisher.test.ts` out-of-record failures (R8); missing-slots then re-assign (R10, code reading only); `containedIdentity` filters elsewhere in the publisher must be read (D). Bundle root must be passed to both map and publish (B Q2).

## M3 · #744 family key

- All: key families by the template file basename (equals planner `unit_id` in `manifest.yaml`); `templateType` stays descriptive (B) or the field is renamed so typecheck walks readers (D).
- Readers (A,B,D): `image-slot-assignment.ts` assign joins on `templateType` (wrong or empty member lists, silent); `finalize/coverage.md` scope; `page-assembly.md` step 2 "the template composition's `templateType`, lowercased" names the template file and the route param (B,D; A grep: the only prose hit); `extract-template-family.ts` takes explicit files (D).
- dev-build-emdash (D B2): `lib/route-families.ts` imports `loadCompositions`, `build-seed.ts` keys buckets by `templateType`. A read both: emdash has its own templateType bucket model. A field rename forces an emdash change; keeping `templateType` and adding the key leaves emdash as today (no seed reports it).
- A's data-folder question resolves (B): every reader follows the one emitted key; no alias map (B,D).
- Proof (B,D): two files, one type, disjoint pages, different slot layouts; overlapping page still fails naming both files; single-type recordings unchanged (D R15).

## M4 · #748 item 1 form rule

- All: port Buffalo's binding-side `isForm`, delete the Props sweep.
- D R18: `isForm` also picks the href branch, so a formless binding of a form-capable component now takes the link-CTA branch (stricter); fixture plus replay check. D R19: a required `action` prop neither shown nor bound passes after the deletion; A grep: no general required-prop rule in `candidate-binding.js` besides hrefs.
- No consumed-output edge with `shown-rule-one-definition`, `loader-props-forms`, `path-like-copy`, `variant-component-lookup` (A,B,D); fixtures must not assert each other's counts (D).

## M5 · #748 item 2 built fragment

- All: keep `missing-fragment` in the existing `verify-href-gate.js` (4a: nothing else checks fragment ids on built output; composition time joins specimen ids as an upper bound).
- D R22: `post-build-gate.md` remediation row says replace the href at its origin, wrong for a target that never renders; a row routing to the owner of the missing target. Model-facing: gate-route-binding `build-verify` recording (held `gate-route-binding-rerecord`).
- D R23 / B: resolve the fragment against the page `resolveHref` accepted (trailing slash, 200 rewrites), keep grouped accounting, reuse the existing DOM parse (B). R24 (A,D): ids rendered only by `client:only` islands; R27 (D): `#main` skip links must exist; text directives (B).

## Split (A,B,D agree, emdash open)

Five leaves, four owners, no edge among them: phone set (#742), explicit media identity (#743), family key (#744), binding form rule and built fragment (#748, one issue). D's L4 emdash leaf depends on the rename choice.

## Recordings (B,D; A checked)

- Phone leaf: widen the held assembly-finalize draft `composition-spine-rerecord` (today stage-6 then stage-10, excludes stage-2) to stage-2, finalize and landing/finalize, with stage-2 before stage-6 since stage-6 consumes stage-2 output; add the phone leaf to its blocked-by (D Q2).
- Family-key leaf (page-assembly.md step 2): add to blocked-by of held `composition-spine-rerecord` (stage-10) and `schema-spine-rerecord` (B P3, D F7).
- Fragment leaf (post-build-gate.md row): add to blocked-by of held `gate-route-binding-rerecord` (D).
- Media leaf under O3 and form leaf: no model-facing edit (D).

## Points where slots differ

1. M2 fix site: O1 composer (B) versus O3 publisher (D); A now leans O3.
2. M1: union of office set and `--phone` (D) versus record wins (B); whether the record arms the rule.
3. M3: rename the field (D) versus keep `templateType` (B); emdash in or out.
