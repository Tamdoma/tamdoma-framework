# Design: fixture-weave-recorder

## Binding decisions, verbatim

From issues/chart/about-titles/forks/title-source.md, "Corrections after leaf review 2026-11-03", K1:

Correction (B): the fixture-network weave recorder is machinery (standing design), so a prerequisite leaf `fixture-weave-recorder` delivers it; record-satellite-write-stage.ts is bound to the Summit fixture (:49-52).

From issues/chart/about-titles/CHART.md, operator approval of slots/grant-draft-2.md, door pane t5, 2026-11-03, verbatim: "approved. Do it. The lifecycle needs to run Claude models that are actually being used in the framework for testing."
Meaning for this leaf: every recorded session uses the model and effort the framework pins for the worker skill (write-satellite-batch SKILL.md front matter, today claude-sonnet-5-5 high), read at run time through readPinnedTier and the batch slot pool group (satellite-replay-consumer.ts:237-268), never a hard-coded or substitute model; the recording meta names the model.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: the product is machinery, proven by one known-good case passing (criterion 1, one paid session under the grant) and one deliberate break failing (criterion 2, no session); prepare-briefs, finalize and verify run real.

## Leaf architecture

- Owned: a new recorder script under .claude/workflow/scripts/ for the fixture network, shared helpers factored out of record-satellite-write-stage.ts only where both recorders call them (Summit recorder behavior unchanged), fixture README command inventory line, tests.
- Owned also (A, proof 2026-11-03): the copy-cycle step (judgment session, bounded repair round, recheck) before the verify gate, per write-satellite-content subroutines/phases/verify.md.
- Reused: run-satellite-live-replay helpers (consumer paths, runBatchChunk, trust-key cleanup), prepare-briefs.ts, finalize-network.ts, verify-network.ts, slot pin meta-batch-slot-6.
- State altered: fixture-network sites/<site>/04-content for named page units, the named chrome unit (chrome.json) and those units' weave-manifest entries only, other manifest bytes unchanged (A,B,C).
