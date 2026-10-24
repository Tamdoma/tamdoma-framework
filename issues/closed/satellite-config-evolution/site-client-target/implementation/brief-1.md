# Sub-brief 1 — config boundary: sites[].client_target_url

## 1. Goal

Add optional `sites[].client_target_url` to the satellite network config schema and enforce its same-origin rule in the shared config readers (plan D1, D2). Effective target is `site.client_target_url ?? client.primary_site`; the field is never materialized into a site that omits it.

## 2. Numbered acceptance criteria

1. `satellite-network-config.schema.json` `$defs.site.properties` gains `client_target_url: {"type": "string", "format": "uri"}`. ajv `format: uri` accepts absolute URIs only; `''` and relative values fail schema validation.
2. `SatelliteNetworkConfig.sites[]` element type in `satellite-ledger.ts` gains `client_target_url?: string`.
3. One shared helper in `satellite-ledger.ts` (name it `assertClientTargetOrigins`, signature `(config: { client: { primary_site?: unknown }; sites?: unknown }, configPath: string): void`) runs after schema validation in BOTH `assertValidSatelliteConfig` and `readSatelliteConfig`. For every site with a string `client_target_url`, `normalizeOrigin(site.client_target_url)` must equal `normalizeOrigin(config.client.primary_site)`; on mismatch throw `Error('HALT: SATELLITE_CONFIG_INVALID: ' + configPath + ': site ' + site.site_id + ': client_target_url "' + value + '" shares no origin with client.primary_site "' + primary + '"')`. Use `normalizeOrigin` from `../lib/origin` (scheme + host + effective port via `URL.origin`). `primary_site` is required by the schema, so guard only `client_target_url`; treat a site entry with `typeof client_target_url !== 'string'` as absent.
4. Tests already committed at `.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts` turn green: ten-site config with five targets passes both readers; five refusal cases each identify the site; a no-field config validates with identical hash bytes and no materialized field.

## 3. Read-first

- `/home/ivan/.akrogon/worktrees/framework/site-client-target/.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — validator wiring at `satelliteConfigValidator`, `assertValidSatelliteConfig` (throws `HALT: SATELLITE_CONFIG_INVALID: <path>: <instancePath>: <message>`), `readSatelliteConfig` (throws `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH: <path>: _schema_version=<v>: first failing path <p>: <m>`).
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` — `normalizeOrigin`.
- `.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts` — the committed test this unit turns green.
- `.claude/skills/implement-issue/ponytail.md` — smallest-diff discipline.

## 4. Change list and needed interfaces

Owns:

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — add the property inside `$defs.site.properties` (alphabetical neighbor: after `business_name_override` is not required; place near `domain` or at a natural spot consistent with existing ordering).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — add `client_target_url?: string` to the `sites` element type; add the shared helper; call it from both readers after the `!validate(...)` block.

No other files. Workers 2 and 3 own disjoint paths; nothing must land first.

## 5. Do-not, reasons and exceptions

- Do NOT edit tests, fixtures, or any other file — a red or wrong planned test is a mismatch to return, not a fix.
- Do NOT add extra validation (pattern, enum, cross-field) — JSON Schema cannot express the same-origin relation; the helper is the only check.
- Do NOT write `client_target_url` back into `per_site_overrides` or resolve it in readers — resolution happens in `network-plan.ts` (worker 2). Criterion 5 requires field-free configs to keep identical bytes.
- Do NOT change existing error texts for schema failures — `satellite-ledger-core.test.ts` pins `readSatelliteConfig`'s `SATELLITE_CONFIG_SCHEMA_MISMATCH` prefix.
- Exceptions: none beyond a revised brief.

## 6. Ordered steps

1. Read the schema `$defs/site` block and add `client_target_url` (`{"type": "string", "format": "uri"}`).
2. Read `satellite-ledger.ts` readers; add the type field, the helper, and the two call sites.
3. Install deps if needed: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
4. Run the targeted tests (section 7) and iterate to green.
5. Commit only this unit's two files.

Advisory size: 2 files, under 15 turns.

## 7. Commands

- `bun test ./.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts` — must go fully green.
- `bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` — must stay green (no regression).

Keep output you cite via `akrogon run-check --name client-target-u1 -- <cmd>`.

## 8. Done-when, evidence and report

All seven test cases in `client-target-url.test.ts` pass and `satellite-ledger-core.test.ts` stays green; only the two owned files changed; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
