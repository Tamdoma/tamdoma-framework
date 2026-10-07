# operation-capability merged (Round 21)

HEAD 09f8b8047, 2026-10-06. Sources: slots/operation-capability-A.md, slots/operation-capability-B.md.

## Agreed facts (A,B)
- Guarded mode allows only READ_ONLY_COMMANDS and bun/node running a .claude/ script (classify-spec-bash-mutation.ts:63-65,903-915,963-969). blepsis output, `bun run integration lens upload`, sed and paste against deliverables all return spec-bash-write (B live classification, Bun 1.4.2). stage-publish-set.ts passes (A,B).
- The guard exists because of #31: sed -i, grouped cp and a relative heredoc wrote skill deliverables after Write was denied for lacking a declared-output window (issues/closed/output-path-guards/chart/INTAKE.md:51-77). That is authorship, a function, not command spelling (B).
- Existing function checks do not replace it: the mutation extractor covers redirects, tee, cp, mv only (:633-636), the Bash adapter has no output-window interface, and completion checks cannot prove undeclared files stayed untouched (docs/validation.md:73) (B).
- review-state.ts is a library: running it through bun passes the guard and does nothing (B).
- The block names pretool-bash-astro-init.ts for every classifier rejection (:160-165) (A,B).

## Q1 · How prescribed operations pass
- 1b (recommended, B; A moved from O3 on B's #31 and coverage evidence): keep the read-only lane and the .claude/ trusted-runner rule. Give the few prescribed writers real framework-owned entry points under .claude/ that know their destinations and check them: blepsis evidence capture into the declared evidence path, Lens upload/pull/resolve, and review-state session/round writes and the annotation copy. Reuse blepsis, integrations/_runner.ts and review-state.ts exports, no new engines. The Lens entry keeps integration-write-non-canonical.ts:111-116 handoff and owner checks and resolve's path bindings (:189-229) and the write acknowledgement (_runner.ts:51). Inspection uses the Read/Grep tools or the existing read-only lane. No new read-only commands, no growing list.
- 1a: narrow rules for each command and flag (blepsis output ops, bun run integration, sed without -i/w, sort without -o). Smallest diff, keeps a command grammar that breaks on each new flag or wrapper.
- 1c (A's first view): drop the command allow-list, keep only function checks. Removes friction, but sed -i and indirect writes become possible again, reversing the 2026-09-18 O2 choice and the intake's "arbitrary writes stay blocked".

## Q2 · Block message
- 2a (recommended, A,B): classifier failures name classify-spec-bash-mutation.ts as the decider, keep the adapter separately, keep the code, add the rejected segment or target and the supported route. No exact-message tests. No full command or inline bodies in diagnostics.
- 2b: only rename the script field. Users still cannot tell an unknown command from a forbidden target.

## Pitfalls (A,B)
- Each entry point is tested with valid declared destinations and negative sibling/outside-workspace ones. Redirection checks run on every segment before runner acceptance (:974), so `owned-script > deliverables/x` still blocks.
- lens-staging chooses where staging lives. This fork only supplies the entry points.
- Pending pre-handoff proof: one real blepsis evidence capture and one real Lens operation through the new entry points with the leaf's identity, plus the kept rejection cases.

## Rebuttal applied
- B1: 1a is a bounded read-only expression grammar for sed (rejects w, -i, e command and e flag, script files), not "sed without -i/w".
- B2: 1b adds owned readers only where Read/Grep and the read-only lane cannot produce a needed inspection result. Cost stated: plain sed/paste/inline Python against output trees stay blocked. The leaf shows each #147 inspection result through a supported route.
