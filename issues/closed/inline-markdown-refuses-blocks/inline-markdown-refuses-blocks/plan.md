# Plan: inline-markdown-refuses-blocks

Seat: A, plan.synthesis. Sources: `brief.md`, `design.md` (binding decisions, verbatim — no open questions), live worktree at `/home/ivan/.akrogon/worktrees/framework/inline-markdown-refuses-blocks`, base `1e5c405049`.

All paths are repo-relative under the worktree. The design's shorthand `dev-build-astro/` resolves to `.claude/skills/dev-build-astro/` and `_shared/libraries/markdown-leak-walker` to `.claude/skills/_shared/libraries/markdown-leak-walker`.

## Read-first

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — self-test registry (`runArchitectureSelfTest` ~line 1128), `runSourceChecksSelfTest` (~757) with `materialize`/`write`/`runCli` harness, Check-25-through-29 report blocks (~1560), check-list header comment (~7).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/site-url-check.js` — the byte-equal `helperTemplate` comparison shape the design names.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/typescript-resolve.js` — `loadTypeScript(projectPath)`, framework copy first (landed blocker `check16-reads-imports`).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `pageImports` (~128): named-binding scan pattern to mirror.
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — `LEAK_PATTERNS` (~8), `collectPatternFindings`, `markdown-leak-walker.md` contract.
- `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` — `mdInline` block (~84) and install step context; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Step 3b (~479-508) to delete.
- `.claude/skills/dev-build-astro/kit/pattern-package.json`, root `package.json` — dependency pins; `test:sb-*` script conventions.
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` — `selfTest()` fixture runner; `scripts/fixtures/markdown-leak/{pass,fail}/dist/index.html`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/utils/markdown.ts` — real site `md`/`mdInline` shape.

## Decisions

- **D1** — Kit module shape. `kit/pattern-markdown-guard.ts` exports `inlineMarkdown(input: string): string`: runs `marked.lexer(input)`, throws an `Error` whose message includes the full `input` when any token `type` is one of `blockquote`, `list`, `heading`, `code`, `table`, `hr`; otherwise returns `marked.parseInline(input)`. `space` tokens are ignored; `paragraph`/`text`/`escape`/`html` are not block tokens, so `a\n\nb` (paragraph,space,paragraph) is permitted and returns `parseInline` output — recorded limitation, matches the design's six-name set. Verified against marked 18.2.1 in this worktree: `> "x"`→blockquote, `- a`→list, `# H`→heading, ` ``` `→code, `|---|---|`→table, `---`→hr, `a\n\nb`→paragraph+space.
- **D2** — Phase docs. `content-rendering-helpers.md`: at the step that installs `marked`/`sanitize-html`, add a byte-unchanged copy of `kit/pattern-markdown-guard.ts` to `src/utils/markdown-guard.ts`, and change the `mdInline` code block to `import { inlineMarkdown } from './markdown-guard';` with `marked.parseInline(input, { async: false })` replaced by `inlineMarkdown(input)` (sanitizer unchanged). `whole-skill-default.md` Step 3b: delete the "Required: Install markdown + sanitizer" block, the "Required: Create `src/utils/markdown.ts`" code block and its "or isomorphic-dompurify" sanitizer alternative; point at `content-rendering-helpers.md` for the helper files. `md()` guidance stays where it teaches `md` directly.
- **D3** — Architecture check. New `scripts/lib/architecture/markdown-guard-check.js` exports `checkMarkdownGuard(projectPath)`. Boundary: `fs.existsSync(projectPath + '/src/utils/markdown.ts')` is false → `{ok:true}` (check does not apply; fixtures without the file pass unchanged). When the file exists: `src/utils/markdown-guard.ts` missing or byte-different from `kit/pattern-markdown-guard.ts` (`.cjs` Buffer `.equals`, same as `site-url-check.js`) → findings; and `markdown.ts` is parsed with `loadTypeScript(projectPath)` — an import declaration counts when its specifier resolves to `src/utils/markdown-guard.ts` (accept `./markdown-guard` and `./markdown-guard.ts`, resolved with `path.resolve` + `fs.existsSync` trying the specifier then `+'.ts'`) and its clause binds `inlineMarkdown` (named specifier incl. `import { inlineMarkdown as X }`, or namespace import; `isTypeOnly` clauses/specifiers excluded, mirroring `pageImports.localsOf`). Message names both contract legs like `SITE_URL_PAIR_STALE`.
- **D4** — Check wiring. New Check 30 "Markdown Guard Contract Pair" in `verify-astro-architecture.js` runner after Check 29, report-block shape copied from `reportSiteUrlCheck`; summary gains one violation line; header comment check list gains the Check-30 line; the check list title updates `(1-26)` → current span.
- **D5** — Self-test. Guard cases ride inside `runSourceChecksSelfTest` (the `materialize`/`write`/`runCli` harness already yields the compliant raster-gate project): each case materializes, writes `src/utils/` files per D3 boundary, runs the real CLI without `--strict` (fixture carries `dist/`), asserts `run.status` and the `--- Check 30` block `[PASS]`/`[FAIL]`. Cases: `no-markdown-ts` → pass; `kit-shaped` (byte copy + named import) → pass, Check 30 block `[PASS]`; `guard-differs` → exit 1, block `[FAIL]`; `guard-missing` → exit 1, `[FAIL]`; `missing-import` → exit 1, `[FAIL]`. No new fixture dir needed; `src/utils/` is overlaid in the temp project.
- **D6** — Walker rule. Add to `LEAK_PATTERNS`: `{ name: 'blockquote-leak', pattern: /> ["“]/g }`. Only ASCII `"` and curly `“` per design; `'` excluded (leak marker `> '` is out of locked scope, no line-start `> ` rule). `markdown-leak-walker.md` contract bullet gains one clause for the rule and its negatives.
- **D7** — package.json changes. `pattern-package.json` dependencies pin `"marked": "18.2.1"` and `"sanitize-html": "2.18.2"` (alphabetical inside `dependencies`, runtime deps like `astro`). Root `package.json` gains devDependency `"marked": "18.2.1"` — done already in the test commit `11ffa8d841` (prerequisite to run the kit test at all) and one script line `"test:markdown-guard": "bun test --isolate ./.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts"` plus adding `test:markdown-guard` to `framework:verify:rest-c` beside `test:markdown-leak-walker`. No new `test:sb-arch-*` script: D5 rides the existing `test:sb-arch-source-checks`.
- **D8** — `dev-create-pitch/scripts/verify-markdown-leak.js` gains the dist rule automatically through the shared walker; no edit.
- **D9** — Existing sites not migrated (signpost 6a); a rebuilt site fails once naming the copy and the import — this is the D3 contract, no plan work.

