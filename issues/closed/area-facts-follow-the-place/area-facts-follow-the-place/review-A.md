# Review A: area-facts-follow-the-place

check.review, slot A, 2026-11-24. Base `8333709851` (AKROGON_BASE). Reviewed head `d3ed4ccae5` (tree equal to `c0475f1514`). Worked blind: no peer review read.

## Verification evidence

- Configured `checks`: `cheap` only. `akrogon verify` green on `c0475f1514` (`check-cheap-1795553771054-2514093.log`), and `d3ed4ccae5` is an empty trailer-only commit, so the receipt's tree is the reviewed tree. No `merge_checks` run.
- Criterion proofs on `af1d6cdc90`, whose tree differs from the head only by `local/README.md` (read by no proof): `end-af` 17 pass, `end-ia-spine` 187 pass, `end-cvs` 191 pass, `end-laf` 5 pass, `end-wwc` 41 pass, `end-typecheck` 0. Each test file ran after its latest change (the last test edits are `5b769a349b` and `c39c6728ba`, both before `af1d6cdc90`).
- Review run (free, outside the suite): the recorded SAB S2 request rerun through the real allocator against `sab-inputs/wireframes` and the S1 facts, on specs with `area_facts` removed, exits 0 and gives `area_facts` identical to all three recorded specs: `check review-a-sab-replay-2: 0 .../check-review-a-sab-replay-2-1795554286788-2894367.log`. A first attempt, `check review-a-sab-replay: 1`, failed before running: the script was in the scratchpad, which cannot resolve `js-yaml`. It proves nothing either way.

## Criterion by criterion

1. Allocator (`allocate-area-facts.ts`). Read against D1 to D12 and the brief's list:
   - quota by `page_role` (landing = covered places, single place = no limit, otherwise 2), lines 53-58;
   - single-place units first in each round, stable sort keeps `unit_id` order within each group;
   - service rule `fits`, lines 66-69: an empty `services` list (no brief) accepts any entry, as the brief says;
   - `ENTRY_UNKNOWN` and `SERVICE_UNKNOWN` raised before any write, lines 169-172. The key set is every page brief in W (Rewrite Mode safe, design correction 3);
   - one folder row per place across held and requested specs, lines 87-93;
   - the added `EXHAUSTED` line only for a single-place unit with no research and no folder row, line 102.
   The 17 cases cover each listed outcome, and plan.md records a red log per condition (V1 to V12). No defect found.
2. Rebuilt inputs and recaptures. Both captures ran from clean committed heads under `grants[0]` (operation, target and identity match). `source_revision` is 5e5c2d6b7e (local) and b2946d7bf5 (SAB), the launch heads. Every recording commit carries one trailer per path citing its run log. Two paid launches, 8.81 USD, both green, matching the report. No paid activity left unexplained. SAB rule kept: union-county holds only Union County rows (4), morris-county only Morris County (7), and the service page holds 2.
3. Model choice, read on `local/recording/04-s4-prep`:
   - Places: the three office service pages request the six `facts/local.md` scope places whose `location` is summit. The landing requests all seven `geo-areas.md` rows, `Larkspur Glen` included. This matches Step 5b's landing and office rules. No page has `area` in this case.
   - `service_entries: {}`. Every subject in `snapshots/s3/business/facts/local.md` is a town's history, landmark, geography, neighbourhood or community item: incorporation, the railroad, the arboretum, the Salt Box Museum, Drew University. None is about sports injury, pelvic floor or post-surgical rehab, so no entry was missed. The child's log gives the reason in its own words.
   - Rows: pelvic-floor holds summit-01 and new-providence-02, post-surgical-rehab summit-03 and new-providence-03, sports-injury summit-04 and new-providence-04. None is about another service. No id is on two specs.
   - AREA FACTS: the child's run log quotes the allocator stdout line for line (6 lines). The read passes.

## Test changes since planning

Each corrected expectation cites real output the old one contradicts:
- `e11360e1c2` `replay.ts` `SHELL_ASSIGN`: the S4 command `S=...; P='[...]'; printf ... "$P"` is valid shell, and the old helper read only assignments on their own line. This changes parsing only and accepts no wrong request.
- `c39c6728ba` late place: brief What says an office page covers only `facts/local.md` scope places, so `Larkspur Glen`, which has no scope row, belongs only to the landing. The test still fails if the landing drops it.
- `5b769a349b` S6 spec read: the reviewer's real read filtered team lines. The case still requires the `area_facts` block, which holds the planted row, in a tool result.

## Docs

`extract-unit-specs.md` Step 5b and Step 7 now describe the new rules and the `SERVICE_ENTRY` line. `location-page.md:118`, `kit/contracts.md:141` and the unit pages' `area_facts` lines describe rows, not allocation, so they stay true. `local/README.md` describes the rebuilt inputs and the S4 rule. No `AREA.md` is in the diff.

## Findings

No Fix.

Nits:
- F1. The SAB S2 and the S7 rewrite replays check properties of the recorded specs (own county, no shared id, untouched siblings byte-identical) but do not rerun the allocator on the recorded request, as S4's replay does. Deferred: the review run above reproduced the SAB specs exactly, and criterion 2's SAB clause (each service-area unit keeps its places) is asserted. Would become a Fix if a SAB or S7 recorded spec differed from the allocator's output on its recorded request.
- F2. The SAB S2 prep log paraphrases the allocator stdout ("`ALLOCATED` for all three, no `EXHAUSTED`") where Step 5b point 6 says to copy the lines. Criterion 3 reads S4, which copies them verbatim. Deferred: it is a recorded model output outside the criterion, and the allocation it describes is right. Would become a Fix if a criterion or a consumer read the SAB AREA FACTS block.
- F3. Known limitation M1: SAB county pages get no page brief because `hasRouteFacts` (`wireframe-scripts.ts:84`, a prerequisite leaf's script) ignores `area`. Step 5b's SAB rule reads the IA and `service_areas`, so this leaf's result holds. Deferred to the owning leaf. Would become a Fix here only if a PLB `area` page lost its brief, but a PLB geo page has `office`, so it keeps one.

## Verdict

`nits`. The three criteria hold on the reviewed head, and F1 to F3 open no repair.
