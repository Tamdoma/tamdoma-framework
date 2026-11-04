# Intake: lost-completion-replay

## Scope

A skill dispatch whose completion write was lost to a hook-state lock timeout closes its phase through recheck-completion from proven terminal evidence, with no hand edit of hook state and no completion of a still-running worker.

Merged map chart 2: replay through the existing completer; lock-acquisition reduction is an open fork.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#522
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#522

# After #513, a forked batch whose PostToolUse:Skill completion lost the hook-state lock stays open with no claim, so recheck-completion refuses it and network-rendered-review still cannot close

Source: Tamdoma/tamdoma-framework#522
URL: https://github.com/Tamdoma/tamdoma-framework/issues/522

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

This is the part of the #513 case that is still open after updating to release 521ffe4.

`bun .claude/hooks/scripts/recheck-completion.ts --step network-rendered-review` now completes batch b1 (`rendered-review-r11-b1.json`), commits `satellite-network-v2: network-rendered-review done (13/17)`, then prints:

`still waits on: dispatch seo/satellite-network/sun-aesthetic-2026-q4/08-review/handoffs/rendered-review-r11-b2.json`

Batch b2 (unit `network-variety`, skill `test-rendered-satellite-batch`) ran in the foreground and returned DONE. Its log `.spec/testing/logs/test-rendered-satellite-batch/2026-10-30-rendered-review-r11-b2.md` has `result: DONE`, `coverage: complete`, and `08-review/variety-findings.json` is written.

Its `PostToolUse:Skill` hook for tool_use `toolu_01UnkenLBRC5iUDjcsfw2uAp` logged:

`[hook-state] Failed to acquire lock within timeout` / `[tamdoma][ERROR][posttool-skill] Hook error: [hook-state] Strict mutation lock acquisition failed - state not persisted`

This happened at the same moment the three b1 children from #513 stopped.

The `skill_dispatches` record for b2 has no `completed_at` and no `completion_outcome`. `08-review/unit-outcomes.json` has no r11 `network-variety` row.

What follows:
- `bun .claude/hooks/scripts/recheck-completion.ts --step network-rendered-review` prints `refused: completion already passed (step 'network-rendered-review')`.
- `... --step network-rendered-review --session <id> --window .../rendered-review-r11-b2.json --opened_at 1793369613864` prints `refused: record .../rendered-review-r11-b2.json has no claim and no blocking verdict`.
- `bun .claude/workflow/scripts/advance-phase.ts --from network-rendered-review --manifest seo/satellite-network/sun-aesthetic-2026-q4/08-review/review-manifest.yaml` prints `refused: manifest coverage incomplete ...: missing unit outputs: network-variety`.
- Re-dispatching b2 is blocked by pretool `log-collision` (its log is DONE), and `enter-blueprint ... --at review-prep` refuses on the open record (seen before the update).

## Location

satellite-network-v2 `network-rendered-review` phase. Involves `posttool-skill` completion, the hook-state lock (`.claude/hooks/infrastructure/hook-state-core.ts`), and `.claude/hooks/scripts/recheck-completion.ts`.

## Reproduction

1. Run a foreground forked batch whose PostToolUse:Skill completion fires while other hooks hold the hook-state lock (here, three background children stopping at once, with a ~9.8 MB `.hook-state.json`).
2. The completion mutation times out and nothing is persisted.
3. Run recheck-completion, then advance-phase.

Seen once.

## Expected behavior

A dispatch whose completion was lost to a lock timeout can be replayed by recheck-completion, or the completion retries, so the phase can close from the DONE log and its outputs.

## Urgency

The network is still blocked before network-review-verify and the human gate. All review outputs are written and valid. Workaround: none found in the workflow.

## Suspected cause

- Main condition: the same lock timeout reported in #513 (`LOCK_TIMEOUT = 5000`, `hook-state-core.ts:704`), this time in posttool-skill's strict mutation. The admission record is left unclaimed and uncompleted.
- Contributing condition: recheck-completion replays only claimed records or records with a blocking verdict ("has no claim and no blocking verdict"), so an admitted-but-never-completed foreground record has no replay path. The #513 delivery ("transcript-hook-trailers") covered the child transcript proof, not this record.
- Whose view: agent.
- Files read: `.claude/hooks/scripts/recheck-completion.ts:1-40`, `.claude/hooks/infrastructure/hook-state-tracking.ts:1120-1175`, the b2 `skill_dispatches` record in `.spec/workspaces/seo/orchestrator/.hook-state.json` (read only), and the session transcript hook attachments for the tool_use above.
- Not inspected: the posttool-skill completion code path and any retry it has.
- Related reports:
  - Tamdoma/tamdoma-framework#513 (closed). Same lock timeout, fix delivered for child transcripts, and that report noted that b2 stayed open without inspecting it.
  - Tamdoma/tamdoma-framework#467 (closed). A timed-out pretool-skill leaves a claim with no worker, which is a different hook.
- Searches run on Tamdoma/tamdoma-framework, all states: "posttool-skill lock" and "no claim and no blocking verdict" (limit 6 each).

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
