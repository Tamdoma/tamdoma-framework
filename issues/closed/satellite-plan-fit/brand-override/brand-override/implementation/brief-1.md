# Worker brief 1 — schema admits `business_name_override` (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/brand-override-u1` (detached HEAD at the leaf tip `96a29fa14`).

## 1. Goal

The satellite-network config schema admits an optional per-site `business_name_override` so an operator can fix a site's brand to match its domain. Plan decisions: D1, D4, D5.

## 2. Numbered acceptance criteria

1. A config whose site entry carries `business_name_override: 'Cottonwood Plumbing & Heating'` passes `assertValidSatelliteConfig` (criterion: valid override admitted).
2. The same site entry carrying `business_name_override: ''` fails with `HALT: SATELLITE_CONFIG_INVALID` whose message names `/sites/0/business_name_override` (not `/sites/0` with "additional properties").
3. The same entry carrying a non-string (`42`) fails the same way naming `/sites/0/business_name_override`.
4. No property is added to `$defs/site.required`; `working_title` is unchanged.

The planned test proving 1-3 already exists on this worktree at `.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` (the `assertValidSatelliteConfig accepts a site business_name_override…` test, currently red at `/sites/0: must NOT have additional properties`). You write and edit no test. If the test is wrong, return a mismatch.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `$defs.site` (around line 887-972). Copy the description/property style of `persona_angle` or `region`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`.

- In `$defs.site.properties`, add one property:

```json
"business_name_override": {
  "type": "string",
  "minLength": 1,
  "description": "<one line matching sibling descriptions: optional operator-supplied brand name forwarded verbatim to the persona generator>"
}
```

- Do NOT add it to `$defs.site.required`. Do NOT add a `pattern` — the persona generator enforces its display-name contract at draw time; only empty/non-string is a boundary guarantee (plan D1).
- Keep the file valid JSON (no trailing comma) and keep property ordering consistent with siblings — insert alphabetically/near `persona_angle`/`region` where sibling order suggests; JSON property order is otherwise cosmetic.

Paths owned: the schema file only. Shared test resource: none. Prerequisite units: none.

## 5. Do-not, reasons and exceptions

- Do not touch `working_title` or remove any property — the locked design keeps `working_title` required-and-unread; removing it is a different leaf.
- Do not add `pattern`, `format`, or a `site_id` remapping — the plan limits the boundary contract to string+minLength, and the existing error contract names sites by `/sites/<i>` index (D1, D5).
- Do not edit `satellite-ledger.ts`, the test file, or any other file — ownership is the schema file alone.
- Do not "fix" the test if it behaves unexpectedly — return a mismatch with evidence instead.

Restated: exclusions exist because scope is the schema admission only; the single exception is a revised brief from A authorizing a different shape.

## 6. Ordered steps

1. Read `$defs.site` in the schema file (criteria 1-4).
2. Add the property per section 4 (criteria 1-3).
3. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed once; node_modules is absent there).
4. Run the targeted test in section 7; expect it green. Any other red in that file is not yours — report it, do not repair.

Advisory size: 1 file, ~8 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, first)
- `bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` — must be fully green after your change.

No other test command is yours.

## 8. Done-when, evidence and report

All four acceptance criteria hold, the named test file is fully green, and your one change is committed on the detached HEAD with a conventional message (e.g. `feat(brand-override): admit site business_name_override`). Keep test output via `akrogon run-check --name 'u1 boundary test' -- bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` and cite the printed `check …: <exit> <path>` line in your report. Return the commit id.

Changed files and reasons: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — added optional `business_name_override` (`type: string`, `minLength: 1`, description matching siblings) to `$defs.site.properties`; no change to `required` or `working_title`.

Tests run: `bun install --frozen-lockfile --backend=copyfile` (619 packages). `akrogon run-check --name 'u1 boundary test' -- bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` → `check u1 boundary test: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-u1%20boundary%20test-1792273123874-2250100.log`; 13 pass, 0 fail, including `assertValidSatelliteConfig accepts a site business_name_override and rejects empty or non-string values naming the site`.

Known limitations: none known.

Unverified criteria: none.

Commit: `f1ecc30f269170df72164812b02062aa1e6c04d4` (`feat(brand-override): admit site business_name_override`, 1 file, +5).
