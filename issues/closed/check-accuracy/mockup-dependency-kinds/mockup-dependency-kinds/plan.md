# Plan: mockup-dependency-kinds

Slot A, plan.synthesis, debate off. Direct synthesis from brief + design + live surfaces.

## Problem (from brief + design)

`mapMockupReferences` maps `src`, `href`, `poster`, `action` by attribute name alone,
so `href="./"`, page links (`<a href="other.html">`, `href="/dir/"`), canonical and
alternate `<link>`s, and `<form action>` are demanded as files at selection and at
import, and would be rewritten at import (#271). Resource loads are dependencies;
page links, canonical/alternate links and form destinations are navigation — never
required to exist, never rewritten.

## Decisions

- **D1 — single classification site.** Classify inside `mapMockupReferences` in
  `.claude/skills/_shared/scripts/mockup-dependencies.ts`, the one function that
  drives both `references()` (dependency set used by selection, closure, and all
  other consumers) and `copyClosure` rewriting in `mockup-import.ts`. One
  authority, no second copy (system rule 4), and criterion 4 holds by
  construction.

- **D2 — classification by element, attribute and relation.** For `.html`/`.htm`
  attribute matches of `src|href|poster|action`, recover the enclosing tag
  (last `<` before the match through the next `>`), its element name, and for
  `link` the `rel` value:
  - `href` on `a`, `area`, `base` → navigation.
  - `href` on `link` → navigation iff a `rel` attribute is present and every
    whitespace-separated token is a page relation (`alternate`, `author`,
    `bookmark`, `canonical`, `help`, `license`, `next`, `prev`, `search`,
    `tag`); resource otherwise — including absent `rel` (preserves the existing
    bare `<link href="x">` fixtures/tests) and any resource token such as
    `stylesheet`, `icon`, `manifest`, `preload`, `modulepreload`, `preconnect`.
  - `action` on `form` → navigation; `action` elsewhere → resource.
  - `src`, `poster`, `srcset` candidates, `url()` (HTML and CSS), `@import`,
    and `.js/.mjs` module/`src:` references → resources, unchanged behavior.
  Navigation references are passed through unmapped: they are not collected
  into the dependency set and not rewritten at import.

- **D3 — no change to the dependency checker.** `readMockupDependencies`,
  `mockupDependencyFiles`, the refusal text `<path> is <status> under <root>`
  and statuses `UNRESOLVED`/`ESCAPE` stay as-is; navigation refs simply never
  enter the set. `mockup-import.ts` needs no change; it inherits the
  classification through `mapMockupReferences`. `node-html-parser` stays unused
  (a contextual reader is a permitted implementation choice; the enclosing-tag
  scan is the smallest one that satisfies element/attribute/relation
  classification).

- **D4 — open question resolved.** Design asked: "confirm none relies on
  navigation targets being in the set." Confirmed by inspection: `select-mockup.ts`
  (admission), `active-set.ts selectedArtifactDeps` (hashes present deps),
  `check-refine-freshness.ts` and `check-review-evidence.ts` (require the
  artifact's resources exist), `stage-publish-set.ts` (stages the resource
  closure), `mockup-import.ts copyClosure` (copies the closure). Every consumer
  wants the resource closure; navigation targets excluded is the intended new
  semantics, not a regression.

- **D5 — docs.** One comment line in `mockup-dependencies.ts` (and the
  `mockup-import.ts` header) stating the classification rule. No skill, agent
  or human doc names this behavior; nothing else affected.

## Read-first

- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — the edited file.
- `.claude/workflow/scripts/lib/mockup-import.ts` — consumer of the same map.
- `.claude/workflow/scripts/select-mockup.ts` — selection/import CLI boundary.
- `.claude/skills/_shared/scripts/active-set.ts`,
  `.claude/skills/design-create-mockup/scripts/check-refine-freshness.ts`,
  `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts`,
  `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — consumers.
- `.claude/hooks/tests/selection-import.test.ts` — the extended test file.
- `.claude/workflow/scripts/recordings/variant-count-proofs/cases/{one-design,
  mini-blueprint}/plan/` — recorded real producer output (good case).

## Interfaces

Unchanged: `mapMockupReferences(content, extension, map)`,
`readMockupDependencies`, `mockupDependencyFiles`, `MockupDependencyError`,
`stageImport`. New internal helper(s) only: enclosing-tag scan + a
`isNavigationAttr(tagName, attrName, relValue)` predicate; nothing exported.

## Checklist / waves

Serial-solo: the only product unit is U1, so the run is serial-solo and A
implements the plan itself (no workers).

- U1 (wave 1): `.claude/skills/_shared/scripts/mockup-dependencies.ts` —
  navigation classification inside `mapMockupReferences`; comment line.
  Owns that path; prerequisite: none. Criteria: 1–4.
- Tests (already committed at plan time by A):
  `.claude/hooks/tests/selection-import.test.ts` — extended; carries the
  `Test-Change:` trailer.
- Doc note: the header comment of `.claude/workflow/scripts/lib/mockup-import.ts`
  gets one line on navigation exclusion (part of U1's diff scope).

## Verification: criterion → observation

All proofs run the real `select-mockup.ts` CLI (`select` and `import`
subcommands) on temporary outside trees — the real admission/staging boundary.
Runner: `bun test .claude/hooks/tests/selection-import.test.ts`. Size: seconds.
Rerun trigger: any change to `mockup-dependencies.ts`, `mockup-import.ts`, or
the test file. Command: `akrogon run-check --name selection-import -- bun test
--timeout=30000 ./.claude/hooks/tests/selection-import.test.ts`.

- Criterion 1 — state before: outside `nav.html` carrying `href="./"`,
  `<base href="./">`, relative page links, a local canonical link, a
  root-absolute page link, and form actions; after: `import` exits 0 and
  `select` on the imported file exits 0; observation: copied `nav.html` equals
  the source except the one root-absolute *resource* ref rewritten
  (`src="/assets/pic.png"` → `src="./assets/pic.png"`); every navigation
  attribute string still present verbatim; snapshot contains exactly the
  resource closure (no `pages/`, `team/`, `top`, `search` paths). Failure
  caught: a navigation ref admitted to the dependency set (old code exits 1
  `SELECT_MOCKUP_IMPORT_UNRESOLVED`) or rewritten. Test:
  `navigation refs are neither dependencies nor rewritten`.
- Criterion 2 — observation: same import's snapshot manifest lists stylesheet,
  bare `<link>`, icon link, script+dep, `src`, `srcset` (both candidates),
  `poster`, `url()`-in-attribute files; copied `nav.html` shows the resource
  rewrite; deleting `assets/pic.png` makes `import` exit 1 with the missing
  file's path in stderr. Also guarded by the existing first test (full closure
  list, `url()` rewrite, `?/#` kept). Failure caught: a resource ref dropped
  from the set or a failed delete not naming the file. Test: same nav test +
  `deleting a referenced resource fails naming it; extensionless enters closure`
  + existing test 1.
- Criterion 3 — observation: snapshot manifest contains `data/ext`; deleting it
  → exit 1 naming `data/ext`; in the symlink tree, `import` exits 1 with
  `SELECT_MOCKUP_IMPORT_ESCAPE`. Failure caught: extensionless resource not
  collected, or symlink escape misclassified. Tests: the deletion test +
  `symlink escaping the root refuses with ESCAPE`.
- Criterion 4 — observation: identical classification is by construction (D1);
  evidenced by the imported `nav.html` rewrite touching only the root-absolute
  resource ref while `select` admits the same file — rewriting and closure
  agree on every reference of the fixture (both directions exercised on one
  document). Test: the nav test's rewrite + select assertions.
- Real good case (system rule 3): the two recorded generated variants are
  imported and then selected (exit 0 both) — guards against over-exclusion.
  Labeled-synthetic variant: recorded HTML with injected local page links still
  imports (links not copied). Test: `recorded generated variants import and
  select`.

New tests shown red on the head commit before the fix
(`check selection-import: 1`, log
`implementation/check-selection-import-1792269528987-3943298.log`):

- `navigation refs are neither dependencies nor rewritten`: import exit 1
  (`SELECT_MOCKUP_IMPORT_UNRESOLVED`, the `./` self-link demanded as a file).
- `deleting a referenced resource fails naming it`: the refusal names
  `outside-nav` (the directory reached through `./`) instead of the deleted
  `data/ext`.
- `recorded generated variants import and select`: the real variants import
  fine; the injected-links copy is refused (exit 1) — pre-fix the page links
  are demanded as files.

Green already on the head commit (guards of unchanged behavior): the symlink
escape test and the five pre-existing tests.
