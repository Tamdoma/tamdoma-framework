# Sub-brief U3: publish-dir font gate

Worktree: /home/ivan/.akrogon/worktrees/framework/loop-extra-pages-u3

## 1. Goal

Implement plan decision D5: `check-font-delivery.ts --publish-dir <dir>` recursively checks every `.html` under a staged publish dir, resolving each embedded note's `assets_root` against the page's own directory; `--dir` behavior stays byte-identical.

## 2. Acceptance criteria

- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test` — every case passes: the 24 existing `dir`/recording cases unchanged plus the four new `publishDir` cases (`publish-nested-stale` → `FONT_NOTE_STALE file=pages/nested.html`, `publish-nested-missing-files` → `FONT_INPUT_MISSING family=Nested Sans input=files`, `publish-nested-pass` → ok, `publish-nested-index` → `FONT_NOTE_STALE file=pages/index.html`).
- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — the two `criterion 6: publish-dir font gate` cases pass (other cases belong to other units and stay red).

## 3. Read-first list

- `.claude/skills/_shared/scripts/check-font-delivery.ts` — `checkDir`, `gateEntry`, `scanFamilies`, `NOTE_RE`, `SELF_TEST_CASES`, `runSelfTest`, CLI tail. The `publishDir` dispatch is already stubbed in `runSelfTest` (calls `checkPublishDir` — currently a ReferenceError).
- `.claude/skills/_shared/scripts/fixtures/font-delivery/publish-*/` — the four committed fixtures encoding the expected outcomes.
- `.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — the spawn-level contract (`--publish-dir` flag, `file=` relative paths).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

File you own (edit nothing else):

- `.claude/skills/_shared/scripts/check-font-delivery.ts`

Interface:

```ts
export function checkPublishDir(dir: string): CheckResult   // same {lines, errors} shape as checkDir
```

Behavior:

- Walk `dir` recursively; check every `.html` file (any name), in sorted path order. `file=`/`input=` finding values name the path relative to `dir`, forward-slash form (`pages/nested.html`).
- Root `_font-delivery.json` is parsed first exactly as in `checkDir`: `assets_root` resolves against `dir`, and its families join every page's coverage list (same coverage shape as `--dir`).
- Each page's embedded `<script id="font-delivery">` note resolves `assets_root` against the page's own directory (`join(dirname(pageAbs), note.assets_root)`) — different from `checkDir` only for nested pages.
- Gallery-index treatment (uncovered-family → `FONT_INPUT_MISSING family=<f> input=note owner=operator`, plus `SYSTEM_FAMILIES` exemption) applies only to the page whose path relative to `dir` is exactly `index.html`; a nested `pages/index.html` is a normal page (`FONT_NOTE_STALE` on uncovered families).
- CLI: `--publish-dir <dir>` is exclusive with `--dir`; missing/nonexistent dir prints an error and exits 2 (mirror the `--dir` branch); findings print like `--dir`, exit 1.
- `checkDir` and all existing `dir` self-test cases: byte-identical behavior. Reuse `checkDir`'s per-page logic — factor a shared helper over the walk list rather than duplicating the scan loop, keeping `checkDir`'s observable output identical.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture contents, `stage-publish-set.ts`, `generate-gallery.ts`, `check-review-evidence.ts`, `publish.md`, `restyle.md` — other units own them; a planned test that stays red once your code is correct is a mismatch, return it with evidence.
- Do not change `--dir` semantics (top-level `index.html`/`final.html`/`variant-*.html` scan only) — `variant-assembler` and `whole-skill-mockup-refine` consume it unchanged.
- Do not resolve a nested page's `assets_root` against `dir` — that is the exact wrong-resolution bug `publish-nested-pass`/`missing-files` pin.
- Exceptions: none without a revised brief from A. Restatement: the do-nots exist because tests are locked and files are unit-owned; the only way out is a mismatch return naming the conflict, the evidence, and the smallest brief correction.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read `checkDir` end to end and the four `publish-*` fixtures.
3. Factor the shared per-page check so `checkDir` keeps identical output; add `checkPublishDir` with the recursive walk, per-page `assets_root` and relative `file=` names; wire `--publish-dir` into the CLI and usage string.
4. Run the section-7 commands; iterate until green.
5. Commit only `check-font-delivery.ts`.

Size: ~1 file, ~8 turns.

## 7. Commands

- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test`
- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts`

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Self-test fully green including `publishDir` cases; criterion-6 spawn cases green; commit id returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
