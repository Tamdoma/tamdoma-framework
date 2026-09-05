# Design: reference-index-rows

## Binding decisions, verbatim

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

consult-election: no

### Operator locks from this interview

- Repo: `framework`.
- Priority: `h`. The seed argued `low` on the grounds that the drift is documentation-only with no runtime effect. The operator overrode that to high at import.
- Ownership: `agent-owned`. No step physically requires the operator. The work is a markdown edit and a script run: no 2FA prompt, no dashboard action on an operator-held account, no real-payment approval.
- Verification method: run the drift audit against this issue's own worktree branch, `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows`, and require an empty `rows` array, plus a direct grep proving each of the three test paths has an index row. The seed's own reproduction command names `--worktree design-tokens-path`, whose branch is merged and prunable, so it no longer reproduces and must not be used as the acceptance check.
- Scope: exactly the five items the seed names, being the three new rows and the two Purpose rewrites. No sweep of `main` for other index drift, and no reporting of other drift found.
- Consult: skip. The scope is five markdown edits that were already written, reviewed, and certified green once under certificate V-12, so there is no design choice left for two independent positions to disagree about. The implementer plans directly from this creation-locked design.

## Leaf architecture

### Grounding verified at creation

Verified in the `framework` checkout at `~/Work/infra/akrogon-repos/framework`, revision `587b98de`:

- All three test files exist at `.claude/hooks/tests/` and `grep -c` returns `0` matches for each of their basenames in `.claude/docs/reference-index.md`.
- `.claude/docs/reference-index.md:91` carries the `verify-satellite-tokens.mjs` row, whose Purpose reads "Phase-scoped blocking verifier for the satellite token projection consumed by image bootstrap" and says nothing about path identity.
- `.claude/docs/reference-index.md:92` carries the `verification-gates.json` row, whose Purpose reads "Registers the `per-site-design-system` satellite token schema gate against the produced `tokens.yaml`" and names no canonical anchor.
- `verify-satellite-tokens.mjs` calls `assertSameFileIdentity(tokensPath, canonicalPath)` before `loadSatelliteTokens`, resolving both paths through `realpath` and throwing `HALT: SATELLITE_TOKEN_PATH_DIVERGENCE` on divergence. The identity check genuinely precedes schema validation.
- `verification-gates.json` passes `--canonical-path ${output_path}/05-design-system/tokens.yaml` alongside `--tokens-path ${deliverable_dir}/tokens.yaml`.

The line numbers `91` and `92` resolved at creation but are not the contract. The rows are identified by their path keys, which are stable if surrounding rows shift.

### Shape of the change

One file changes: `.claude/docs/reference-index.md`. The work is three row insertions plus two Purpose-cell rewrites. It is a single chunk. No ordering constraint and no series barrier exists, because nothing precedes or follows it.

New rows follow the four-column shape of the `.claude/hooks/tests/test-blueprint-checkpoint-cadence.ts` precedent at `reference-index.md:637`: a backticked repo-relative path, a Purpose sentence, and a semicolon-separated list of backticked related paths. Each new row is inserted among its siblings by the file's existing ordering rather than appended at the end.

The two Purpose rewrites replace the stale sentences in place. Each states the behaviour the code now has, so the identity-check row says the canonical-path identity check runs before schema validation, and the gate row names the `${output_path}/05-design-system/tokens.yaml` canonical anchor. Neither rewrite adds a dated note or leaves the superseded sentence standing beside its replacement.

### Exclusions

The verifier, the gate config, and the three test files are read-only here. Their behaviour is already correct and already merged; only the index describing them is wrong. No path outside `.claude/docs/reference-index.md` is written.

Other index drift on `main` is out of scope. The rebuild that dropped this repair may have dropped others, but finding out is an open-ended audit of unknown size, and this item is a bounded re-application of certified work. Anything else noticed is left for separate intake.

The standing lines on auth, backend mutations, secrets, and end-to-end browser verification do not bind concretely here: this item touches no auth path, no backend mutation, no secret, and no user-visible flow. The negative and edge-case testing line is satisfied by the drift audit itself, which fails on both a missing row and a spurious one.

### Rollout and risk

No runtime effect and no rollback concern. Nothing shipped reads the reference index at runtime, so a wrong row is a documentation defect rather than a behaviour change. No flag, no staged rollout, no migration.

The one real risk is a merge conflict on `reference-index.md`, which is a shared row-structured registry that concurrent items also edit. The standing merge-conflict rule already covers it: union by row key, never overwrite the whole file, and `git merge -X theirs` stays banned. Keeping row insertions minimal and positioned by path key keeps that union cheap.
