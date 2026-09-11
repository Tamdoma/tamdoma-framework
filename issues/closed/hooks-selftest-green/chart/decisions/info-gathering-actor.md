# Is info-gathering in local-business-website a system phase or a user phase?

## Question
Commit 485c6835e (2026-09-08) changed `.claude/workspaces/website/blueprints/local-business-website.md` phase `info-gathering` from `actor: user` to `actor: system` with no recorded reason. Four test cases (test-phase-actor.ts lines 217 and 303, test-user-phase-gate.ts two cases) still assert `user` against the real blueprint. Which side is the truth?

### Carries
- No locks. LESSONS.md is empty.
- Related: decisions/batch-writer-dispatch-contract.md (same commit), issues/chart/hooks-selftest-green/INTAKE.md source user-phase-agent-transcription.md.

## Findings
- (both) `actor: user` arms two gates: `user-phase-write` blocks writes under `/.spec/shared/business/` (validate-orchestrator-work.ts:151) and `user-phase-gate` blocks Agent/Skill spawns (rules/user-phase-gate.ts:43).
- (both) user-phase-agent-transcription.md reports the write block stalled a live project when the operator asked the orchestrator to transcribe supplied notes. Probable motive for the flip.
- (B) Sibling blueprints national-brand-website and ecommerce-website leave the field undeclared, which infers `user`; advertising-landing-page declares `user`. local-business-website is the lone outlier.
- (B) Deleting the explicit line infers `user`, so deletion equals revert.
- (A) The synthetic fixture inside test-phase-actor.ts already carries an `actor: user` info-gathering phase, so the user-actor code path stays covered even if the real-blueprint assertions change to `system`.
- (B, rebuttal R1) The transcription report also carries Bash-classifier and browser-policy complaints that are unrelated to the actor.

## Resolution
Operator 2026-09-12, verbatim: "1b - the user has to do it. It's sometimes the system".
Answer: restore `actor: user` on info-gathering in local-business-website.md. Reason: the phase is user-owned; the system only sometimes acts in it, which is delegation, not ownership. The four test assertions stay as written.
Foreclosed: ratifying `system` and moving tests (Q1-A). Not settled here: the delegation mechanism for the "sometimes the system" case, tracked in Not Yet Specified and by the transcription report in this chart's intake.
