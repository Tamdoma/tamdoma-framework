# Brief 5: emit-deploy-config copies the CSP header set to public/_headers

## 1. Goal

Criterion 5, deploy half. `dev-cf-workers-deploy/prep/emit-deploy-config` copies the header set decided in `analytics-config.yaml` (`security.headers`, produced by brief-4) into the project's `public/_headers` so Workers static assets serve the CSP. It copies; it never re-derives directives.

Depends on brief-4's `security.headers` shape: a map of header name → value under `security:` in `analytics-config.yaml`, at minimum `Content-Security-Policy`.

## 2. Acceptance criteria

1. `deploy-handoff.schema.json` prep branch and `dev-cf-workers-deploy/SKILL.md` prep `inputs.optional` gain `analytics_config_path` (string path to the workspace analytics-config.yaml).
2. `deploy-core.ts` `runPrep`: when `analytics_config_path` is supplied, read `security.headers` from that YAML and write/merge `<project_root>/<root_directory>/public/_headers` — create `public/` if needed; if `_headers` exists, replace matching header lines inside the `/*` block or append them; never duplicate a header name; leave unrelated rules untouched. When the input is absent, skip silently (no header file written).
3. Malformed `security.headers` (non-map, non-string values) halts `INVALID_CONFIG` naming the config path; a missing `security.headers` key skips with a log line, not a halt.
4. `emit-deploy-config.md` documents the copy step in the procedure.
5. New cases in `test/deploy-core.test.ts`: headers written from config, merge preserves existing rules and replaces a stale CSP line, absent input writes nothing, malformed headers halts.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runPrep` ~line 980, `projectConfigFromPrep` ~line 276, `configuredBuildRoot` ~line 316, `halt`/`DeployHalt`, `readYaml`, `writeYamlAtomic`)
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts` (entry point)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` (prep `then` branch, `unevaluatedProperties: false` — new key must be declared)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (`inputs.optional` ~line 110)
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (fixture patterns ~line 457, ~line 1576)
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` lines 107-115 (`_headers` format)
- `implement-issue/ponytail.md`

## 4. Change list

- `deploy-handoff.schema.json`: add `analytics_config_path: { "type": "string" }` to the prep `then` properties (not required).
- `SKILL.md`: add `analytics_config_path` to `inputs.optional` with description "Analytics config carrying `security.headers`; prep copies the header set into `public/_headers`."
- `deploy-core.ts`: in `runPrep`, after `assertArtifactAuthority`, when `handoff.inputs.analytics_config_path` is set: parse YAML, read `security.headers`; on missing key log and skip; on malformed shape halt `INVALID_CONFIG`; write/merge `public/_headers` under `configuredBuildRoot(project_root, root_directory)`. Merge rule: ensure a `/*` block exists; for each name→value, replace an existing `<name>:` line in that block or append the line; preserve other blocks and comments.
- `emit-deploy-config.md`: add the copy step to the numbered procedure.
- `deploy-core.test.ts`: add the four cases.

## 5. Do-not

- Do not render or alter CSP directives here — copy `security.headers` verbatim; derivation lives in `output/security-hints` (brief-4).
- Do not write `_headers` into `dist/` — `public/` is the source that ships through the build.
- Do not make `analytics_config_path` required — Lens-only or non-analytics deploys legitimately omit it.
- Do not touch the review-csp contract code.
- Return a mismatch instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Add the failing test cases to `deploy-core.test.ts` (red).
2. Schema + SKILL.md input declaration.
3. `deploy-core.ts` implementation; rerun tests (green).
4. `emit-deploy-config.md` procedure line.
5. Run the commands in §7.

Advisory size: 5 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify`
`bun run test:cf-workers-deploy`

## 8. Done-when, evidence and report

`public/_headers` is written/merged from `security.headers` when the input is supplied, merge never duplicates header names, absent input is a no-op, malformed input halts `INVALID_CONFIG`, all deploy-core tests pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
