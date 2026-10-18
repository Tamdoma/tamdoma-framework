# Design: frozen-status-read

## Binding decisions, verbatim

### Frozen loader
Verbatim from [frozen-loader](../../../../chart/satellite-frozen-read/forks/frozen-loader.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer).

Status's existing config check (`cast-satellite-status-report/scripts/preflight.ts:20`) validates only what status reads: the containing objects and the six fields, each leaf constraint referenced by `$ref` from the writer schema, other config properties outside the check. The writer schema and `readSatelliteConfig` are unchanged, and no config is rewritten. Status shows teardown state truthfully. The decommission wrappers' refresh runs status after the teardown result, reports a refresh failure as its own failure with the code, and never repeats teardown. A recorded frozen cohort from the old release's real writer joins the status suite, and the shutdown proof runs the real status refresh after stage 1, stage 2 and abort. (A,B)

Reason: the wrong target was "matches today's writer schema". A reader that checks what it reads cannot break on unrelated schema bumps, with no second schema copy and no new loader. B withdrew its operator-comparison hold for this form (R1).

Rejected: a version-keyed loader with historical schemas (a loader rollout needing the operator comparison), rewriting the config (frozen without migration, `remove-legacy-route/design.md:10`), ledger-only status, an unsupported state.

No outside operation. Limits: `$ref` avoids copies but a later change to a consumed field's constraint can still break old configs, which the recorded cohort catches.

Amendment 2026-10-18, A's pick in autopilot after B's leaf review F1 ([leaf-final-B](../../../../chart/satellite-frozen-read/slots/leaf-final-B.md)): no recorded frozen network exists in this repository or on this machine. The status suite gets a labelled synthetic frozen case. The recorded old-writer cohort becomes deferred acceptance outside the leaf: real frozen inputs with provenance, the actual status invocation and input paths, complete site cards with no fallback, and unchanged config bytes. #194 stays open until that evidence is recorded. Local synthetic success does not satisfy cross-chart rule R3. Status reads the same site artifacts and deploy receipt that teardown updates, resolving a frozen ledger's recorded artifact path where needed, with current networks unchanged.

### Blueprint alias
Verbatim from [blueprint-alias](../../../../chart/satellite-frozen-read/forks/blueprint-alias.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer).

No alias, no state migration, no hook change. The four frozen-lane wrappers (`admin-satellite-status`, `admin-satellite-decommission`, `-stage2`, `-abort`) draft their handoffs with `--mode direct`, and the runbook's frozen-network line says status and shutdown run in direct mode. (A,B)

Reason: the retired name keeps failing as the retirement decided, and the supported commands no longer depend on the saved blueprint name.

Rejected: alias to v2 (wrong route, contradicts retirement), migrating saved execution state (no demonstrated need, B R2), a retired-name hook branch (amends retirement).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- The frozen case is labelled synthetic: the shipped 0.5.0 example plus a matching 0.3.0 ledger and site artifacts built for the test. No recorded frozen network exists in this repository or on this machine, and no script wrote this config at that revision. Missing and null fields are hand-written negatives. (A,B F1)
- Acceptance on a real frozen network (cross-chart rule R3) is unfinished work outside this leaf: after merge, the operator runs `/satellite-status` on a frozen network in its consumer. The chart records it, and #194 closes after it.
- Real boundary: status's own entry point (`.claude/skills/cast-satellite-status-report/scripts/run-per-network.ts`) and the existing shutdown proof (`.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts`). No outside call. Live shutdown also needs account-access (satellite-deploy-truth), outside this leaf.
- The wrapper lines are prose read by the agent and are reviewed for meaning. Criterion 5 runs the completed handoff through the existing Skill admission harness (`.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts:27-31,46-60`), not only the resolver.

## Leaf architecture
Owned surfaces: `.claude/skills/cast-satellite-status-report/scripts/preflight.ts` (status read schema, `$ref` into the writer schema), `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (teardown progress, recommendations, `nextAction` at `:304-312`), `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts`, `.claude/skills/cast-satellite-status-report/data/network-state.schema.json`, the affected status renderers, status site path resolution for frozen ledgers, `.claude/skills/cast-satellite-status-report/test/` (frozen case, criteria 1-2), `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts` and its fixture (criteria 3-4), the existing Skill admission test for criterion 5 (test only, production hooks unchanged), the four wrapper `SKILL.md` files, `.claude/workspaces/seo/satellite-network/runbook.md:91`.

Literal interfaces: the writer schema's property paths for the six fields, `tear_down_state` written at `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:762,878,898`, `network_config_path` and the default `<network_root>/network-config.json` (`.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:140`), teardown's fixed paths (`teardown-core.ts:423,520,571`), status's `siteArtifactRoot` (`gather-network-state.ts:130-142`).

States and their consumers: none new.

Exclusions: the writer schema, `readSatelliteConfig`, link-plan compatibility, renderer and audit, config migration, hook resolution, a version-keyed loader.

Dependencies: none.

Path contract (A,B F2): status reads its config through `network_config_path` (the teardown inventory at `<network_root>/network-config.json` lacks the six fields) and the ledger teardown updates. Status and teardown must read the same site artifacts and deploy receipts. Today they differ: status uses the canonical `<repo>/seo/satellite-network/<network_id>/<site_id>` (`.claude/workspaces/seo/satellite-network/lib/network-paths.ts:24-25`, `gather-network-state.ts:130`, ignoring the ledger's recorded artifact root), and teardown uses `<network_root>/sites/<id>` (`teardown-core.ts:571`). Status resolves a frozen ledger's recorded artifact path where needed, current networks unchanged, no frozen files moved. The proof shows both readers' resolved paths point at one shared source, with no test-only copy or alias. Status requires `01-persona/persona.json` before optional artifacts (`gather-network-state.ts:209-213`).

Open for the plan: whether the status read schema is a file beside preflight or built in code from the writer schema's `$id`.
