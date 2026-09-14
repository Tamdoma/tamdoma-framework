# Design: subroutine-finding-skill-name

## Binding decisions, verbatim

### Finding skill argument in checkSubroutineInputShape
Q1. Should the two `subroutine_input_shape` findings pass `skill.skill` to `makeFinding`, matching the other call sites, or should `makeFinding` accept a `Skill`?

Taken: pass `skill.skill` at both call sites. Reason: smallest change, consistent with the file. Foreclosed: widening `makeFinding` to accept a `Skill` object.

### Standing design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any leaf touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first leaf needing it. Non-browser flows use a real request or invocation. The blocking `checks` commands judge the exit code and the implementation report records the artifact path as evidence.
- Leaf work is agent-owned. A step physically requiring the operator is a human-only prerequisite completed before the leaf opens. Credential access alone never qualifies. An unforeseen physical blocker ends the attempt and informs the operator.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: no auth, secrets or user-visible flow is involved. The verification is the typecheck command and the unit test.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/scripts/scan-skill-shape.ts`, function `checkSubroutineInputShape` only: the two `makeFinding(skill, ...)` calls become `makeFinding(skill.skill, ...)`.
- `.claude/hooks/tests/scan-skill-shape.test.ts`: one added test case for the finding's `skill` field.

Interfaces: `makeFinding(skillName: string, root: string, kind: FindingKind, message: string, filePath: string, line: number | null): Finding` is unchanged.

Exclusions: no change to `makeFinding`, to the `Finding` type, to other scan rules, to package.json scripts or to akrogon checks config.

Dependencies: none.
