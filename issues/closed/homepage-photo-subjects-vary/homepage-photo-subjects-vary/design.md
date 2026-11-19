# Design: homepage-photo-subjects-vary

## Binding decisions, verbatim

Copied from the chart `issues/chart/independent-fixes/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Homepage photo subjects (#715) (issues/chart/independent-fixes/forks/homepage-photo-subjects.md, Taken)

2026-11-19, A's pick under full autopilot (round 1: 1a 2a 3a; operator words never supplied it). Decided by: signpost 3a (a set-level quality call is a model's recorded choice; no count, score or text match), standing design's model-choice line (a choice is read, not tested, and never buys a paid call); where they are silent, removing over adding and price.

The network variety review records, for every multi-site network, whether satellite homepage photos converge on one subject, and verify sends a converged group with an unapproved home photo to photo repair before any design request.

Binding decisions:
1. Judge: the `network-variety` unit (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`) writes a required `homepage_photos` block in `variety-findings.json` wherever variety findings are required (two or more sites), also when fewer than two sites carry home photos: per site, the photos visible on its home capture; an explicit `converged` or `not converged` call with a non-blank reason; when converged, groups of two or more sites drawn from the findings' sites, each naming the shared subject. The parser refuses anything else; a missing block fails loud.
2. Record: `writeVarietyFindings` writes the block, and `VARIETY_FINDINGS_SCHEMA_VERSION` moves to 1.1.0; an old 1.0.0 file fails loud.
3. Approved home photos: for each home entry (home page from `03-ia/sitemap.json`, entries from `06-images/photos.json`), the entry's `file` and the sha256 of its image bytes under `06-images/` equal the same file and bytes in the site's current deployed snapshot tree (`deployed-snapshot.ts`: `current.json` names the revision, `revisions/<revision>/tree/` holds the site root; written only by deploy and cadence). A site with no deployed snapshot has no approved home photos. One right answer, so the script decides it; `alt` or `placement` edits on unchanged photos do not count.
4. Route: verify sends a converged group to the photo repair halt (`PHOTO_REPAIR_REQUIRED`), never to design repair, when the group holds a site without approved home photos, halting before any design-request write. The halt names those sites as the ones to change, new photos (generation or a new drop) first and new placements second, and the other members as context. A converged group whose sites all have approved home photos does not halt; verify prints one line per group naming its sites and subject.
5. Prevention: one guidance line where the generation plan's `jobs[].subject` values are written in `dev-render-satellite/subroutines/phases/photo-gate.md` (spread home subjects across the plan's sites) and one beside the placement tie-break for dropped photos, naming varied business scenes: consultation, front desk, staff at work, equipment or product in use. Guidance only.
6. Rule 1.0.0 stays. The leaf states that "the varied business scenes pass 1.0.0" is unproven until a real run.
7. Costs stated in the leaf: the repair loop ends at the existing human gate, and the leaf names by path whatever bound the photo repair route already has, adding none; a run with both a converged halt and `same_design` pairs writes no design request that run.
8. Proof, script only: schema, parser and writer for the block; verify routing: a never-deployed converged network halts and halts again on a rerun with no photo changed; a homepage copy or alt edit on a deployed converged group does not halt and prints the group line; a deployed site whose home image bytes changed under the same file name halts; a partial repair leaving unapproved sites in the group still halts; not converged passes; missing block fails loud; hand fixtures updated. The convergence call itself is read on the next real network run, and the leaf names that as unproven.

Pitfalls avoided: pairwise review missing set-level sameness (network block); design repair burning its allowance on photos (photo route); a plain rerun clearing the halt (deployed-snapshot fact, not review carry); old approved networks halting every unrelated cycle (approved photos print, do not halt); a regenerated photo under the same name passing (byte identity); a count or score standing in for the call (model's recorded choice).

Rejected: pairwise `same_design` lane; a separate batch unit; the placement agent judging itself; a paid variety run; rule bump to 1.1.0 in this leaf; `photo-carry.json` as the routing fact (resets on rerun, counts copy edits, no cycle marker for peers; B, C, D check 3); the affected-site set alone (halts unrelated cycles, B check 2).

Standing dissent: C, rule 1.0.0: "setting" may refuse "equipment close-up", and "spa" sits in a rule used across niches (slots/homepage-photo-subjects-rebuttal-C.md); recorded under CHART.md Off route.

Final-shape checks: slots/homepage-photo-subjects-final-check-{B,C,D}.md, -final-check-2-, -final-check-3-, -final-check-4-; check 4's corrections (byte identity, file not whole entry) restate decision 3 and add no mechanism.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the convergence call is a model's recorded choice (who: the `network-variety` unit; evidence: every site's home captures; record: `homepage_photos` with its reason), read by the reviewing seat, never tested by a count or score and never buying a paid call. Routing by approved home photos has one right answer and is proven by script on hand fixtures. No committed recording carries `rendered-satellite-variety.md` or `photo-gate.md`.

## Held disagreements

- not a decision, the decision stands. Against forks/homepage-photo-subjects.md Taken 6 (rule 1.0.0 kept). C: "setting" may refuse an equipment close-up, and "spa" sits in a rule used across niches (slots/homepage-photo-subjects-rebuttal-C.md). State: settled by A's pick, dissent standing; recorded under CHART.md Off route.

## Leaf architecture

Owned surfaces: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` (block instruction), `.claude/skills/_shared/libraries/variety-findings.schema.json` and `satellite-review-records.ts` (`writeVarietyFindings`, `parseVarietyFindings`, `VARIETY_FINDINGS_SCHEMA_VERSION` 1.1.0), `verify-rendered-review.ts` and `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (approved-photo fact, routing, halt text, printed group line), `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (two guidance lines), hand fixtures under the homepage-chain tests, and every 1.0.0 variety fixture moved to 1.1.0: `.claude/hooks/tests/unit-outcomes.test.ts`, `satellite-review-spine.test.ts`, `test-audit-satellite-network/test/run-fixtures.ts`, `verify-rendered-review.test.ts`, `all-kind-review.test.ts`, `second-design-verdict.test.ts`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `fixture-network/phases/rendered-pairs-test.ts`, the three `homepage-chain/review/*/variety-findings.json` and the `_schema_version` example in `rendered-satellite-variety.md` (leaf review 2026-11-19) (A,B,C).

Interfaces: `homepage_photos: {sites: [{site, photos}], call: converged|not_converged, reason, groups: [{sites, subject}]}` (names for the plan to settle within decision 1). Approved = each home entry's `file` and sha256 of its bytes under `06-images/` equal the current deployed snapshot tree's (`deployed-snapshot.ts` `current.json`, `revisions/<revision>/tree/`).

Exclusions: rule 1.0.0 text (unchanged), pairwise `same_design`, design repair.

State changes and consumers: every reader of `variety-findings.json` takes 1.1.0. `.claude/skills/_shared/scripts/unit-outcomes.ts` `parseVarietyArtifact` catches a parse refusal and returns no findings, which marks the variety unit not current, so an old file reruns the unit; the leaf keeps that and proves it (leaf review 2026-11-19) (A,B). Open for the plan: the existing bound of the photo repair loop to name by path; where verify reads the site and snapshot roots.
