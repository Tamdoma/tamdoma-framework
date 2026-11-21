# Map A: completion-log-stops

Written blind before reading map-B.md and map-C.md. Tier: better-than-training (code on main, read 2026-11-19) unless marked.

## Live surface

- The completion hook resolves a log path only from the reply's `Log: .spec/...md` line or `handoff.outputs.log_path` (.claude/hooks/posttool/skill-completion.ts:783-786). No log path at all ends `NO_LOG` "skill output and handoff name no log path" (skill-completion.ts:423). A declared path with no file ends `NO_LOG` "killed run" (skill-completion.ts:286-305).
- Log facts allow only `coverage: complete` or `{ residue: [...] }` (.claude/hooks/infrastructure/log-facts.ts:68-69, 105-120). There is no wait or pause state anywhere in the hook or the contract (grep for WAIT/pause/awaiting in skill-completion.ts, log-facts.ts, residue-triage.ts, halt-signal.ts: none).
- Order of failure classes: log FAILED, then residue, then HALT signal (skill-completion.ts:321-326, 415-420). A halted run whose log honestly records residue is reported `LOG_RESIDUE`, not `HALT`, and its residue obligations are recorded as triage problems (skill-completion.ts:328, recordLeftoverProblems at :560). The only HALT test pairs the HALT line with a `DONE`/`complete` log (.claude/hooks/tests/completion-result-notice.test.ts:189-205).

## F1 · #731 apply-change context never carries the log step (confirmed, wider than reported)

- Free probe 2026-11-19: rendered write-content's context for a synthetic `route: apply-change` handoff with `inject-context.ts` pages 1-10 (scratchpad ac-render.md, 858 lines). The route section is the wrapper only: "This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`" then Domain Notes, Refine sync, EmDash branch. The shared Steps 1-6, including "Step 6: Write the Standard Log", are not in the rendered context. The worker must decide to Read the shared file itself.
- The two committed recordings (.claude/hooks/tests/fixtures/apply-change-routes/recordings/{compositions,write-content}/child-transcript.jsonl) both Read the shared file (3 and 4 matches) and both wrote a log. Consistent with the reporter's hypothesis; the consumer's six transcripts are being checked by an Explore pass.
- Class: 12 wrapper subroutines point at the shared skeleton (`grep -rho _shared/subroutines/targeted/apply-change.md .claude/skills/*/subroutines`), across arch-create-ia, arch-create-wireframe, arch-create-analytics-config, design-create-design-system, design-create-components, design-create-mockup, design-create-compositions, dev-build-astro, dev-build-emdash, write-content and more. 31 skill subroutine files reference some `_shared/subroutines/` file.
- Also missing from the shared skeleton: the no-change case (Step 4 assumes an edit) and the reply format; write-content SKILL.md §4 and Return Format do say `DONE` / `Log:` (write-content/SKILL.md:271-290), and SKILL.md §3 has no apply-change branch.

Outcome O1: every apply-change route's rendered context carries the shared skeleton's steps, log step included, and the skeleton covers the no-change run.

## F2 · #738 positional forked skills can never pass completion (confirmed, a class)

- 14 skills are `argument-kind: positional` + `context: fork`: admin-activate-partner, admin-activate-workspace and the admin-satellite-* family (approve, discard, help, mark-handoff, reject, republish, resume, status with `output-type: log`; decommission, decommission-stage2, decommission-abort, publish-cadence with `output-type: artifact`). None names a log path or a `Log:` reply (admin-activate-partner/SKILL.md:109-116 "Execution Log: Report: ..." with no path; admin-satellite-status/SKILL.md:34-39 "Return the STATUS.html path").
- A positional skill has no handoff (posttool-skill.ts:106), so unless the reply carries `Log: .spec/...md` the hook ends at skill-completion.ts:423 `NO_LOG`. `output-type` is parsed (skill-registry.ts:256) but no completion branch reads it.

Outcome O2: a successful positional forked run passes completion; a run that writes nothing still fails loud.

## F3 · #739 planned operator pause has no typed outcome (confirmed)