## Interfaces needed

- `marked@18.2.1`: `lexer(input)` → `{type}[]`, `parseInline(input)` → string. Installed at `node_modules/marked` via root devDependency.
- `loadTypeScript(projectPath)` → `ts` namespace (typescript 5.9.3 framework copy resolves from `__dirname` of `typescript-resolve.js`).
- `checkMarkdownGuard` result shape mirrors siblings: `{ok, files: [{file, line, detail}], message}`.
- `runCli`/`materialize`/`write`/`report` inside `runSourceChecksSelfTest`.

## Waves

Tests are already committed (`11ffa8d841`). Units below are product + doc work.

**Wave 1** (independent, disjoint paths):

- **U1 — kit module + phase docs.** Owns: `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.ts` (new, D1), `.claude/skills/dev-build-astro/kit/pattern-package.json` (D7 pins), `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` (D2), `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (D2), `kit/README.md` + `kit/quickref.md` (one usage line each, pattern of `pattern-site-url.cjs` entries). No shared test resource. → criterion 1.
- **U4 — walker rule.** Owns: `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` `LEAK_PATTERNS` (D6), `markdown-leak-walker.md` contract clause (D6). → criterion 3.

**Wave 2** (needs U1's kit file for byte-equal fixture copies):

- **U3 — architecture check.** Owns: `.claude/skills/dev-build-astro/scripts/lib/architecture/markdown-guard-check.js` (new, D3), `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (D4 wiring, D5 self-test cases, header comment), root `package.json` (`test:markdown-guard` script + `rest-c` membership, D7). Prerequisite: U1 (self-test `kit-shaped` copies `kit/pattern-markdown-guard.ts`). → criterion 2.

`package.json` is split by concern and already partially committed: U3 owns only the two script edits, no overlap with U4/U1.

## Criterion observations

