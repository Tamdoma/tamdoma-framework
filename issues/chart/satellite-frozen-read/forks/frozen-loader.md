# Frozen loader

## Question
Do frozen 0.3.0 networks get a version-keyed read-only loader for status and shutdown, a config upgrade, or a documented unsupported state?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)
- runbook.md:91 freezes 0.3.0 networks to the shutdown lane

## Findings
- Keep freeze, add read-only loader; schema rule becomes "a bump ships a migration or a frozen-read path" (A,B,C systems-merged L3)
- Autopilot map and rebuttal 2026-10-18 at a050863d7: [forks-merged](../slots/forks-merged.md), [forks-map-A](../slots/forks-map-A.md), [forks-map-B](../slots/forks-map-B.md), [rebuttal B](../slots/forks-rebuttal-B.md). A 0.5.0 config fails today's schema on two errors only, the version const and `link_payload_config`, and status preflight halts with STATUS unchanged (B P1). Status reads six fields (`gather-network-state.ts:152-158`) (A,B). Teardown commits before the prose-only refresh step (`teardown-core.ts:762,878,898`) (A,B). Status ignores `tear_down_state` (B F6). B probed the six-field `$ref` read schema: the `3a60ccc27^` example and the current example pass, twelve removal and null cases fail (B R1).

## Taken
2026-10-18, A's pick in autopilot (not an operator answer).

Status's existing config check (`cast-satellite-status-report/scripts/preflight.ts:20`) validates only what status reads: the containing objects and the six fields, each leaf constraint referenced by `$ref` from the writer schema, other config properties outside the check. The writer schema and `readSatelliteConfig` are unchanged, and no config is rewritten. Status shows teardown state truthfully. The decommission wrappers' refresh runs status after the teardown result, reports a refresh failure as its own failure with the code, and never repeats teardown. A recorded frozen cohort from the old release's real writer joins the status suite, and the shutdown proof runs the real status refresh after stage 1, stage 2 and abort. (A,B)

Reason: the wrong target was "matches today's writer schema". A reader that checks what it reads cannot break on unrelated schema bumps, with no second schema copy and no new loader. B withdrew its operator-comparison hold for this form (R1).

Rejected: a version-keyed loader with historical schemas (a loader rollout needing the operator comparison), rewriting the config (frozen without migration, `remove-legacy-route/design.md:10`), ledger-only status, an unsupported state.

No outside operation. Limits: `$ref` avoids copies but a later change to a consumed field's constraint can still break old configs, which the recorded cohort catches.

Amendment 2026-10-18, A's pick in autopilot after B's leaf review F1 ([leaf-final-B](../slots/leaf-final-B.md)): no recorded frozen network exists in this repository or on this machine. The status suite gets a labelled synthetic frozen case. The recorded old-writer cohort becomes deferred acceptance outside the leaf: real frozen inputs with provenance, the actual status invocation and input paths, complete site cards with no fallback, and unchanged config bytes. #194 stays open until that evidence is recorded. Local synthetic success does not satisfy cross-chart rule R3. Status reads the same site artifacts and deploy receipt that teardown updates, resolving a frozen ledger's recorded artifact path where needed, with current networks unchanged.
