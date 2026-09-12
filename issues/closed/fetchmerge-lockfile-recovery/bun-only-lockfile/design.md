# Design: bun-only-lockfile

## Binding decisions, verbatim

### Does the npm lockfile leave the protected set, and how is a halted regeneration recovered?
Operator 2026-09-12: "1a | 2a".
- Q1: remove `package-lock.json` from `PROTECTED_ROOT_ARTIFACTS` and `LOCKFILE_COMMANDS`, delete it from the repo; `bun.lock` is the only regenerated lockfile. Reason: bun-only framework, no consumer surface reads the npm lockfile, the failure class disappears. Foreclosed: preserve-and-warn; usage-gated regeneration.
- Q2: doc fix. `admin-fetchmerge/SKILL.md` step 8 names `git reset --hard <pre_merge_sha>` as the recovery after a connector halt that wrote manifests; the connector does not restore the tree. Reason: smaller, the halted tree stays inspectable. Foreclosed: connector rollback.

### Two standalone issues or one epic?
Operator 2026-09-12: "5a". Two standalone issues side by side, no epic: `fetchmerge-lockfile-recovery` (one leaf) and `reconcile-recovery-contract` (two leaves, log guard blocked by liveness). Reason: different skills, no shared file. Foreclosed: epic.

Excluded: the liveness and log-guard decisions belong to `reconcile-recovery-contract` and are not touched here.

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Owned surfaces:
- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`: `PROTECTED_ROOT_ARTIFACTS` (:12-13), `LOCKFILE_COMMANDS` (:663-680), any `package-lock.json` branch in the per-file classification. `runWithRetry` (:735-760) and `applyResolutionPlan` (:783-792) keep their current contract: manifests are written first, the lockfile command retries once, the second failure throws `LockfileCommandError` with the typed per-file result already emitted. No rollback is added to the connector.
- `.claude/skills/admin-fetchmerge/test/run-fixtures.ts`: remove the npm regeneration paths (:440, :593, :709 and the `package-lock.json` halted assertion :493). Add the failing-bun fixture and the clean-commit fixture named in the brief.
- `.claude/skills/admin-fetchmerge/SKILL.md`: protected list (:54) to five artifacts, step 7 (:62) count, step 8 (:63) recovery text.
- Repository root `package-lock.json`: deleted.

Verification command: `bun run test:fetchmerge-root-artifacts`. The fixture runner is the end-to-end invocation and its output is the artifact.

Exclusions: no change to `admin-apply-framework-update`, to `bun.lock` regeneration behavior, or to git remote handling. Do not add a preserve-and-warn path or a usage check for npm consumers.

Dependencies: none.