- provision.md Step 2 says "HALT in a wait state" and "The pause is a first-class contract step, not an error", but names no halt code; Step 4 (CNAME) is the same (dev-lens-connector/subroutines/connectors/provision.md Step 2, Step 4). The halt-code inventory (dev-lens-connector/SKILL.md "Halt Codes"; scripts/libraries/connector-halt-codes.ts) has no paste or CNAME code. The doctor's `MOCKUP_HOST_UNREACHABLE` is already a typed HALT labelled "Wait state", so the skill's own precedent is: a wait is a typed HALT.
- The orchestrator's HALT protocol (.claude/workflow/orchestrator/halt.md "Missing-Input HALT") already says: gather the inputs and re-dispatch; the failed record blocks phase close until a later same-skill dispatch supersedes it. That is the wanted behaviour for a paste wait; the observed run did exactly this and the rerun passed.
- What reads as "broken work": the residue was recorded (honestly) and LOG_RESIDUE outranks HALT, and the residue obligations go to triage problems.

Outcome O3: a planned provision pause ends with a typed halt naming the operator action; a real halt such as `REVIEW_EVIDENCE_MISSING` still blocks.

## Forks

### K1 · #738 where does a positional run's log come from?
- a (A's pick) Each positional forked skill writes a log to a fixed per-skill pattern and replies `Log: <path>`, which the hook already parses (skill-completion.ts:784). One shared rule text for positional skills, stated in each skill. Cost: model-facing change to 14 skills; a forgetful run still ends NO_LOG, which is correct.
- b Hook exemption: completion skips the log requirement for positional skills. Cost: a success-shaped pass with no evidence; a positional run that did nothing passes. Against 3a and "no success-shaped handling".
- c Drop `context: fork`/completion for positional admin commands (they run inline). Cost: changes how 14 skills execute; unknown consumers of their dispatch records (frozen-status-admission.test.ts:24 lists admin-satellite-status).
- Breaks later: (a) the `Log:` regex accepts any `.spec/...md` path, so a pattern under `.spec/` must be chosen; (b) invites every future skill to skip logs.

### K2 · #731 how does the shared skeleton reach the worker?
- a (A's pick) The renderer inlines the shared subroutine a wrapper names, once, under the route section. Deterministic, fixes all 12 wrappers at the point the context is built. Proof: render each apply-change route and assert the shared Step 6 heading is present, one deliberate break. Cost: renderer change; context grows by about 60 lines per apply-change run.
- b Each wrapper's first line says "Read X before Step 1". Cost: still one optional hop, the same failure.
- c Copy the steps into every wrapper. Cost: 12 copies drift.
- Also in scope: the skeleton names the no-change run (log with no affected files) and the reply lines.

### K3 · #739 how does a planned pause end?
- a (A's pick) Typed halt codes for the two provision pauses in connector-halt-codes.ts and the SKILL table, provision Steps 2/4 emit them; plus one hook/contract rule: when a run returns a HALT line, the result names HALT (the halt explains the unrun steps), and its unrun steps are not filed as triage problems. Cost: hook ordering change touches every halting skill; needs the supersede path checked.
- b New `wait` outcome in log facts and hook (non-failing, non-progressing). Cost: a new state across every skill's log contract and every consumer of log facts; invites skills to "wait" instead of halting.
- c Split provision into separate routes so each pause ends a complete route. Cost: a pause reported `DONE` could let the orchestrator advance a phase with no project key.

## Pitfalls

- P1 A fix that makes the hook accept missing logs hides real killed runs. Removed by: K1a/K3a keep every NO_LOG and every block; done-criteria keep the killed-run test green.
- P2 Inlining shared text changes model-facing input for 12 skills: the two apply-change recordings become stale under the recorded-output rule. Removed by: a separate re-record leaf blocked-by the renderer leaf, waiting on needs row N1 (signpost 4a), so the deterministic leaf hands off now.
- P3 HALT-over-residue ordering might let a run with real residue hide behind a stray `HALT:` line. Open for the plan: which residue a halt explains; a FAILED log still outranks.
- P4 Positional log path pattern colliding with workspace logs. Open: choose a `.spec/shared/...` path.

## Proofs

All deterministic: hook fixtures through `completeDispatch` (completion-result-notice.test.ts pattern), renderer runs through `inject-context.ts` (apply-change-routes.test.ts pattern). No external operation. Model stages: the apply-change re-record (N1, pending) only if K2 changes model-facing input; #738 and #739 skill-text changes have no recordings on main to re-record (to verify).

## Split

Three independent outcomes, three leaves, no blocked-by between them; plus one re-record leaf for #731 blocked-by the renderer leaf, waiting on N1. One issue or an epic of three issues is a fork for the split round (each seed is its own completion owner).
