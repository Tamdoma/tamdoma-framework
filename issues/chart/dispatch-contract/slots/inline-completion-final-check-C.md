# Final-shape check: inline-completion option f, slot C

Evidence detail: slots/work-C-inline-final-check.md. Practitioner tier, live code at HEAD, read 2026-11-12, unless named. Two claims spot-checked by C directly in skill-completion.ts and advance-phase.ts.

## Verdict

Accept f with corrections K1 to K5. The mechanism is sound: recheck already runs gates pre-lock for a resolved attempt, the completer resolves the log from the handoff with no tool output, and nothing sweeps an open record. The corrections are where the Taken text misdescribes existing code.

## Point 1, recheck feasibility

- K1 The inline kind cannot call completeDispatchResult as the Taken describes. With `recheck: true` and an unclaimed record it returns null at skill-completion.ts:201, and bindAndClaimDispatchAttempt needs a forked agent id and stop index. The inline kind must claimDispatch inside the lease lock first, then call the completer. Blocking as written, small as built.
- K2 A first inline recheck that finalizes blocked as a killed run can never be replayed: recheck selects kind killed, which routes to the fork replay and fails on missing worker evidence. Inline records must be carved out of the killed fork route onto the plain completer call.
- K3 Selector form is not a free plan choice. `--step` needs a phase or skill name; the handoff path in `$ARGUMENTS` is not a valid step. The two SKILL.md Return lines must derive a valid selector, or recheck gains a path form.
- None on gates, pins, log judgment, step-commit, checkpoint arming and notice printing. Gates run in recheck main before the lock and the completer only consumes them, an unpinned record passes effort as null, and run-verification-gates works on a live unclaimed record. Emdash's separate gate line becomes redundant before recheck and can go.

## Point 2, open record and window

- K4 Taken's "posttool runs no completion and prints nothing" must not be built as posttool does nothing. The stampDispatchForked(false) and captureSkillResponse bookkeeping in that path feeds later checks, including the manifest rule's never-forked case. Suppress completion and prints only.
- None on admission, reconcile, slots, leases and prompt hooks. No sweep completes or kills an open unclaimed record, and no slot or lease is held past admission. Two limits to name in the leaf, neither blocking: the 60-minute window TTL can prune the window mid-run (write authority is path-scoped to any nested agent until then), and direct-mode records expire where blueprint current-slot records are exempt.

## Point 3, advance-phase refusal

- K5 Pitfall remover (1) is wrong twice. A lone open record hits `completed.length === 0` at advance-phase.ts:864 and refuses with no recheck hint; recordReplayHint only attaches when a sibling record already completed. And the two real skills' phases advance from completion or an armed checkpoint gate, so advance-phase is not the catcher when a Return is forgotten. Add the hint to the zero-completed refusal, and the leaf's done-criterion must show the actual catcher per routing kind for emdash and redirects, not advance-phase alone.

## Point 4, anything else

- None on pitfalls (2) and (5): a second recheck refuses on the claim exactly as claimed, and the fixture-only pin test exists with forked pinned coverage surviving elsewhere in posttool-skill.test.ts. One gap worth one line in the leaf: nothing in contracts-verify requires an inline handoff skill's Return to carry the completion command, so a future inline handoff skill can silently never complete. A frontmatter-level check that the skill is inline handoff only if its Return names the command is the cheap lock.
