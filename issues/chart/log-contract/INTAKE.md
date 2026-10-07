# Intake: log-contract

## Scope
Every batch worker and subroutine writes a log the log-route gate accepts, and checkpoint deliverable lists are read reliably, with a blocked verification shown as a failure rather than a warning.

#142 partial at HEAD: route fixed, Summary/Coverage still missing. Territory code M6 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#130
- GitHub: Tamdoma/tamdoma-framework#136
- GitHub: Tamdoma/tamdoma-framework#142
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#130
# Completed checkpoint phase silently skips its gate when the log lists deliverables as `path` (note)

Source: Tamdoma/tamdoma-framework#130
URL: https://github.com/Tamdoma/tamdoma-framework/issues/130

Unverified intake.

## Observation
A checkpoint phase completed successfully but its checkpoint gate never armed, so the operator's `A` approval was silently ignored (no hook output at all). Cause: the posttool deliverable verification (`.claude/hooks/infrastructure/deliverable-verification.ts`, `extractDeliverablePathFromListItem`) parses each bullet under the log's `## Deliverables Created` heading as a path. It only strips a trailing ` — note` / ` - note` or a whole-item backtick pair. The design-create-mockup refine log wrote:

```
- `.spec/workspaces/website/deliverables/design/mockups/stopsol/final.html` (round 1 output, byte-identical to the base)
- `.spec/workspaces/website/deliverables/design/mockups/stopsol/_applied-annotations.json` (new, round 1 block)
- No writer deliverable touched.
```

All three bullets became "Deliverable not found" (`` /repo/`.spec/...final.html` (round 1 output...) `` and `/repo/No writer deliverable touched.`), the disposition was `blocked`, no step commit was written and the gate did not arm. The only signal is a WARN `deliverable-verification-failed` that the operator does not see when the skill runs forked in the background.

## Location
Stopsol, blueprint `local-business-website`, phase `mockups-refine` (checkpoint: yes), skill `design-create-mockup` route `mockup-refine`. Hook path: `posttool/skill-completion.ts` → `evaluateVerificationDisposition` → `runDeliverableVerification`.

## Reproduction
1. Run any blueprint skill whose log lists deliverables as `` - `path` (note) `` or includes a prose bullet under `## Deliverables Created`.
2. The skill returns DONE and the log is complete.
3. No checkpoint gate in `.hook-state.json`, no step commit, and typing `A` produces no hook response.

Always reproduces for that log shape.

## Expected behavior
Judge function, not format: read the backticked path from a bullet with any trailing note, ignore bullets that hold no path, and never let a completed skill silently skip its checkpoint gate. Local fix applied in Stopsol: take the first backticked segment when present, otherwise the existing separator logic, and treat a candidate with no path separator as prose (not a deliverable). Added a test for both shapes in `deliverable-verification.test.ts`.

## Urgency
Blocks blueprint progression at any checkpoint phase whose log uses this common bullet shape, and it fails silently, so the operator sees an approval that did nothing. Workaround: fix the log format and re-run the skill.

## Source: Tamdoma/tamdoma-framework#136
# design-shape-extraction-batch log template lacks ## Summary and Coverage:, so every batch halts on the log-route hook

Source: Tamdoma/tamdoma-framework#136
URL: https://github.com/Tamdoma/tamdoma-framework/issues/136

Unverified intake.

## Observation
design-shape-extraction-batch's log template had no `## Summary` heading or `Coverage:` line. The log-route hook (`.claude/hooks/validation/validate-log-route.ts:80-118`) requires both. Every batch that followed the template halted on its log write. In Stopsol, 4 of 5 batches halted in round 1, and advance-phase then refused because the failed records were not superseded. Round 2 needed handoffs copied by hand because `batch-lane.ts create` skips units whose output files already exist.

## Location
`.claude/skills/design-shape-extraction-batch/SKILL.md` (log format and reply format), blueprint `local-business-website` phase design-components.

## Reproduction
Dispatch any design-shape-extraction-batch handoff. The agent writes the log per the template, and the hook blocks it. Seen in Stopsol on 2026-10-05 in 4 of 5 batches.

## Expected behavior
The template matches write-batch: `## Summary`, then `Coverage: complete | residue: ...`, then `## Units`. The reply format is `DONE | PARTIAL | FAILED` / `Log:` / `Coverage:`. The local fix does this, and the re-run passed 5 of 5.

## Urgency
It blocks the design-components phase. Workaround: fix the template and re-dispatch with hand-made round-2 handoffs.

## Source: Tamdoma/tamdoma-framework#142
# composition-slot-audit log instructions conflict with the log-route hook

Source: Tamdoma/tamdoma-framework#142
URL: https://github.com/Tamdoma/tamdoma-framework/issues/142

Unverified intake.

## Observation
`test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` tells the agent to write `Route: default (composition-maps-impeccable-audit: composition-slot-audit)` and does not mention a `## Summary` section. The validate-log-route hook blocks that Route value (must be a key in the skill's routes map) and requires a `## Summary` heading ending with exactly one `Coverage:` line. An agent following the subroutine literally gets its log write blocked.

## Location
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (log instruction, near line 126)
- `.claude/hooks/validation/validate-log-route.ts`
- Phase `composition-maps-impeccable-audit`, blueprint `local-business-website`

## Reproduction
Stopsol, 2026-10-05. Run the composition slot audit and write the log as the subroutine specifies. The hook blocks it. Every time.

## Expected behavior
The subroutine matches the hook. Local fix applied in Stopsol: the instruction now says `Route: default` and requires a `## Summary` section ending with exactly one `Coverage:` line.

## Urgency
Low. The agent recovers after the block. Workaround: the local doc edit.

## Agent findings
- validate-log-route.ts:81-99 requires ## Summary ending with one Coverage: line (A).
- Missing in 6 batch skills: design-variant-batch, dev-assemble-batch, dev-extract-batch, test-check-batch, test-meta-tag-batch, test-schema-batch; plus test-audit-design-impeccable SKILL and 3 phase subroutines incl. composition-slot-audit.md:126 (A).
- #130: deliverable-verification.ts:36-51 bullet parse; blocked verification only WARNs (skill-completion.ts:399-400, 437-439) (A).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
