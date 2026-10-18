# Implementation report: mockup-dependency-kinds

Mode: serial-solo (the plan's only wave holds one unit; A implemented directly).

## Changes

Base: `916a0e59b` → refreshed to `96edc7a12` (rebase, no conflicts; second
refresh after the code commit moved nothing).
Commits: `50c464c02` (planned tests, `Test-Change:` trailer),
`477f170aa` (product fix). Committed head: `477f170aa`.

- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — reference
  classification inside `mapMockupReferences` by element, attribute and
  relation. `href` on `a`/`area`/`base`, `action` on `form`, and `link` `href`
  whose `rel` consists only of page relations are navigation: passed through
  unmapped, so they are neither collected into the dependency set nor
  rewritten at import. `src`, `poster`, `srcset`, `url()`, `@import`, `.js/.mjs`
  refs, and `link` `href` with absent/mixed/resource `rel` stay resources.
- `.claude/workflow/scripts/lib/mockup-import.ts` — header comment only
  (states the navigation exclusion; code unchanged, it inherits the same map).
- `.claude/hooks/tests/selection-import.test.ts` — planned tests (committed
  at plan time, shown red before the fix).

## Commands run

- `bunx tsc --noEmit -p tsconfig.hooks.json` — 0 errors (covers
  `mockup-dependencies.ts` transitively via `mockup-import.ts`).
- `akrogon run-check --name selection-import -- bun test --timeout=30000
  ./.claude/hooks/tests/selection-import.test.ts` — `check selection-import: 0`,
  9 pass / 0 fail, log `implementation/check-selection-import-1792269623336-4001709.log`
  on head `477f170aa`.
- `akrogon verify` — `verify leaf 477f170aa1489439cdb70598612cccacf273b6bd: green`;
  `cheap` log `implementation/check-cheap-1792269657517-4003484.log`.

## Criterion proof results (all on head `477f170aa`)

- C1 (nav refs selected and imported, attributes unchanged): `import:
  navigation refs are neither dependencies nor rewritten` — import exit 0,
  copied `nav.html` equals source except `src="/assets/pic.png"` →
  `src="./assets/pic.png"`; all navigation attribute strings verbatim;
  `select` on the imported file exit 0. Shown red pre-fix (exit 1,
  `SELECT_MOCKUP_IMPORT_UNRESOLVED` on `./`).
- C2 (resource refs still rewrite/resolve; deleting one fails naming it):
  same nav test's manifest + rewrite assertions, existing test 1 (full closure,
  `url()` rewrite, `?/#` kept), and `import: deleting a referenced resource
  fails naming it` — refusal names `assets/pic.png`. Shown red pre-fix
  (refusal named the nav root, not the deleted file).
- C3 (extensionless resource enters closure; symlink escape fails):
  `data/ext` in the snapshot manifest; deleting it fails naming `data/ext`;
  `import: a symlink escaping the root refuses with ESCAPE`. The symlink case
  was already green pre-fix (guard).
- C4 (rewriting and closure classify identically): by construction — both go
  through `mapMockupReferences`; evidenced by the nav test (only the
  root-absolute resource ref rewritten while `select` admits the same file).
- Real good case (system rule 3): `import: recorded generated variants import
  and select` — the two recorded generated variants import and select;
  injected-links synthetic variant imports, page links not copied.

## Limitations

None. No credentials involved (`Missing:` empty). No known-red, no
inconsistent checks, no unverified criteria. `merge_checks` not run (merge
only, per protocol).
