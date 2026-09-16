# Design: readiness-by-operation

## Binding decisions, verbatim

### What makes a readiness item required?
Operator 2026-09-15: "2a".
- Necessity follows the chosen operation. Optional contract fields never generate operator_secret actions. App installation probe reports but does not block. A known repo_id discharges the manual repo action. Reason: the contract already marks these optional and deploy self-discovers the build token, so requiring them is a setup-side inconsistency. Foreclosed: documenting the extra names as required.

Excluded: deploy-path (owned by deploy-path-reproduction), registry authority (owned by registry-allowlist), all other charts.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: secrets are read from the consumer's gitignored `.env` by variable name only; this leaf never writes or prints a secret value. No user-visible flow. Tests use real function calls on the readiness builders with stubbed HTTP results for the GitHub probe; auth is not mocked, the probe result is. Negative tests are criteria 2 and 3.

## Leaf architecture
Owned surfaces: `dev-cf-workers-setup/scripts/setup-core.ts` (`accountEnvVars`, `envVisibilityItems`, `secretItem`, `githubTokenItem`, `future_mutating_token_scope`, App probe item), its test directory, one sentence in `kit/quickref.md`.

Interfaces: `ReadinessItemDraft.class` values are unchanged; only which class each item takes changes. `libraries/setup-contracts.ts` is unchanged.

Exclusions: no deploy-core edits; no registry edits; no new readiness classes.

Dependencies: none. Parallel with deploy-path-reproduction and registry-allowlist.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R5, R6), A merged.
