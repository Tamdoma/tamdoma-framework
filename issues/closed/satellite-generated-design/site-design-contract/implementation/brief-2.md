# Brief U2: token schema per theme_mode, loader projection, generator scheme emission

## 1. Goal

Token side of criterion 2 (plan D3, D4): the schema requires the schemes `meta.theme_mode` names, the shared loader projects the named scheme, and the generator emits only the named schemes (#414).

## 2. Numbered acceptance criteria

1. `satellite-tokens.schema.json`: `semantic.colors` no longer requires `light` unconditionally. Two `allOf` `if/then` clauses at root: when `meta.theme_mode ∈ {dark, both}` → `semantic.colors` requires `dark`; when `meta.theme_mode` is absent, `light`, or `both` → requires `light`. `meta.theme_mode` stays optional (committed fixtures like `operator-ds/tokens.yaml` carry none and must stay valid). The `light` block shape (`surface.base` hex required) stays as the per-scheme requirement; apply the same shape to `dark` (rename/refactor the existing `light` property to a shared `scheme` $defs entry or duplicate the block — minimal diff wins).
2. `satellite-tokens.mjs` `projectTokens`: reads `tokens.meta.theme_mode`; scheme = `'dark'` when mode is `'dark'`, else `'light'`; `surface` reads `semantic.colors[scheme].surface.base`. No other projection changes.
3. `generate-satellite-tokens.ts` `generateSatelliteTokens`: `schemes` = `themeMode === 'both' ? ['light','dark'] : [themeMode]` (drop the always-both emission and fix the stale comment naming the unconditional light requirement). Nothing else changes.
4. Self-test stays green: fixture personas all derive `light` (asserted), so `lightScheme(...)` in `mutateYaml`/`setSchemeToken` still resolves; sweep checks `seenModes` covers all three modes — it reads `meta.theme_mode`, not emitted schemes, so it's unaffected.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/satellite-tokens-modes.test.ts` (committed red spec)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json`
- `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`
- `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts` (`generateSatelliteTokens`, `satelliteThemeMode`, self-test at bottom)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `satellite-tokens.schema.json`, `satellite-tokens.mjs`, `generate-satellite-tokens.ts`. Must land first: none. Shared test resource: none.

Interfaces unchanged: `loadSatelliteTokens(yamlText, sourcePath)` returns `{name, colors:{primary, secondary, accent, surface}}`; `generateSatelliteTokens(persona)` returns YAML text; `satelliteThemeMode`, `assertSatellitePairs`, `checkSatellitePairs` re-exports untouched.

## 5. Do-not, reasons and exceptions

- Do not edit the test file. `satellite-tokens-modes.test.ts` is committed; a wrong-looking case is a mismatch returned to A.
- Do not touch `verify-token-contrast.ts`, `contrast-core.ts`, `tokens-css.ts`, `site-design.ts`, fixtures — other units or out of scope.
- Exception: a revised brief from A.

## 6. Ordered steps

1. Schema: remove `required: ["light"]` on `semantic.colors`; add root `allOf` with the two clauses (ajv 2020-12 `if/then` + `required`/`properties`; `meta.theme_mode` enum `["dark","both"]` for the dark clause — `properties.meta.properties.theme_mode` + `required:["meta"]` inside `if` is not needed since `if` checks can read `meta.theme_mode` only when present; use `{"if": {"properties": {"meta": {"required": ["theme_mode"], "properties": {"theme_mode": {"enum": ["dark","both"]}}}}}, "then": {"properties": {"semantic": {"properties": {"colors": {"required": ["dark"]}}}}}` and the mirror for light).
2. Loader: `projectTokens` scheme selection.
3. Generator: schemes emission + comment.
4. Run the targeted tests.

Advisory size: 3 files, under 15 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

`akrogon run-check --name token-modes -- bun test ./.claude/workspaces/seo/satellite-network/test/satellite-tokens-modes.test.ts`
`akrogon run-check --name tokens-selftest -- bun .claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts --self-test`

## 8. Done-when, evidence and report

Both commands green; commit on this worktree's HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
