# Final-shape check B: lean-walk-control

Slot B, 2026-12-05, main at 49106eb475. Read: `picks-final-shape.md`, `map-rebuttal-C.md`, `map-rebuttal-D.md`. Code lines below were checked by me unless marked (agent). Hooks page read again today.

Eight disagreements. N1 to N5 break a walk if built as written. N3 corrects my own rebuttal B2.

## N1 · P6.1 breaks P6.3: the approval skill runs as a fork

- Fact: `admin-satellite-approve` and `admin-satellite-reject` are `context: fork` (`SKILL.md` frontmatter). The approve skill's worker runs `scripts/resolve-gate.ts` itself (`admin-satellite-approve/SKILL.md`, the `bun ... resolve-gate.ts` step). `satellite-network-v2.md` names it as `approval_skill` on `network-human-gate`.
- P6.1 mints a ticket only when `agent_id` is null and says a fork gets none.
- Consequence: the one live `approval_skill` path is refused on every run.
- Needs a rule: the Bash hook also mints for the bound worker whose binding (P4) names this visit's `approval_skill`, for that skill's own script only.

## N2 · P1.2 with P7.2: a manifest phase with one unit that cannot complete has no legal advance

- Fact: a unit is finished only when `disposition === 'complete'` and `current` (`unit-outcomes.ts` `unfinishedUnits`). Failed, refused and unresolved units stay unfinished for good (agent: only four dispositions exist).
- Fact (agent): the only path that advances past such a unit today is operator residue acceptance, saved in hook state (`advance-phase.ts` `acceptedCoverageUnits`, `record-residue-acceptance.ts`).
- P1.2 removes residue acceptance as an input and P7.2 deletes residue triage.
- Consequence: the phase stalls, or the model edits the manifest to drop the unit, which cuts coverage with no operator decision.
- Needs: one operator acceptance of named units as a decide action, proven by the P6.2 prompt stamp, saved on disk keyed to the visit. This is an operator approval, so S1a allows it. The triage engine still goes.

## N3 · P1.2: the output list my B2 pointed at is the commit list, and it is empty for most handoffs

- Fact: `step_outputs` comes from `step-baseline.ts` `resolveStepOutputs`. Its own comment: paths are "blocklist-filtered, so a handoff rooted under .spec/ or .temp/ resolves to []". `handoff-schema.md` (Outputs) puts `deliverable_dir` under `/.spec/` or `/.temp/` by default. When items are absent the list is one directory, not files.
- Consequence: "existence of each declared output" checks nothing for a `.spec` deliverable. The only real plain-phase fact left is the binding (P1.3).
- Needs a stated list: `outputs.deliverable_dir` holds at least one entry other than the promotion marker, plus each `work.items[].output_path` file. Read from the raw handoff fields the admission hook already has (`hook-state-tracking.ts` `buildDeclaredOutputAuthority`). Skills with `output-type: log` have no list and close on the binding.
- Also P1.4 deletes `step-baseline.ts`, but the phase-close commit needs `resolveStepOutputs` and `commitSourcesFor`, both defined in that file (`advance-phase.ts` imports the first through `step-commit.ts` and the second directly). Keep those two. Without the baseline, the commit takes every uncommitted change under the declared roots, including edits the visit did not make.

## N4 · P1.2 and P1.4: promotion cannot be a decide input, and existence must follow the promotion

- P1.2 lists the promotion result as an input "read by the command and passed in". That runs promotion before decide.
- Fact: promotion renames the whole local root to the shared root and leaves only `promoted-to.txt` (`shared-promotion.ts` `ensureSharedPromotion`). Agent: a later write to the local root makes the next promotion delete the entire shared root first (`promoteSharedDeliverableForHandoff`).
- Consequences:
  - Decide refuses on another fact after the deliverable has already moved.
  - On the P2.2 retry (crash after promotion, before the tuple rename), the declared path holds only the marker. The existence check refuses a correct phase, or passes on the marker alone.
  - P6.2's "decide facts hold" can never be true before approve if promotion is one of the facts.
- Needs: pure decide first on the declared paths. Promote only when decide would advance. A promotion failure then refuses. The existence check follows the marker when it is present.

## N5 · P4.1: "bound at the worker's first tool event" is not today's rule and misbinds

- Fact: today the bind comes from the Skill call's own receipt, keyed by handoff path (`posttool-skill.ts` main, `asForkedReceipt`). Before the receipt lands, an unbound `agent_id` resolves to every open unbound fork dispatch in the session, and nothing is claimed (`running-dispatches.ts` `runningDispatches`). No `agent_type` or skill check exists there.
- Consequence of a claim at first tool event: with two open unbound bindings, or one stray Agent-tool subagent, the wrong agent takes the binding. The real worker then has no scope and P3 refuses its writes.
- Needs: bind from the receipt as today. Before it, resolve to the open unbound set without claiming.
- Probe: whether `agent_type` on a forked skill's events names the skill. `hook-logger.ts` `hookStdinData` parses it and no binding code uses it. If yes, the match is exact with no receipt.

## N6 · P2.2: "skip the append when the visit's line exists" keeps a stale line

- Case: crash after the append, the tuple still names the visit, the model dispatches more work, then advances.
- Consequence: the kept line has the old counts, hashes and `closed_at`.
- Needs: always append, and the reader takes the last line per visit key (my R5). The duplicate count C7 feared is removed by the same key.

## N7 · P8.2: two "beside" pairs depend on each other

- L7 beside L5: P5.1 puts the epoch compare in "every tuple write". L5 replaces six writers with one (merged fact line 5). L7 must come after L5, or it edits writers L5 deletes.
- L4 beside L2: P2.4 defines a dispatch as "one admission binding". L4 must come after L2, or the record on old code counts from the records L8 deletes.

## N8 · P4.2: the host floor is dropped with nothing in its place

- Fact: `onFailure` needs 2.1.295 (hooks page, "Block the action when a hook fails"). With `block` set, a timeout is a failure and blocks, so P4.2's timeout wording holds. Hook input and environment carry no host version, which is why today's check scans the transcript.
- Consequence: on an older host a kept hook that cannot start fails open, and P7.1 removes the only check that would say so.
- Probe: the same page names a settings key `requiredMinimumVersion` ("To enforce a minimum version"). I did not read its page. If it refuses older hosts, one settings line replaces my K13a host-version refusal.

## Smaller, same leaf as the item

- P1.5 `revision:` scope: three texts teach it and go with it: `handoff-schema.md` ("Revision-Scoped Handoffs"), `kit/delta-handoff-checklist.md`, `templates/state-template.md`.
- P7.1 effort refusal: its codes need a class in `scoreboard/class-table.ts`, or the regrowth check (merged pitfall, my R3) fails a stop with no P-row, approval or order tag.

## Checked, no disagreement

P2.1, P2.3 to P2.5, P3, P4.3, P5, P6.2, P6.4, P7.2 to P7.4, P8.1. P7.1 drops my K3a, and C4's fact supports that. P7.2 drops my K4a, and C5's facts are right.
