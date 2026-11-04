# Design: fixture-weave-recorder

## Binding decisions, verbatim

From issues/chart/about-titles/forks/title-source.md, "Corrections after leaf review 2026-11-03", K1:

Correction (B): the fixture-network weave recorder is machinery (standing design), so a prerequisite leaf `fixture-weave-recorder` delivers it; record-satellite-write-stage.ts is bound to the Summit fixture (:49-52).

From issues/chart/about-titles/CHART.md, operator approval of slots/grant-draft-2.md, door pane t5, 2026-11-03, verbatim: "approved. Do it. The lifecycle needs to run Claude models that are actually being used in the framework for testing."
Meaning for this leaf: every recorded session uses the model and effort the framework pins for the worker skill (write-satellite-batch SKILL.md front matter, today claude-sonnet-5-5 high), read at run time through readPinnedTier and the batch slot pool group (satellite-replay-consumer.ts:237-268), never a hard-coded or substitute model; the recording meta names the model.

From the operator in the framework root session, 2026-11-03, after this leaf failed blocked@implement (implementation/report.md: real verify-network emitted repair units for all 15 unnamed site-3 pages, pre-#343 recorded fixture debt), verbatim choice: "Baseline diff". With it: "unblock it and let's keep moving".
Meaning for this leaf: before any session, the recorder runs the real verify-network once on the untouched fixture of each named site and keeps the findings on units outside the named set as the baseline, keyed by unit id and finding kind. After recording, findings on named units still go through the existing repair and copy cycle. A finding outside the named units passes only when the same unit and finding kind is in the baseline; any other finding outside the named units fails the run. Baseline findings are never repaired, so unnamed units stay byte-stable, and the recording meta lists the baseline findings it carried. Criterion 1 is amended to match in brief.md.

From the operator in the same session, 2026-11-03, after check.repair failed on cross_site_copy_review findings for eight byte-unchanged unnamed site-3 pages (review-B.md OA2), choosing the root session's recommendation "grade only the page we changed" over B's proposed pre-write baseline judgment, verbatim: "no this is good. Let's go with your recommendations. Push these changes, and make it pass the test."
Meaning for this leaf ("Only what we touched"): the mechanical baseline above stays as is. For model-judged copy review, each finding in copy-verdict.json lists the pages it cites. A finding that cites at least one named unit is repaired through the named units only, within the existing repair bound. A finding that cites no named unit is carried, never repaired and never added to a later judgment as a repair: the byte guard proves every unnamed page is unchanged, so the run cannot have caused it. No baseline copy judgment runs before writing. The recording meta lists every carried copy finding with its cited pages. This rule replaces B's OA2 proposal.

From the operator in the same session, 2026-11-03, verbatim choice: "Approve same bounds". Meaning: a third grant in readiness.yaml renews the batch-session and copy-cycle bounds for the runs after this amendment.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: the product is machinery, proven by one known-good case passing (criterion 1, one paid session under the grant) and one deliberate break failing (criterion 2, no session); prepare-briefs, finalize and verify run real.

## Leaf architecture

- Owned: a new recorder script under .claude/workflow/scripts/ for the fixture network, shared helpers factored out of record-satellite-write-stage.ts only where both recorders call them (Summit recorder behavior unchanged), fixture README command inventory line, tests.
- Owned also (A, proof 2026-11-03): the copy-cycle step (judgment session, bounded repair round, recheck) before the verify gate, per write-satellite-content subroutines/phases/verify.md.
- Reused: run-satellite-live-replay helpers (consumer paths, runBatchChunk, trust-key cleanup), prepare-briefs.ts, finalize-network.ts, verify-network.ts, slot pin meta-batch-slot-6.
- State altered: fixture-network sites/<site>/04-content for named page units, the named chrome unit (chrome.json) and those units' weave-manifest entries only, other manifest bytes unchanged (A,B,C).
