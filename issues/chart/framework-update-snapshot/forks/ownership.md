# Ownership

## Question
Q2 Which files does the release ship, and therefore which paths does the updater own?

## Findings
(A, verified 2026-09-21) In All American Carpet Cleaning, CLAUDE.md, README.md and learnings/ equal the release apart from CRLF. Root package.json and bun.lock changed only from the upstream side. No consumer-tracked file under `.claude`, `integrations`, `shared`, `docs` is absent from the release. The clinique .mcp.json is an old framework blob. akrogon.yaml (`issues_repo: Tamdoma/tamdoma-framework`) is what /seed-issue reads to route consumer reports to the framework. `.github/release-branch.yml` in a consumer publishes a pointless consumer release branch, harmless. release-branch.yml:30-38 publishes main minus issues/. AACC CLAUDE.md and README.md are CRLF in index despite `* text=auto eol=lf`.

## Taken
Q2: "ship it, it's the only thing that makes /seed-issue send to the correct upstream" (2026-09-21). Release stays main minus issues/. akrogon.yaml, CLAUDE.md, README.md, learnings/, .github/ ship. muse-audit.md is deleted from the framework ("that was temporary"). Owned set = every top-level path in the release tree. Consumer-owned = spec tree, issues/, workspace folders, `.env*`, `.claude/settings.local.json`, anything untracked or ignored. Foreclosed: producer strip list beyond issues/, per-file ownership table, JSON merging of root files. Carry: one-time LF normalization of framework files at the producer.

## Findings, final check (2026-09-21)
(B, accepted by A) Selecting only the incoming release's top-level paths cannot delete a retired top-level file such as muse-audit.md. Carried to round 2.
(B) schema-producer-gate.ts:12-18 imports from schema-version-check.ts and package.json:58,77 run it, so that module stays for the producer and only leaves the updater's graph.

## Taken, round 2 (2026-09-21)
R2 Q2: "2a". Replacement and removal use the union of the installed release's and the incoming release's top-level paths, both from `git ls-tree` on known SHAs; a path present before and absent now is removed. First adoption without a marker removes nothing retired. Foreclosed: a producer-maintained retired-paths list.

## Leaf review merge (2026-09-21)
B's P1–P5, U6–U8 accepted: the LF work becomes an evidenced check with renormalization only where CRLF is found (the live index has none); the architecture document rule moves to snapshot-updater because `test/root-artifacts.fixtures.ts:540` asserts it; `.env.example` ships; the marker is excluded by pathspec; the incoming tree is refused if it carries a spec tree or `issues` at top level.
