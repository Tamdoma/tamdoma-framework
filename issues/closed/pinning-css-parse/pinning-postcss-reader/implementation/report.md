# Report: pinning-postcss-reader

Serial-solo run (plan waves U1, U2 hold one unit each; `implement: subagents`
config, all-single-unit waves → A implements, no workers).

## Changed files

- `.claude/skills/_shared/libraries/site-design.ts` (`8b7c83995`) —
  `checkPackagePinning` reads CSS through `postcss` (import
  `postcss, { CssSyntaxError, type Root }`). `site.css` and each chrome
  `<style>` block parse separately, all up front; a `CssSyntaxError` yields
  one `SITE_PACKAGE_PINNING` violation naming the source
  (`pkg.stylesheet`, `pkg.chrome + ' <style> block N'`) and
  `reason (line L, column C)`, with no sticky/static verdict. Selector lists
  strip `/* */` comments before `postcss.list.comma`; the `position` prop and
  value compare lowercased against `PINNING_POSITIONS`. The
  `matchAll(/([^{}]+)\{([^{}]*)\}/g)` reader and its `decl` regex are gone.
- `.claude/skills/_shared/libraries/site-design.test.ts` (`cb10c9146`, tests
  committed first) — new `checkPackagePinning CSS parsing` describe, 7 tests.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` (`cb10c9146`) —
  `a comment before a sticky header rule does not hide the pin` (criterion
  1/#552 regression) and `an unparseable stylesheet fails a declared pinning
  spec and is unread without one` (criterion 4 through the real caller).

Docs: none — plan D10 names no affected doc; `SITE_PACKAGE_RULES` text and the
`checkPackagePinning` signature are unchanged.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `bun test ./.claude/skills/_shared/libraries/site-design.test.ts` | `8b7c83995` | `check lib-pinning-green: 0` — 29 pass, 0 fail (criteria 1–4 library proofs) |
| `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` | `8b7c83995` | `check cli-pinning-green: 0` — 42 pass, 0 fail; includes `the committed packages pass the save check silently` + `... under their seeded static specs` (criterion 5 fixture clause) and both new CLI cases |
| `akrogon verify` | `8b7c83995` | `verify leaf 8b7c8399...: green` (all `checks` commands on fresh checkout) |
| `git diff --name-only <base>..HEAD` | `8b7c83995` | only the three files above — criterion 5 frozen-surface clause (no `renderers/`, `page-measure.mjs`, `modules.json`, `freeze-renderer.ts`) |

Base/head: base `e429308afb`, head `8b7c83995`. No refresh needed — branch tip
was already `origin/main` + leaf commits; `git fetch` confirmed
`origin/main = e429308afb` at implement start.

## Criterion proofs

1. `a comment before a sticky header rule does not hide the pin` (CLI, site-1
   fixture): sticky spec exits 0, static spec exits 1 with
   `SITE_PACKAGE_PINNING`. Library twin in the describe's first test covers
   `/* apollo, header */` and `header/*,a*/`.
2. `a commented-out sticky declaration no longer counts`: both commented-out
   shapes fail sticky and pass static.
3. `selector lists split...`, `rules inside conditional at-rules...`,
   `a selector the matcher rejects...`: `:is()`, comment-bounded commas,
   `@media`/`@supports`, `POSITION: STICKY`, `header::before` non-crash, and
   no-pin-decl fails sticky.
4. `an unparseable source emits one SITE_PACKAGE_PINNING...` (library: one
   per failed source, source + `line N, column N`, no verdict) + CLI
   `an unparseable stylesheet...` (declared spec: violation; no spec: check
   not reached, no PINNING output).
5. Committed-fixture tests green under the new reader; diff restricted to
   the three owned files.

## Known limitations

- Comment stripping on `rule.selector` is a text regex
  (`/\/\*[\s\S]*?\*\//g`): a `/*`/`*/` literal inside an attribute string
  would mis-strip. Recorded in plan.md as a preserved limitation; postcss-
  selector-parser is the heavier fix if it ever matters.

## Unverified criteria

None — all five done-criteria proved green on head.
