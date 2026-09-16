# Design: deploy-path-reproduction

## Binding decisions, verbatim

### Does the repo-path failure still exist at HEAD?
Operator 2026-09-15: "3a".
- Reproduce at HEAD first. If it does not reproduce, the leaf closes with the reproduction record. If it does, normalize repo-path fields once at the deploy boundary (`deploy-core.ts:123`) and keep the handoff contract. Reason: the reported surfaces have already changed at HEAD, so a fix without reproduction targets stale code. Foreclosed: changing the handoff contract to accept absolute local paths.

Excluded: readiness semantics (readiness-by-operation), registry authority (registry-allowlist).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: the reproduction is a real invocation of `deploy-core.ts` prep against a scratch clone, not a mock. No Cloudflare or GitHub credential is needed for the prep-path stage; if the script demands one before resolving paths, read it from the consumer `.env` by name and never print it. Non-browser flow, so the reproduction command plus the recorded resolved paths is the artifact.

## Leaf architecture
Owned surfaces: `dev-cf-workers-deploy/scripts/deploy-core.ts` handoff read (:123) and path derivation (:287-293), its test directory.

Interfaces: handoff fields unchanged. Normalization, if needed, is a single pure function applied once after the handoff parse and before any fs call.

Exclusions: no `SKILL.md` contract change; no setup-core edits.

Dependencies: none. Parallel with the other two leaves.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R7, R8), A merged.
