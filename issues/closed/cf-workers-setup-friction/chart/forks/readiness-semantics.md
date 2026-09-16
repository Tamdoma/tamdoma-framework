# What makes a readiness item required?

## Question
Q1: Setup treats every configured optional credential as a mandatory commitment (`setup-core.ts:139,:165`) even where deploy discovers it itself (`deploy-core.ts:530`) or the check is non-blocking (`setup-core.ts:179`). Judge necessity by the chosen operation and make the App probe informational (A), or keep configured-means-required and document the two extra env names (B)?

### Carries
- `build_token_uuid_env` and `github_token_env` are `optional?` in `setup-contracts.ts:40-41`.
- Report from consumer north-fork-radiance @ d500d823, unreproduced at HEAD.

## Findings
- (B) `:179` non-blocking vs `:165` operator_secret action disagree for the same env name. GitHub token: manual action at `:215` vs secret request at `:238`. App probe at `:352` propagates `user/installations` failure into readiness. `:255` blocks on unknown future mutation scope, so dropping two env names alone does not go green.
- (A) Known repo_id should discharge the manual GitHub action; that mapping is not in the source today.
- Disagreements: none.

## Taken
Operator 2026-09-15: "2a".
- Necessity follows the chosen operation. Optional contract fields never generate operator_secret actions. App installation probe reports but does not block. A known repo_id discharges the manual repo action. Reason: the contract already marks these optional and deploy self-discovers the build token, so requiring them is a setup-side inconsistency. Foreclosed: documenting the extra names as required.
