# Design: root-linter

## Binding decisions, verbatim

### Does the repo-wide quality maintainer gate get a new home, or go with the folder?
Operator 2026-09-13: "1a - but also add a linter, please. Simplest, least complicated solution. If we need a new decision, so be it". The old gate and its five tools go with the folder. A new root linter is added, chosen in the root-linter decision. Foreclosed: rebuilding the old gate, jscpd, knip, dependency-cruiser, complexity thresholds.

### Which linter replaces the dropped gate, and how does it start green?
Operator 2026-09-13: "4a". Biome, default recommended rules, TypeScript files only, accessibility rule group off. Errors fail the gate, warnings pass. One root dev dependency, one `biome.json`, one `lint` script added to `framework:verify:core`. The leaf fixes the existing code errors so the gate lands green. Foreclosed: eslint, changed-files-only gating, linting HTML and Astro templates.

### How is the work split?
Operator 2026-09-13: "3a". One issue. The strip is one leaf; the root linter is a second leaf in the same issue, blocked by the strip. Foreclosed: three-leaf split.

Excluded: the drift-audit decision and the settled deletion list, owned by leaf `retire-issue-scripts`.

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
Owned surfaces: root `package.json` (`devDependencies`, `lint` script, `framework:verify:core` tail), root `biome.json`, `bun.lock`, and the lint-error fix edits inside the seven covered scopes.

Fixes change behavior nowhere: each is the smallest edit that satisfies the rule (split an assignment out of a condition, turn a `forEach` returning a value into `for...of`, escape or replace a control character, wrap a `case` body in braces). No rule is disabled to make a file pass and no file is added to an ignore list to hide an error. If a rule fires on a fixture that is malformed on purpose, that fixture folder goes into `biome.json` `includes` negation with a one-line comment in the brief's implementation report naming it.

Warnings (non-null assertions, `any`, import type) are left as they are; they print and pass.

Verification: `bun run lint`, `bun run framework:verify:core`, the revert check in the done-criteria.

Exclusions: no formatter (`biome format` is not wired); no HTML, Astro, TSX or JS linting; no changed-files gate; no lint of `issues/`.

Dependencies: `retire-issue-scripts` (the old gate and its verify:core steps must be gone first so verify has one lint).
