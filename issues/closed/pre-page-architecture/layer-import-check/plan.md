# Plan: layer-import-check

Source #647. Check 19 (`checkCascadeLayerDiscipline`) scans every `src/styles/*.css` file
as if it were unlayered, so a variant sheet the kit imports with `layer(components)` fails.
Fix: follow `@import "<file>" layer(<name>)` from the Tailwind entry stylesheet and treat a
sheet reached only through layered imports as layered.

No paid, live or model operations. `env_names: []`; `akrogon status` shows no `Missing:` lines.
`grants: []` — no granted operation is exercised.

## Read-first

- `scripts/lib/architecture/css-checks.js` `checkCascadeLayerDiscipline` (worktree
  `.claude/skills/dev-build-astro/`) — the scanner and its context stack.
- `scripts/verify-astro-architecture.js:1323` — Check 19 report loop (`files[].file`, `.line`,
  `.content` shape must be preserved).
- `scripts/lib/walk-files.js` — `walkFilesCached` used for `src/styles/*.css` discovery.
- `libraries/tailwind-integration.md` — teaches `layer(...)` third-party imports and
  unlayered-selector override risk; describes the failure mode, no wording change needed.
- `test/composition-page-map.test.ts` — repo pattern for `.ts` checker tests on tmp folders.
- `learnings/LESSONS.md` applied lines: `bun test` needs a `./` prefix; hidden-path test files
  need `./`; file-scoped bun tests share one process, so proofs run `--isolate`.

## Decisions

- **D1 — layered classification by reaching edge.** Build an import graph over the
  comment-stripped text of every `src/styles/*.css` file: each `@import` in a file yields an
  edge importer → specifier, resolved relative to the importer's directory, carrying a
  `layered` flag when its clause contains `layer(...)` or bare `layer`. BFS from each entry
  file (a file containing `@import "tailwindcss"`): a file is layered when every import path
  reaching it ends in a layered edge; a plain import in a layered parent keeps the child
  layered; any plain import in an unlayered parent makes the child unlayered and that state
  propagates to its whole reachable subtree, including across cycles (BFS revisits on state
  upgrade). Files never reached from an entry stay unlayered, exactly as at head.
- **D2 — entry = any file containing `@import "tailwindcss"`.** The head check already
  detects Tailwind v4 this way; keep it and treat each such file as an unlayered root.
  Non-file specifiers (`tailwindcss`, packages, URLs, missing files) are not edges.
- **D3 — skip scanning layered files entirely.** A `@layer`-less top-level selector in a
  layer-imported sheet is legal CSS, so the per-file scanner runs only on unlayered files.
  The violation record shape `{file, line, content}` and message text stay unchanged.
- **D4 — import parse.** Regex over the comment-stripped file:
  `@import` + specifier as `"..."`, `'...'` or `url(...)` (quoted or bare), remainder clause
  scanned for `layer` — covers `layer(name)` and bare `layer`. `@import` in `@media` is
  invalid CSS; the file's `@import` occurrences are read flat, same reading as today.
- **D5 — proof surface.** New test file `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts`
  calls the exported `checkCascadeLayerDiscipline` directly via `require` (bun:test, CommonJS
  lib), materializing `src/styles` trees under `mkdtemp`. No `package.json` script is added:
  the leaf's owned files are `css-checks.js` plus the test file, and adding
  `test:sb-arch-selftests` membership would pull this file into the sequential suite — a
  surface the design does not name. Proof command is the direct bun invocation below.
- **D6 — no existing coverage displaced.** `test:sb-arch-selftests` has no Check 19 case
  (design (B,D,E), verified by grep). Nothing pins `@import` literals to rewrite.

## Interface

`checkCascadeLayerDiscipline(projectPath)` → `{ok, files: [{file,line,content}], message}`.
Signature and return shape unchanged; `verify-astro-architecture.js` needs no edit.

## Implementation notes

- 2026-11-18 (check.fix, B handoff F1): D5's `no package.json script` choice was wrong.
  `verify-aliases` (`framework:verify closure preserves fast steps, base verify files
  and base verify names`) requires every new `.claude/` test file to be reached by a
  `framework:verify` step, so `package.json` is an owned surface after all. Corrected
  decision: add `test:sb-arch-layer-imports` and join it to `test:sb-arch-selftests`
  (reached by `framework:verify:rest-c` once). The criterion proof command stays the
  same direct invocation — same test file, same cases, a deliberate break still fails.

## Waves

Serial-solo (implement-issue's A-serial rule): wave 2 depends on wave 1.

| Wave | Unit | Owns | Depends on |
|------|------|------|------------|
| 1 | T1 — write `test/css-layer-imports.test.ts`, show T1 red, commit on leaf branch | new test file | — |
| 2 | T2 — rewire `checkCascadeLayerDiscipline` per D1–D4 | `scripts/lib/architecture/css-checks.js` | T1 (red-first) |

## Criterion proofs

All three run `bun test --isolate ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts`
(the `./` prefix is required — bare paths are name filters; hidden dirs need it too).
Size: seconds. Rerun trigger: any edit to `css-checks.js` or the test file.

- **Criterion 1** — `src/styles/app.css` holds `@import "tailwindcss";` +
  `@import "./variant.css" layer(components);`; `variant.css` holds a top-level
  `html .mount-motion {...}` selector and `@import "./deep.css";`; `deep.css` holds a
  top-level `p {...}` selector. Assert `ok === true`. Observes the real boundary (the
  exported checker over a temp project); catches the reported failure — a layer-imported
  sheet flagged as unlayered.
  - Red proof: this test is red at head — `expect(result.ok).toBe(true)` failed with
    `ok=false`, violation on `src/styles/variant.css` (log `check-css-layer-imports-red2`,
    `akrogon log` path `check-css-layer-imports-red2-1794988286729-824369.log`).
- **Criterion 2** — same fixture plus `@import "./variant.css";` (unlayered) added to
  `app.css`. Assert `ok === false` and some `files[i].file === 'src/styles/variant.css'`.
  Catches the inverse failure: unlayered reach wrongly suppressed by the layered edge.
  - Red proof: test is green at head (head already flags variant.css); deliberate break
    shown red at plan time by disabling the BFS unlayered-upgrade branch — T2 failed with
    `ok=true` (log `check-css-layer-imports-red-T23`, same run as T3 below; temp edit
    discarded, `css-checks.js` restored to head).
    Condition checked: D1's "any unlayered reach marks the file unlayered"; case: T2's
    fixture; the temp edit is the reach-break.
- **Criterion 3** — `app.css` holds `@import "tailwindcss";` plus a top-level
  `a { color: inherit; }` rule. Assert `ok === false` and a `files[i]` entry on
  `src/styles/app.css`. Catches regressions in the preserved behavior.
  - Red proof: green at head; deliberate break shown red by skipping entry files in the
    scan loop — T3 failed with `ok=true` (log `check-css-layer-imports-red-T23`,
    `check-css-layer-imports-red-T23-1794988336174-830586.log`; temp edit discarded).
    Condition checked: D3/D2 still scan the entry itself.

`test:sb-arch-selftests` remains the existing kept-green suite (proof record: exit 0 at
def6a2465a); the leaf adds no suite-membership requirement.

## Doc checklist

- `libraries/tailwind-integration.md` — check 19's documented contract already matches the
  new behavior; verify no line teaches "every global selector needs @layer" ignoring
  layered imports. If a contradicting line exists, fix that line only.
- No agent doc affected: `checkCascadeLayerDiscipline` is library-internal, consumed by
  `verify-astro-architecture.js` unchanged.
