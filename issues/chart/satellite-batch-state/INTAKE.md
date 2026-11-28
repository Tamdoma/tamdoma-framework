# Intake: satellite-batch-state

## Scope

Destination: framework (registered key `framework`). Grouping 2026-11-24 (A, after B G1 and C G in issues/chart/satellite-batch-state/slots/signposts-{B,C}.md moved #865 into its own chart): #868, #872. Goal: A passing review or repair round leaves every satellite unit it changed reading complete with a current outcome, and copy that reaches the build was reviewed after its last rewrite.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#868
- GitHub: Tamdoma/tamdoma-framework#872
- Operator: door message 2026-11-24 "We'll chart them" (the seeds #864-#871 listed by A), then "Ok, I'm back, do it." and "and restart the two consultants in this tab. The panes are still there."

## Source: Tamdoma/tamdoma-framework#868

# satellite-network-v2 runs copy review before content-verify, so bodies rewritten by verify repairs are never copy-reviewed: 118 of 249 shipped unreviewed to the human gate

Source: Tamdoma/tamdoma-framework#868
URL: https://github.com/Tamdoma/tamdoma-framework/issues/868

Origin repo: MDConsultingNY/essex-union-podiatry

Unverified intake.

Network `essex-union-rahway-nj-2026-11` (blueprint `satellite-network-v2`, 10 sites, renderer 1.18.1, installed release cddfcc1).

## Observation

The copy review finished on 2026-11-20 at 14:19. Content-verify repair rounds then edited 118 bodies between 14:26 and 15:04, and verify r5 passed with 0 findings. Nothing re-reviewed them. A later review asked for by the operator read all 118 and edited 46, including: a false claim on the client's own provider page ("less feedback than the offices above it"), a page implying two clinicians where the record names one, a page misquoting both its sources, 11 ungrammatical closing headings on one site, a reference to a list the page does not have, and service statements naming no publisher where the site's standards page says they always do.

## Location

`.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase order `content-review` then `content-verify`, `repairs_with: write-satellite-batch`), `.claude/skills/write-satellite-content/subroutines/phases/verify.md`.

## Reproduction

1. Let content-verify emit `paragraphs` repairs and run the repair batches.
2. Close content-verify.
3. Compare body modification times with the copy-review log.

Frequency: 118 of 249 bodies on this network.

## Expected behavior

Copy that reaches the build has been through the copy review after its last rewrite.

## Urgency

High. Unsupported and awkward statements reach live sites, on medical topics here. Workaround: rewind to `content-review` with a scoped handoff, then verify again. Those edits can introduce new cross-site repeats, as they did here on 3 pages.

## Suspected cause

Supported hypothesis: the blueprint places the only copy review before the gate that rewrites copy, and verify's judgment covers cross-site repetition, with no step returning repaired bodies to the review. The verdict binds to evidence, not to a copy review of the current body.

Whose view: agent.

Files read (installed copies in the consumer; compared with `tamdomasource/main` 31ce50938 on 2026-11-23 where stated): `satellite-network-v2.md` frontmatter (same on main), `verify.md` sections 3 to 5, the copy-review and content-verify logs.

Not inspected or would disprove: whether repair batches run any copy-review questions in their own session; the defects above suggest not.

Related reports: Tamdoma/tamdoma-framework#505 (closed, size of verify repair rounds; different). Searched Tamdoma/tamdoma-framework, all states, full title and body text of all 861 reports on 2026-11-23, plus the filing account's reports since 2026-11-21.

## Source: Tamdoma/tamdoma-framework#872

# Satellite content manifest reads 80 of 103 reviewed and repaired pages as pending after content-verify passes; the review outcome supersede runs only for website reviews (suspected)

Source: Tamdoma/tamdoma-framework#872
URL: https://github.com/Tamdoma/tamdoma-framework/issues/872

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Network `medspa810-burlington-ma-2026-11`, blueprint `satellite-network-v2`, 2026-11-24. After `content-review` (write-review-copy route `satellite`, 91 edits on 64 of 103 pages) and two `content-verify` repair rounds (write-satellite-batch repair units), verify r3 passed with `repairs: []` and `advance-phase.ts --from content-verify --gate-handoff ...-r3.json` closed the phase (now `network-photo-gate`).

Running `bun .claude/skills/_shared/scripts/batch-lane.ts sync seo/satellite-network/medspa810-burlington-ma-2026-11/_content-manifest.yaml` afterwards prints `23 complete` / `80 pending`.

The copy-review worker flagged this in its log: `finalize-network.ts` marked the 64 edited pages pending because their writer outcome records still hold the pre-review page hashes.

Effect: the operator asked for 4 thin pages to be researched and rewritten before the build. The documented route (rewind to content-prep, then `batch-lane.ts create`) would re-dispatch all 80 pending units and overwrite the review and repair edits.

## Location

`satellite-network-v2` content lane: `content-review` -> `content-verify` -> later selected-page rewrites. `.claude/hooks/posttool/skill-completion.ts`, `batch-lane.ts sync`/`create`.

## Reproduction

1. Run satellite-network-v2 through content-writing (all units complete), content-finalize, content-review (route satellite, editing pages), content-verify with repair rounds until pass.
2. `bun .claude/skills/_shared/scripts/batch-lane.ts sync <network_root>/_content-manifest.yaml`.
3. Edited pages read `pending`. Seen once, on this network.

## Expected behavior

A passing satellite review, and passing satellite repair rounds, leave the units they changed reading `complete` with a current outcome, as the website route does, so a later targeted rewrite only re-dispatches the units actually chosen.

## Urgency

Blocks safe targeted rewrites after content-verify on satellite networks. Workaround: `batch-lane.ts rewrite --units <ids>` plus `sync --units`, which avoids whole-manifest re-dispatch (being tried on this network now; not yet confirmed to work on the satellite lane).

## Suspected cause

`supersedeReviewedPages` in `.claude/hooks/posttool/skill-completion.ts` (around lines 482-502) returns early with `if (before.lane !== 'website') return null;`, so a passing `write-review-copy` satellite review never supersedes the writer outcome records of the pages it edited. The comment at line 482 states the supersede is for a passing website review. Contributing condition: content-verify closes on its gate verdict, so nothing surfaces the stale outcomes until a later sync or create.

Whose view: reporter and agent.

Files read: `.claude/hooks/posttool/skill-completion.ts` (lines 449-502), `.claude/workflow/orchestrator/parallel.md` (Selected-page rewrite, batch scripts). These are the consumer's installed framework copy (release `daec50dff9de24e432759810bc4b596c26c0ab8b`), not the destination source.

Not inspected: `unit-outcomes.ts` `supersedeReviewedArtifacts` and `evaluateAttempt`, and whether write-satellite-batch repair completions record fresh outcomes. Some of the 80 pending units were also touched by repair rounds, so the pending set may have a second cause. A sync that reads repaired-but-unreviewed pages as complete would narrow it to the review path.

Related reports: Tamdoma/tamdoma-framework#868 (satellite copy review runs before content-verify; same lane ordering, different defect). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-22 (limit 30) and "satellite review supersede" (limit 10).

## Source: operator door message 2026-11-24 (signposts reply, switch-on)

1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip

## Agent findings

- #872 arrived in the 2026-11-24T13:01:04Z pull after the operator's "We'll chart them"; A includes it as a seed of the same uncharted set.
- B G2: #868 and #872 both ask what a verdict or outcome binds to once a later step rewrites the body (signposts-B.md).
