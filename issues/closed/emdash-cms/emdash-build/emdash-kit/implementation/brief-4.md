# Brief U4: seed checker

## 1. Goal

Write the seed-shape checker with exported functions plus one negative fixture per code. Plan decision D3; acceptance AC4.

## 2. Numbered acceptance criteria

- U4.1: `.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts` exports `checkSeed(seed: EmDashSeed, mode: "setup" | "fill", registry: ReadonlySet<string>): SeedIssue[]` and `checkSelectOptions(fields: readonly SchemaField[]): SeedIssue[]` where `SchemaField = { slug: string, type: string, validation?: { options?: unknown } }` and `SeedIssue = { code: string, detail: string }`. `checkSeed` runs `checkSelectOptions` over every collection and block type field list.
- U4.2: Codes fire exactly: non-string select/multiSelect option → `SEED_OPTION_NOT_STRING`; setup mode with `content`, `redirects` or `menus` keys → `SETUP_SEED_HAS_CONTENT`; block type absent from registry → `BLOCK_RENDERER_MISSING`; routable collection without `seo` in `supports` → `SEO_NOT_ENABLED`; `site` collection routable or quick-create on → `SITE_COLLECTION_ROUTABLE`.
- U4.3: CLI `bun .../verify-emdash-seed.ts <seed.json> --mode setup|fill [--registry <block-registry.ts>]` prints `CODE: detail` lines and exits 1 on issues, 0 when clean; `--mode` is required. Registry keys are the property names of the file's default or named exported object literal, read with the TypeScript compiler API; when `--registry` is absent the set is empty. One negative fixture per code lives under `test/emdash-kit/negative/seed/<CODE>/seed.json` (plus minimal `registry.ts` next to it where the code needs one), and `negative/seed/_valid/` holds a passing setup and fill pair.
- U4.4: `test/emdash-kit/seed.test.ts` runs `checkSelectOptions` on a REST field list with a `{value,label}` option and asserts `SEED_OPTION_NOT_STRING`; runs the CLI against every negative fixture asserting its code, and against `_valid` asserting exit 0.

## 3. Read-first list

- `plan.md` D3, AC4 (leaf folder, read-only reference)
- Binding seed facts (verified from emdash@1.0.1 `SeedFile`): `version: "1"`; `settings`, `collections[]`, `blockTypes[]`, `relations[]`, `taxonomies[]`, `menus[]`, `redirects[]`, `widgetAreas[]`, `sections[]`, `bylines[]`, `content: Record<string, SeedContentEntry[]>`; collection `{ slug, label, supports?: ("drafts"|"revisions"|"preview"|"scheduling"|"search"|"seo")[], urlPattern?, routable?, hidden?, group?, quickCreate? }`; field `{ slug, label, type, required?, validation?: Record<string, unknown> }` with select options at `validation.options`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `.claude/skills/dev-build-astro/scripts/verify-page-map.js` (CLI shape, finding lines, exit codes).

## 4. Change list and needed interfaces

This unit owns (no prerequisites): `scripts/verify-emdash-seed.ts`, `test/emdash-kit/negative/seed/**`, `test/emdash-kit/seed.test.ts` (under `.claude/skills/dev-build-astro/`).

Registry file contract (U7 consumes; record in report): a `.ts` file whose default or single named export is an object literal; its property names are renderer keys. `quickCreate` detection: `quickCreate !== false` counts as on unless the seed sets it false (EmDash default on); record the exact rule used.

## 5. Do-not, reasons and exceptions

- Do not shell out to `npx emdash seed --validate`: it accepts value-label options that later break writes (probe-recorded gap). Exception: none.
- Do not restate detection logic anywhere else: the codes live once in this module. Exception: none.
- Do not regex-parse the registry: quoted keys and spreads make regex wrong. Exception: none; use the TypeScript compiler API (`typescript` is a root devDependency).
- Do not touch the fixture site or other units' files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: no CLI-validate shortcut; logic lives here once; TS API for the registry; own files only; mismatches come back to A.

## 6. Ordered steps

1. Write `seed.test.ts` plus all negative fixtures first, run red. (~10 files, under 40 turns.)
2. Implement the module and CLI (U4.1-U4.3), run green.
3. Prove each negative fixture from the shell shows its code and `_valid` exits 0, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/seed.test.ts`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U4.1-U4.4 hold with pasted results. Record the registry-file contract and the quick-create rule for U7.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
