# Sub-brief U1: pages pipeline (extra_pages resolver + staging)

Worktree: /home/ivan/.akrogon/worktrees/framework/loop-extra-pages-u1

## 1. Goal

Implement plan decisions D1 and D2: one `publishPages` resolver in `stage-publish-set.ts` shared by the stager and gallery, and a served→source map built before any copy.

## 2. Acceptance criteria

- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — the `criterion 1+2` gallery/staged-set cases and all nine `criterion 4` halt cases pass (the `criterion 5`, `criterion 6`, restyle and schema cases belong to other units and stay red).
- `bun test --isolate ./.claude/skills/dev-lens-connector/test/selection-publish.test.ts` stays green (round-1 picker semantics unchanged).
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — all 65 cases pass.

## 3. Read-first list

- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `intendedHtmlFiles`, `localAssetRefs`, the staged-set loop, temp+rename copy.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — `galleryVariantFiles` (to delete), `--files` restyle path, `parseArgs`, `import { intendedHtmlFiles }`.
- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — `mockupDependencyFiles` (throws `MockupDependencyError` on missing/outside), navigation-vs-resource ref rule.
- `.claude/skills/_shared/scripts/active-set.ts` — `readActiveSet` (round-1 intent).
- `.claude/skills/dev-lens-connector/test/extra-pages.test.ts` — the contract you must satisfy.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts`
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`

Interfaces:

```ts
export interface PublishPage { sourceRoot: string; sourcePage: string; servedPath: string }
export function publishPages(variantsDir: string, round: number, extraPagesPath?: string, statePath?: string): PublishPage[]
export function intendedHtmlFiles(variantsDir: string, round: number, extraPagesPath?: string, statePath?: string): string[]
```

- `publishPages`: round 1 → `readActiveSet({variantsDir, statePath})` artifacts as `{sourceRoot: variantsDir, sourcePage: artifact.path, servedPath: artifact.path}`; round >1 → `final.html` first (root `variantsDir`), then each extra entry's pages as `{sourceRoot: entry.root, sourcePage: page, servedPath: <served_prefix>/<page>}` in input order.
- `extra-pages.json` parses as `[{root: string, served_prefix: string, pages: string[]}]` — validate the record; `served_prefix` is a non-empty relative dir, no `..` segment, no leading `/`, no leading `_`; each `page` is a relative `.html` path under root (no leading `/`, no scheme, no `..` — same lexical rule the `--files` validator uses). Validation failures are usage errors (stderr + exit 2); `--extra-pages` with `round = 1` halts non-zero naming the flag or input.
- `intendedHtmlFiles` delegates to `publishPages` (new optional `extraPagesPath` parameter in third position) and returns `servedPath`s; it already covers round 1 — delete `galleryVariantFiles` from `generate-gallery.ts` and have the gallery call `intendedHtmlFiles` for both rounds. Add `--extra-pages` to `generate-gallery.ts`'s arg surface (passed verbatim to `intendedHtmlFiles`); update its two USAGE strings.
- Stager: build the complete served→source-file map before any copy. Entries: `index.html` → `variantsDir/index.html`; `_font-delivery.json` → itself when present; for every `PublishPage`, itself plus each member of `mockupDependencyFiles(join(sourceRoot, sourcePage), sourceRoot)` served at `<the page's served dir>/<dep path relative to sourceRoot>`. Apply the never-staged extension/dir filter to non-page closure members (record them in `skipped` like today). Halts before copying, naming the path: a served path already mapped to a *different* source file; a served page path equal to a file existing in `variants_dir`; a missing or root-escaping closure member (the `MockupDependencyError` message names the abs path); an `.html` closure member that is not the page itself. Two pages sharing the same source dep map it once without collision. Copy via the existing temp-dir + `renameSync` flow.
- The gallery's own non-HTML refs (logo etc.) keep staging via `localAssetRefs` — reuse today's index.html branch for that concern.
- Error channel: today's "no variant / final missing / index missing" messages stay `console.error` + exit 1; keep that convention for content halts (naming the offending path) and exit 2 for usage errors.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, `check-review-evidence.ts`, `check-font-delivery.ts`, `publish.md`, `restyle.md`, `SKILL.md`, or the handoff schema — other units own them; a planned test that stays red once your code is correct is a mismatch, return it with evidence.
- Do not rewrite relative references in staged files (bytes copy verbatim).
- Do not accept `..` in `pages` or `served_prefix`, or root-absolute page paths — the resolver validates, not the copy loop.
- Do not change round-1 semantics or `--files` behavior.
- Exceptions: none without a revised brief from A. Restatement: the do-nots above exist because tests are locked and files are unit-owned; the only way out is a mismatch return naming the conflict, the evidence, and the smallest brief correction.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read the read-first files and the criterion-4 test cases carefully — the served-prefix `'.'` cases expect `'final'`/`'index'` served paths.
3. Write `publishPages` + validation in `stage-publish-set.ts`; rewire `intendedHtmlFiles`; replace the staged-set build with the served→source map + halts.
4. `generate-gallery.ts`: delete `galleryVariantFiles`, add `--extra-pages`, call `intendedHtmlFiles(variantsDir, round, args['extra-pages'], args.state)`.
5. Run the section-7 commands; iterate until green (criterion-5/6/schema cases in the new file stay red — other units).
6. Commit only your two files.

Size: ~2 files, ~15 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/dev-lens-connector/test/extra-pages.test.ts`
- `bun test --isolate ./.claude/skills/dev-lens-connector/test/selection-publish.test.ts`
- `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`
- `bun test --isolate ./.claude/skills/dev-lens-connector/test/gallery-fonts.test.ts` (gallery regression guard)

Keep outputs through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All criterion-1/4 cases and the three regression suites green; commit id returned. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