| # | Criterion | Boundary observed | Before → after | Product failure caught | Command | Size | Rerun trigger |
|---|-----------|-------------------|----------------|------------------------|---------|------|----------------|
| 1 | `inlineMarkdown` throws naming text on block tokens; returns parseInline output | `bun test` on the kit module directly | module absent → tests fail to import | guard accepts a block token or drops a name from the forbidden set; error lacks the input | `bun test --isolate ./.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts` | seconds | diff touching `kit/pattern-markdown-guard.ts` or the test |
| 2 | `verify-astro-architecture.js` fails stale/missing guard or missing import; passes kit-shaped and no-markdown.ts | real CLI spawn in `runSourceChecksSelfTest`, `--- Check 30` block + process exit | check absent → CLI crashes on require (red recorded) | a site edit drops the byte-equal guard or the `inlineMarkdown` import and the CLI still passes | `bun run test:sb-arch-source-checks` | minutes (harness spawns full CLI per case) | diff touching `markdown-guard-check.js`, `verify-astro-architecture.js`, kit guard file |
| 3 | walker fails `> "`/`> “` in visible text; passes crumbs, arrows, `> 50%`, attribute `>` | `scanHtml` in-process, plus sb self-test dist fixtures end to end | no rule → positives report nothing | leaked blockquote ships silently, or a legit `>` comparison false-positives | `bun run test:markdown-leak-walker` and `bun run test:sb-markdown-leak` | seconds | diff touching `index.js` LEAK_PATTERNS, walker tests, markdown-leak fixtures |
| 4 | named suites pass | the three configured runners | pre-leaf: walker/self-tests green; kit test red (expected) | regression anywhere in touched surfaces | `bun run test:markdown-leak-walker; bun run test:sb-markdown-leak; bun run test:sb-arch-selftests` | minutes | any diff under owned paths |

Decision-condition cases (checked before writing tests):

- D1 forbidden set: a decision dropping `code`/`table`/`hr` would still pass blockquote/list/heading cases → one throw-case per type in the test (all six named). A decision omitting the input from the error → `toThrow(input)` fails. Verified red today: `Cannot find module './pattern-markdown-guard.ts'` (run-check log `check-inline-markdown-kit-red-1795387276437-1903070.log`, exit 1).
- D3 boundary: a decision checking guard when `markdown.ts` is absent → `no-markdown-ts` fixture case fails. A decision accepting `import type` or a specifier that doesn't resolve to the guard file → `missing-import` fails; a decision comparing content instead of bytes or tolerating absence → `guard-differs`/`guard-missing` fail. Verified red today via temporary wiring (require + Check-30 block): `Error: Cannot find module './lib/architecture/markdown-guard-check.js'` at load; discarded before the test commit.
- D6 rule: a decision missing `"` or `“`, or matching bare `> ` → positives/negatives fail respectively. Verified red today: 4 positives report 0 findings (run-check log `check-walker-blockquote-red-1795387279959-2026830.log`, exit 1). The `alt` attribute negative covers the attribute-scan path decision.

## Test commit

`11ffa8d841 test(inline-markdown-refuses-blocks): criterion tests, red at base` — new `kit/pattern-markdown-guard.test.ts`, new `markdown-leak-walker/blockquote-markers.test.js`, markdown-leak pass/fail fixture additions, `marked` devDependency. `bun run test:sb-markdown-leak` verified green after fixture edits (exit 0, `[PASS] markdown leak fixtures verified`).

## Kept command output

- `check inline-markdown-kit-red: 1` — `implementation/check-inline-markdown-kit-red-1795387276437-1903070.log` (criterion 1 intended red).
- `check walker-blockquote-red: 1` — `implementation/check-walker-blockquote-red-1795387279959-2026830.log` (criterion 3 intended red).
- Criterion 2 intended red: CLI module-load crash `Cannot find module './lib/architecture/markdown-guard-check.js'` under temporary require + Check-30 wiring; wiring discarded before commit, recorded here per the temporary-edit rule.

## Docs affected

- `markdown-leak-walker.md` contract (U4)
- `kit/README.md`, `kit/quickref.md` helper-copy line (U1)
- `verify-astro-architecture.js` header check list (U3)
- Phase docs `content-rendering-helpers.md`, `whole-skill-default.md` are themselves the owned product docs (U1)

No other agent/human doc touched.

## Credentials

`akrogon status` shows `env_names: []` and no `Missing:` lines. Nothing required.

## Implementation notes

- 2026-11-23 — Replace the stale helper definition in `dev-build-astro/libraries/content-separation-patterns.md` with a pointer to the canonical phase so the loaded library follows the guarded `mdInline` setup required by design binding decision 2.
