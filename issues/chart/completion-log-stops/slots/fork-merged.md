# Merged notes: completion-log-stops forks

Sources: map-A.md, map-B.md, map-C.md (written blind, 2026-11-19). Tags name the slots that hold a line.

## Shared facts (A,B,C)

- skill-completion.ts:783-786 finds a log only from a `Log: .spec/...md` reply line or `handoff.outputs.log_path`; :423 ends NO_LOG when neither exists; :286-305 ends NO_LOG "killed run" when a declared log is missing.
- Failure order: log FAILED, then residue (LOG_RESIDUE), then HALT line (skill-completion.ts:321-326, 415-420). A residue log is filed as triage problems (:328).
- validate-phase-sequence.ts:345-351 admits the next phase on any current-phase log that is not FAILED and not residue (C; A confirmed).

## Fork 1 · apply-change-context (#731)

Evidence: the rendered apply-change context holds only the wrapper line, never the shared skeleton's Steps 1-6 (A, B, C each rendered on main). context-build.ts:322-334 reads only the skill's own subroutines; :337-343 already injects one shared file (forms/formspark) the same way (B, C). Consumer transcripts: all 8 apply-change forks made zero Read calls; the 3 skips match the seed (B F3). Committed recordings passed only because the worker chose to Read the shared file (A, B, C), and their logs predate the facts frontmatter (C P8). 11 wrappers share the gap; arch-research-keywords' apply-change file is not a wrapper (C P7, A confirmed).

- 1a (A,B,C) context-build injects `_shared/subroutines/targeted/apply-change.md` when the selected local subroutine names that path. Cost: ~60 lines more context per apply-change run; model-facing input changes for 11 skills, so both recordings go stale.
- 1b copy Step 6 into the write-content wrapper. Rejected (A,B,C): fixes 1 of 11, duplicates text.
- 1c wrapper says "Read X first". Rejected (A,B,C): keeps the hop that failed.
- 1d objective reminder or hook retry. Rejected (B,C): wrong layer, a new gate.
- Sub-point S1: also edit the skeleton to name the no-change run and the `DONE`/`Log:` reply (A,C). B: inject only.
- Sub-point S2: reword write-content "skip unrelated post-dispatch sequencing" (C) vs leave common-boilerplate and SKILL.md alone (B). A: leave alone; once injected, the log step is inside the route.
- Sub-point S3 re-record: write-content plus one no-change case (B) vs both recordings plus a no-change case (C). A: both, since compositions' context changes too.

Pitfalls: inject key must skip non-wrappers (C P7, test asserts arch-research-keywords gets nothing); one passing re-record does not prove a 3-in-6 skip rate is gone (B P1, stated as a limit); context size stays within the page budget (B, C measured).

## Fork 2 · positional-completion (#738)

Evidence: 14 forked positional skills (10 `output-type: log`, 4 `artifact`) never name a log (A,B,C). No handoff, so :423 always blocks (A,B,C). validate-log-route.ts:98-105 refuses any log write that is not the declared output of a dispatched handoff, so a positional skill cannot write a log today (C, A confirmed). Inline positional skills skip completion (B F7, C).

- 2a (B,C) the :423 NO_LOG branch applies to handoff and unknown skills only; a positional skill with no log, no failure, no HALT, no failed status, no failed gate and verified effort passes. Cost: a killed positional fork with no failure signal passes (B, low confidence on whether killed forks always carry skillFailure).
- 2b (A at map) each positional skill writes a log and replies `Log:`. Rejected after C's evidence: needs validate-log-route relaxed and 14 skill edits (B,C).
- 2c pass when declared `produces` output exists. Rejected (B,C): read-only skills write nothing by design; a new gate with no one-right-answer source.
- 2d make admin-activate-partner inline. Rejected (C): fixes 1 of 14.
- Sub-point: change admin-activate-partner `output-type: log` to `artifact` (C F4a) vs leave frontmatter alone (A,B).

Pitfalls: completion===null at :424 doubles as the EFFORT_UNVERIFIED check, and the passed result carries `log` (B P3, C P4); the SubagentStop path passes output as terminalEvidence (C P4); empty `$ARGUMENTS` window keys (C P5, low priority); the existing positional fixture passes only because it returns a `Log:` line (B P4).

## Fork 3 · planned-pause (#739)

Evidence: provision.md Steps 2, 4 and 5 are planned waits with no halt code (B, C; A saw 2 and 4). Doctor's wait is already a typed HALT `MOCKUP_HOST_UNREACHABLE` (A,B,C). halt.md routes a HALT to input gathering and re-dispatch; a later same-skill dispatch supersedes the failed record (A,B). Residue acceptance is "good enough", wrong for a wait (B F10, C).

- 3a (A) typed halt codes for the pauses; the log stays honest (`PARTIAL`, residue naming the unrun steps); the hook reports HALT ahead of residue when the reply carries a `HALT:` line and does not file that run's residue as triage problems. Cost: hook order change for every halting skill.
- 3b (B) typed halt codes; the pause log is `DONE`/`complete` with the wait in the body; no hook change. Trap (C, A confirmed): validate-phase-sequence.ts:345-351 admits the next phase on that DONE log.
- 3c (C) a new WAITING result and `coverage: { waiting: [...] }` plus a third completion outcome. Cost: log-facts, contract text injected into every forked skill (context-build.ts:407), skill-completion, phase-sequence, residue-triage, recheck, notices; a model-facing change for every forked skill.
- 3d split the route at each pause. Rejected (A,B,C): a DONE first part can arm the lens-client-review checkpoint (C).

Pitfalls: a stray HALT line hiding real residue (A; still blocks, so nothing advances); new codes must match the SKILL.md table, no parity test exists (B P5, A checked); provision Step 5 must not reuse MOCKUP_HOST_UNREACHABLE (B P6); no live Lens run is allowed, so model adherence stays unproven (B, C).

## Fork 4 · split

- One leaf per outcome, re-record split from the context leaf so a refused paid launch parks only the re-record (A,B,C).
- #739 as one or two leaves: depends on fork 3 (3a gives a hook leaf plus a provision leaf blocked-by it; 3c gives two leaves per C).
- Shared file skill-completion.ts across #738 and #739 leaves is overlap, not a dependency (C P10).
