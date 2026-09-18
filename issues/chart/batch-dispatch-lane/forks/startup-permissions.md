# Startup permissions

## Question
Q3 · Do the three batch worker skills stay directly invocable (declare Bash for their startup line), or become pooled-slot-only?

### Carries
- Lock: pooled rendering requires exactly one worker injection line (`inject-context.ts:217-225`), so the startup line cannot simply be deleted.
- Related: none.

## Findings
- (both) `write-batch`, `arch-template-build-batch`, `design-compose-batch` SKILL.md line 9 declare `[Read, Write]`; the startup line runs `bun … inject-context.ts` (write-batch:50, others:33). Parents that dispatch fine declare Bash.
- (B) `meta-batch-slot-1/SKILL.md:7` declares `[Read, Write, Bash]` and `make-batch-slots.sh:19` generates it so; pooled dispatch is unaffected. Seed 27 concerns direct invocation only.
- (B) `allowed-tools` preapproves the injected startup command; it is not a runtime sandbox. Source: Claude Code docs, skills, "permission checks on injected commands", read 2026-09-18 (better-than-training). Explicit deny rules still win.
- (B, rebuttal R2) A repo-wide test "every skill with an injection line declares Bash" tests the wrong invariant; verify the three direct entry points and the pooled entry on the real harness instead. Prefer a scoped grant if it covers both git and bun.
- (B, rebuttal R1) If direct invocation is retired, the injection marker must remain for pooled rendering and the design must say how direct dispatch is disabled.

## Taken
2026-09-18 operator: `3a`. Direct invocation stays: Bash added to the three worker declarations; direct and pooled startup verified on the real harness; no repo-wide startup-line shape test. Foreclosed: pooled-only.
