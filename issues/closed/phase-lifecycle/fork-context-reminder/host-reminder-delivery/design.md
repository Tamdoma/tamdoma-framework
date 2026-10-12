# Design: host-reminder-delivery

## Binding decisions, verbatim
From [INTAKE scope](/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/INTAKE.md), "Settled without a fork (A,B)", approved with the grouping by the operator 2026-10-12 ("1a"):
"#225 context delivery treats a recognized host-only reminder consistently in both candidate counting and first-entry ordering, still fails on two real prompts, corrupt fingerprints and missing pages, and does not skip every `isMeta` entry (the real prompt is meta too, `context-delivery.ts:72`). SubagentStop stays the completion owner per skill-fork-lifecycle; Read acknowledgment is not a completion channel."

"Recognized host-only reminder" is interpreted as: a sidechain user entry for the agent whose whole text, after trimming outer whitespace, is exactly one `<system-reminder>` block, whether `message.content` is a string or text blocks. This is the #225 workaround's rule and the recorded 2.1.274 shape.

From [manual-checkpoint-residual](/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/manual-checkpoint-residual.md), Taken, operator 2026-10-12, "1a": the earlier manual `seo-review` stall is off route with its cause unresolved. #223 stays a source of this leaf. Its closing note says the backlink symptom was fixed and the earlier `seo-review` report was never confirmed or reproduced. This leaf claims nothing about `seo-review`.

Foreclosed: skipping every `isMeta` entry, deferred-Read completion, matching only the "Other agents active" wording.

Excluded binding decisions: step-commit-ownership, promotion-ignored-state and checkpoint-skip (owned by their leaves).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, read as: criteria 1-5 are classifier behavior proven through `checkContextDelivery` with transcripts built from the recorded host reminder entry combined with an existing committed recording's prompt. These are hand-written edge inputs carrying a recorded host shape, labelled as such, not new recordings under the replay spine. Criterion 1 is the bug fix, red on base and green on head. Criteria 2-5 each show one deliberate break. Criterion 6 is proven at the completion boundary (SubagentStop completion through the shared completer) with the existing hook test helpers. No live run: the recorded entry already carries the host shape, so no smaller-than-live gap remains. No new machinery. Proof runs in the blocking `selftest` check.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/infrastructure/context-delivery.ts`: one host-reminder predicate used by both candidate counting and first-identity ordering in `firstPrompt`.
- Tests under `.claude/hooks/tests/` (`context-delivery.test.ts` and a completion-boundary test) and their fixtures.
- (A,B) A fixture under `.claude/hooks/tests/fixtures/` holding the recorded entry's exact bytes and its provenance, copied once from the handoff source `/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/host-reminder-entry.jsonl` (provenance in `host-reminder-entry.md` beside it). Tests read only the owned fixture. Nothing under `issues/` is read at test time or edited.

Interfaces: delivery verdict strings are unchanged.

Exclusions: no change to completion ownership, fingerprint rules, the recordings replay spine or the context-acceptance runner, and no change to `seo-review` or manual checkpoint arming.
