# Design: astro-assembly-and-seo

## Binding decisions, verbatim

### mech
Operator 2026-09-12: "6a". M1 A69 framing props from a dataSource projection, no literal escape. M2 A82 template-family extraction is a deterministic script; agents only for CUSTOM pages. M3 A59 sanctioned phase skip is a handoff-level `skipped_phases` record, no new workflow state. M4 A57/A87/A78 pending-log is one hook change: kill clears, in-flight forks exempt, a partial Read does not clear. M5 F40 JSON-LD, robots.txt and the 404 rule are declared outputs of page-assembly-finalize in phase YAML. M6 A94 `spa_mode` derived from astro.config inside analytics analyze-requirements; the operator input goes. Foreclosed: the alternates listed per item in the intake.

### group
Operator 2026-09-12: "7a". Six issues by file family, leaves parallel inside each, hook leaves blocked-by the hook-test-consolidation leaf owning their tests. Foreclosed: one big leaf per skill.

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
Owned: dev-assemble-batch join logic, component-build and component-coverage subroutines, LBW phase YAML for assembly and deployment, kit BaseLayout, analytics apply-config and analyze-requirements, deploy emit-deploy-config. Exclusions: prep and extraction (sibling leaf).
