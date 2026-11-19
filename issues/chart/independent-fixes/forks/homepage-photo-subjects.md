# Homepage photo subjects (#715)

## Question

Q1. Who judges whether homepage photo subjects converge across a network, on what evidence, where is it recorded, and where does it route?

Q2. Where is convergence prevented when subjects are chosen?

Q3. Does photo relevance rule 1.0.0 change?

### Carries

- Signposts: forks/signposts.md (3a a set-level quality call is a model's recorded choice; no count, score or text match).

## Findings

Merged blind notes: slots/homepage-photo-subjects-merged.md. A 2026-11-19: no committed recording carries rendered-satellite-variety.md or photo-gate.md; rendered-review recordings carry rendered-satellite-review.md (rule text).

Rebuttals: slots/homepage-photo-subjects-rebuttal-B.md, -C.md, -D.md. Lookup (Explore 2026-11-19): `photo-gate.md` generation step says `jobs` lists `{slug, subject, treatment_visible}` with "a page-specific subject from the sitemap row and page body", written by the agent; placement tie-break "prefer the one earlier sites have not used; sameness of placement types across sites is never a failure"; 0 recording meta.json or README references photo-gate. Proposed final shape: slots/homepage-photo-subjects-final-shape.md.

## Taken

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
