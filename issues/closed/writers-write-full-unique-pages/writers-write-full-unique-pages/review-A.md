# Review A: writers-write-full-unique-pages

check.review, slot A, 2026-11-25. Base 7addeb4788. Reviewed head 15cb736122. Blind to B.

## Evidence used

- `implementation/report.md` proof table, all on the current head or its unchanged parents. No product file changed after any cited green run, so nothing was rerun.
  - carry `stage 8|wfu-c4` 20 pass.
  - driver-inputs 7 pass.
  - renders exit 0.
  - D11 grep no hit.
  - C6 exit 0.
  - typecheck 0.
  - unique-pages replay 3 pass.
  - whole client-voice-spine 200 pass.
  - repeated passages `{"candidates":[]}`.
  - `akrogon verify` green on 15cb736122.
- Paid activity: one capture, about 2.08 USD over 3 sessions (prep, write-1, verify), matching the grant and the report. The script takes no budget parameter. Nothing unexplained.
- Recording read whole: `.claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/artifacts/workspaces/website/` (4 pages, 4 specs) against the fixture records under `website/inputs/unique-pages/business/`.

## Criteria

- C1 (room per subject): met.
  - `bed-bugs.md` writes all 18 sections. `inspection-and-treatment` runs 116 words under `word_ceiling: 90`, with its three subjects as a numbered process plus two H3 blocks ("Why heat", "Heat compared with chemical sprays").
  - `what-are-bed-bugs` gives three H3 points (look, feeding, growth).
  - The short sections hold everything the records give: owner 28 words, office 12, hours 15. That is the length coming from the content, as T1 and T10 say.
- C2 (trade knowledge, unbacked claim): met.
  - Biology, signs and entry routes are written with no record, no statistics and no product names, and stay about the subject.
  - The guarantee section claims no guarantee and names the missing terms under Open.
  - Every business claim traces to `services/bed-bugs.md`, `team/overview.md` or the review. "Same day" is flagged under Open because the record is ambiguous.
- C3 (each town page its own page): met.
  - New Providence leads with row new-providence-04 (Murray Hill and the named places), the D.M. review naming the town, and a shared-wall FAQ fit to its apartments.
  - Chatham leads with row chatham-01 (Morris County, Passaic River). It has no review, so its testimonials section carries the owner's recorded credential instead.
  - Shared service material is two sentences per section, worded differently on each page. Headings and questions differ.
  - The unused rows are named under Open with reasons, per #724.
  - The repeat finder shows no repeated passage. That is evidence only, not the verdict.
  - R5 holds: `primary_location` is each page's own town.
- C4: met by `[wfu-c4]` (deliberate breaks recorded at planning). The code matches D1/D2. The stale mark is dropped, and nothing is written on a refusal.
- C5: met.
  - writer-brief § 4 holds T1 and the town rule. § 5 holds T2 and the record definition, with the #724 paragraph byte-identical. § 7 holds T6.
  - No unit file restates the old area rule.
  - The lane loads `primary_location`, `sibling_place` and `reviews`, and checks against § 5's record definition.
  - The coverage file carries T10.
- C6: met (C6 check exit 0).
- C7: met. contracts.md:275, custom-page.md (four places) and the SKILL.md row allow a `child-links` section to list its tagged rows and forbid child listings elsewhere.
- C8: met.
  - The placement clause is stated once in § 7.
  - The grid subheads no longer mention pages, links or clicking.
  - On the recording, every `inputs.internal_links` row sits inside a sentence about its subject:
    - homepage `/bed-bugs/`, in services-overview, in "Our bed bug control starts with an inspection...".
    - bed-bugs `/bed-bugs/new-providence-nj/` and `/bed-bugs/chatham-nj/`, in service-area, in a sentence about where the work is done.
    - Each town page's `/bed-bugs/`, in inspection-and-treatment, in a sentence about the service in that town.

## Docs

The changed carry behavior is documented in extract-unit-specs Step 5c and in the script header, and both match the code. No `AREA.md` is in the diff. No other documented behavior changed.

## Fixes

None.

## Nits

- N1. `carry-wireframe-briefs.ts` adds the untagged parent row only when no row to `parent_route` survives the lock step. If prep wrote a row to the parent tagged with some other `section`, the town page would hold no untagged row for the § 4 shared-material sentence.
  - Deferred because no real source is shown: the IA internal-links input for town pages carries no sectioned parent row in any fixture or recording.
  - Promote to a Fix with a real page plan or internal-links output that gives a town page a sectioned row to its parent.

## Verdict

nits
