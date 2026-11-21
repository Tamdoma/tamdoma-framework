# charting-proofs

## Question

Which existing surfaces do the handed contracts rest on, and what was observed before handoff?

## Findings

- Render of a synthetic write-content apply-change handoff through `bun .claude/skills/_shared/scripts/inject-context.ts write-content <handoff> --page 1..10`, local repo, no credential, framework main at 7556d9d9b, 2026-11-19 (A; B and C rendered the same on main): 858-line render; the route section is the wrapper only; no "Write the Standard Log"; log-facts contract section present. Cleanup: scratchpad files only. Limits: observes the current render, not model behavior on a changed render.
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, local, framework main at 7556d9d9b, 2026-11-19: `PASS halt-code-inventory`, exit 0. Cleanup: the script removes its temp dirs. Limits: checks list to table only; acceptance of new codes stays the leaf's criterion.
- Hook order (skill-completion.ts:321-337, 415-429), validate-phase-sequence.ts:303-358, validate-log-route.ts:98-105, context-build.ts:322-343, context-delivery.ts:143-217, posttool-taskstop-skill.ts:160-180 read on main 2026-11-19 (A, B, C).
- No handed brief names an external operation. The paid re-record (apply-change-rerecord) waits on needs row N1 and runs no charting probe.
- 2026-11-20 (A, after N1 approval), framework main at b68bc3273, bun 1.4.4, Claude Code 2.1.329, door seat A, no credential: `bun .claude/workflow/scripts/run-apply-change-proof.ts --help` exit 0, usage lists `--case compositions|write-content|all`, one real skill session per case. `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts` 30 pass, 0 fail. Cleanup: none, read-only. Limits: no `claude -p` launched; the host's permission classifier on a paid launch and model behavior on the new context are unobserved, both the leaf's own proofs under its grant.
- 2026-11-20: apply-change-skeleton-in-context merged (de201daef); the test's recording case lists moved from :274 to :322 and :337, corrected in the apply-change-rerecord design.

## Taken

A's record under full autopilot, 2026-11-19: observations only, no pick.
