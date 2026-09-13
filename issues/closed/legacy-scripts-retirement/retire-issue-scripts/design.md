# Design: retire-issue-scripts

## Binding decisions, verbatim

### Settled in mapping, both slots agree (2026-09-13)
Delete `issues/.scripts`, `issues/config.legacy.yaml`, `pull-init-issues-payload.ts` with its root script and AREA.md line, `.gitattributes:2`, `classify-merge-for-docs-review.ts`, `check-merge-recipe-coverage.ts`, fixture dir `.claude/workflow/fixtures/tamdoma-merge-issue/`, the `docs:*`, `quality:*` and `issues:pull-init-payload` root scripts, the three legacy lines in `framework:verify:core`, and `merge-docs-scripts.test.ts`. Rewrite `docs/reference-index.md:12` and `.claude/docs/framework-overview.md:540` to name akrogon and `issues/config.yaml`. `framework:verify:core` is red today because `lifecycle.ts --self-test` exits 1, so acceptance runs after the strip. Out of scope: `issues/worktrees/state-authority`, `issues/continuity`, `issues/history`.

### Does the repo-wide quality maintainer gate get a new home, or go with the folder?
Operator 2026-09-13: "1a - but also add a linter, please. Simplest, least complicated solution. If we need a new decision, so be it". The old gate and its five tools go with the folder. A new root linter is added, chosen in the root-linter decision. Foreclosed: rebuilding the old gate, jscpd, knip, dependency-cruiser, complexity thresholds.

### Does the reference-index drift audit survive as an akrogon check, or get dropped?
Operator 2026-09-13: "2a - akrogon needs to build its own, though". The legacy audit is deleted. Accepted risk in this repo: the reference index is unguarded until akrogon ships its own drift check. That check is an akrogon-repo item, outside this chart and this repo. Foreclosed: re-homing the legacy script as an akrogon check.

### How is the work split?
Operator 2026-09-13: "3a". One issue. The strip is one leaf; the root linter is a second leaf in the same issue, blocked by the strip. Foreclosed: three-leaf split.

Excluded: the root-linter decision, owned by leaf `root-linter`.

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
Owned surfaces: `issues/.scripts/` (deleted), `issues/config.legacy.yaml` (deleted), the three workflow scripts and fixture dir named in the brief (deleted), `.claude/hooks/tests/merge-docs-scripts.test.ts` and its checksum entry (deleted), root `package.json` scripts block, `.gitattributes`, `docs/reference-index.md:12`, `.claude/docs/framework-overview.md:540`, `.claude/workflow/AREA.md`.

Deletion only; no code from the folder is moved anywhere. The drift audit and the merge docs classifier are dropped on purpose (drift-audit decision). `.claude/workflow/scripts/classify-merge-for-docs-review.ts` is deleted rather than given a local `DiffEntry`, because nothing calls it after the cutover.

Doc rewrites are one line each: the reference-index row points at the installed `akrogon` command and `issues/config.yaml`; the framework-overview rule keeps its meaning (verify scripts must not read live `issues/open/`) with `issues/config.yaml` as the only registered root artifact; AREA.md drops the payload-pull and classify-merge sentences.

Verification: `bun run framework:verify:core`, `bun run hooks:selftest`, the grep in the done-criteria.

Exclusions: no linter work; no change to `issues/config.yaml`; no pruning of `issues/worktrees/state-authority`; `issues/continuity` and `issues/history` untouched.

Dependencies: none.
