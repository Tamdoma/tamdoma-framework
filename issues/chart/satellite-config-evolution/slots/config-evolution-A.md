# Config evolution: blind notes A

2026-10-19, framework c71f316ec. Written from A's own inspection; B's file was read only after this view was formed (A had inspected the schema history, the drip engine history and the planner, mapper and audit consumers first).

## Q1
Pick: schema accepts the four retired drip keys as deprecated optional properties (ba0d5b76c pattern); exactly one ban source, inline `banned_outbound_domains` or legacy `banned_outbound_domains_path`, enforced by a `oneOf` at the schema. One resolver returns the ban list: inline array, or the legacy file's `domains`. The legacy path is resolved against the repo root (`detectRepoRoot`), not the process cwd: every recorded value is repo-relative (`.spec/workspaces/...`, example at dda95eaaa~1 line 75), and the old engine's `resolveFromCwd` (`run-drip-cadence.ts:322` at d0e4ab171~1) only worked because cadence ran from the root. The config object is never rewritten, so the hash and identity binding hold. Cost: one legacy file read kept forever for 0.6.0 configs.
Rejected: missing inline = [] (drops policy, violates drip-inputs Taken 3); rewrite migration (lock 4a, breaks binding); change the hash to exclude `drip_cadence` (removes the class for cadence edits but re-hashes every live network at once).
Evidence: better-than-training, d0e4ab171 diff (2026-10-18): before it the engine read the path file and required it non-empty; after it the engine asserted the inline array while the schema (until dda95eaaa) still forbade it. dda95eaaa schema diff: four keys dropped, `additionalProperties: false` kept.
Pitfalls: cadence still refusing after schema repair (one resolver used by both `proposal-context.ts` and `run-drip-cadence.ts`); cwd-dependent resolution (repo-root resolution).

## Q2
Pick: frozen historical configs (pre-dda95eaaa and current inline) kept unchanged in the blocking suite, run through `readSatelliteConfig`, the canonical hash and the cadence resolver. Guards the property, not a version number. No schema-diff linter.
Rejected: docs only (the rule already existed); a version-bump check (0.6.0 is ambiguous: both shapes exist under it, so a stamp proves nothing).

## Q3
Pick: optional `sites[].client_target_url`, effective target `site.client_target_url ?? client.primary_site`, resolved once in `planSites` and passed to `allocateSiteLinks`. Not in overrides.
Rejected: both surfaces (two authorities); a network-level location table (extra join).

## Q4
Pick: routing only. The target drives link-plan `client_url` and client links; JSON-LD client identity, provider dossier and author origin stay on `primary_site`. Same origin as `primary_site` required. Audit `checkLinkPayload` (`audit-core.ts:1050`) filters by host only, so a wrong location on the right host passes: add a full-href compare against the plan.
Rejected: cross-origin (not asked; every origin check would need a new rule).

## Q5
Pick: one issue, two parallel leaves, no `blocked-by`: legacy-config-compat (Q1, Q2) and site-client-target (Q3, Q4). Proof by existing suites and deterministic stage fixtures; no outside calls. Adopting the held CVVA network is consumer work, off route.
