# Sub-brief 1: sanctions schema + resolver library

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/sanctioned-register

## 1. Goal

Create the `sanctions-v1` schema doc and the shared resolver library. Plan decisions D1, D2, D3.

## 2. Acceptance criteria

1. `.claude/skills/_shared/schemas/sanctions.md` exists with frontmatter `name: sanctions-v1`, `type: schema`, `version`, `description`, and documents: canonical path `.spec/workspaces/<workspace>/sanctions.yaml` (root `.spec/sanctions.yaml` when no workspace active); top-level `$schema: sanctions-v1` and `sanctions[]`; per-entry required fields `rule_id` (string), `scope` (string, exact match or literal `*`), `authority` (string), `justification` (string), `date` (ISO date string); semantics: findings produced first, matching entry downgrades to WARN citing the entry, never suppresses; hand-written only.
2. `.claude/skills/_shared/libraries/sanctions-register/index.js` is plain CommonJS (no TS syntax, no imports — `require`/`module.exports` only) and exports:
   - `loadSanctions(specRootOverride?)` → `{ entries: Array, path: string|null }`. Spec root: `process.env.TAMDOMA_TEST_SPEC_ROOT` if set, else walk up from `process.cwd()` for `.claude/workflow/orchestrator.md` → `<found>/.spec`. Workspace name: parse `<specRoot>/orchestrator/state.md` frontmatter `workspace:` scalar (read the file between `---` fences, match `^workspace:\s*(.+)$`); when present use `<specRoot>/workspaces/<name>/sanctions.yaml`, else `<specRoot>/sanctions.yaml`. Missing file → `{ entries: [], path: null }`. YAML parse via `require('js-yaml')` (installed dep). Malformed (parse error, wrong `$schema`, non-array `sanctions`, missing/empty required field, non-string field) → throw `Error` whose message starts `SANCTIONS_REGISTER_INVALID:` with detail.
   - `matchSanction(register, ruleId, scope)` → the entry or `null`. Match = `entry.rule_id === ruleId` AND (`entry.scope === scope` OR `entry.scope === '*'`).
   - CLI: `node index.js check --rule-id <id> --scope <s>` prints one JSON line `{matched: bool, entry: {...}|null}`; exit 0 always for a well-formed or absent register; exit 2 with the `SANCTIONS_REGISTER_INVALID:` message on stderr for a malformed register.

## 3. Read-first

- `.claude/skills/_shared/schemas/team-data.md` and `forms-config.md` — copy this doc format exactly.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — spec-root/`TAMDOMA_TEST_SPEC_ROOT` convention to mirror in JS.
- `.claude/hooks/infrastructure/paths.ts` `activeWorkspace()` — state.md frontmatter `workspace:` semantics.
- `.claude/skills/_shared/libraries/impeccable-design-contract/exceptions.md` — semantics to document.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- New `.claude/skills/_shared/schemas/sanctions.md`
- New `.claude/skills/_shared/libraries/sanctions-register/index.js`

Interface contract (consumed by brief-2/3):

```js
const { loadSanctions, matchSanction } = require('../../_shared/libraries/sanctions-register/index.js');
const register = loadSanctions();              // throws on malformed
const hit = matchSanction(register, 'ORPHAN_KEY', 'custom/homepage'); // entry | null
```

## 5. Do-not

- No TypeScript, no ESM, no new dependencies (js-yaml already installed).
- No glob or prefix matching — exact or `*` only.
- No caching that breaks `TAMDOMA_TEST_SPEC_ROOT` rebinding between fixture cases (resolve per call).
- No suppression semantics anywhere in docs or code.
- Mismatch → return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Write `sanctions.md` schema doc (criterion 1).
2. Write `index.js` resolver + CLI (criterion 2).
3. Smoke-test the CLI by hand: `TAMDOMA_TEST_SPEC_ROOT=<tmp>` with (a) no file, (b) valid file with matching and non-matching entries, (c) malformed file — paste outputs.

Advisory size: 2 files, under 12 turns.

## 7. Commands

`AKROGON_BASE=f64ac900b7534813c950a98f776d4aea72f36696 && bun run hooks:parity && bun run contracts:verify`

Plus the manual CLI smoke tests above.

## 8. Done-when, evidence and report

Both files exist; CLI smoke output pasted for all three cases; checks green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
