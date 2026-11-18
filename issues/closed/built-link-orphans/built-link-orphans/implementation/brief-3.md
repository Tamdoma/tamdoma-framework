# Sub-brief 3 (U3 + U4): emdash fixture anchors/intent + doc strings

## 1. Goal

Implement plan decisions D5 and the U4 doc strings for leaf
`built-link-orphans`. `verify-nav-closure.js` now (post-U2) requires every
indexable built page to be reachable from `/` over real `<a href>` edges or
listed in `.navigation-closure-intent.json`; nav-spec hrefs no longer count.
Worktree: `/home/ivan/.akrogon/worktrees/framework/built-link-orphans-u3`.

## 2. Acceptance criteria

1. In all three fixture trees — `.claude/skills/dev-build-emdash/test/fixture/`,
   `fixture-root-routes/`, `fixture-simple-banner/` — `src/components/Header.astro`,
   `MobileNav.astro` and `Footer.astro` render every navigation entry as an
   anchor: `link`/`cta` items as today, plus dropdown `groups[].items[]` (and
   mega-menu `categories[].items[]` if the shape appears) as
   `<a href={item.href}>`. MobileNav keeps its `<details><summary>`
   disclosure wrapper and nests the item anchors under it.
2. New file `.claude/skills/dev-build-emdash/test/fixture/.navigation-closure-intent.json`
   (committed fixture, `schemaVersion: 1`) listing routes
   `/categories/widgets` and `/products/widget-a` with reason strings like
   "collection detail page, not linked by navigation".
3. `bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts`
   passes (fixture JSON still parses).
4. Doc updates land exactly:
   - `.claude/skills/dev-build-astro/verification-gates.json` nav-closure
     `description`: indexable built routes must be reachable from `/` over
     built `<a href>` links or declared in `.navigation-closure-intent.json`;
     a missing `_navigation-spec.json` no longer vacuously passes — spec
     presence only runs shape validation.
   - `.claude/skills/dev-build-emdash/verification-gates.json` same update.
   - `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`
     lines ~117 and ~290: same reachability wording; drop the "vacuous pass"
     claim.
   - `.claude/docs/validation.md`: table row + findings list — replace the
     `nav-resident` stale reason with `reachable`; describe reachability.
   - `.claude/docs/canonical-data-sources.md` Navigation Closure paragraph:
     residency -> reachability wording (spec stays canonical navigation
     inventory for projections; closure reads built anchors).
   - `.claude/workflow/scripts/lib/blueprint-fixture.ts` lines ~307-311:
     comment — spec writer is now shape-only for nav-closure (planted pages
     must be anchor-reachable; NavMenu already anchors `/`, `/contact`).
   - Gate `id`s, `args`, `script` fields unchanged everywhere.
5. No test file is edited. `route-fidelity.test.ts` keeps its
   `.navigation-closure-intent.json` rows (the detail pages stay unlinked,
   so the rows stay valid exclusions — never stale).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/test/fixture/src/components/{Header,MobileNav,Footer}.astro` — pattern to copy to all three fixture trees (files are identical across them)
- `.claude/skills/dev-build-emdash/test/fixture/src/data/shared/navigation.json` — the rendered shape
- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` — the new gate behavior
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Nine component files (3 components x 3 fixture trees), one new intent
  JSON, six doc/surface edits listed above.
- Interfaces: `.navigation-closure-intent.json` format
  `{ "schemaVersion": 1, "routes": [{ "route": string, "reason": string }] }`;
  the file lives at the project root and the gate reads it via
  `--navigation-closure-intent-path .navigation-closure-intent.json`.
- Chunks that must land first: U2 (the rewritten gate) — A lands it before
  this wave; your worktree starts from a commit that already contains it.
- Owned paths: exactly the files above.
- Shared test resource: none.
- Creation commit: dcb2873c8f40fed7cad630e80280236241cb1078

## 5. Do-not, reasons and exceptions

- Do not edit `route-fidelity.test.ts`, `spine.test.ts`,
  `simple-banner.test.ts` or any `*.test.*` file — tests are A's; a stale
  expectation is a mismatch, return it with evidence.
- Do not run `run-gates.ts`, `spine.ts` or any `astro build` — the heavy
  criterion-6 proofs are A's, run after your commit lands.
- Do not change navigation.json data — only the components' rendering.
- Do not edit `spider-findings-ingest.md` or `consumer-design-notes.md` —
  recorded-input freeze (planned limitation).
- Do not run `git stash` — shared across worktrees; commit WIP and
  `git reset --soft <creation commit>` for one returned commit.
- Return a mismatch with evidence instead of changing scope; the exception
  is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Update `Header.astro`, `MobileNav.astro`, `Footer.astro` in
   `test/fixture/`; copy the resulting files byte-identical to
   `fixture-root-routes/` and `fixture-simple-banner/` (they are identical
   today — keep them identical).
3. Write `test/fixture/.navigation-closure-intent.json`.
4. Run `bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts`.
5. Apply the doc edits in section 2.4.
6. Commit your chunk on the current branch. The intent JSON and components
   are fixture/test-tree files — your commit message needs one
   `Test-Change:` trailer line per changed file under a `test`/`fixtures`
   path (path rule: any path containing a `test`/`fixture`/`fixtures`
   segment). New files added inside a test path need no citation, but
   changed ones do. Cite: "built-link-orphans: anchors for nav-closure
   reachability".

Advisory size: ~15 files, under 15 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the
`check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Fixture-structure test passes; the nine components are byte-identical across
the three trees; the intent file parses; the six doc edits are in one commit
with `Test-Change:` trailers for each changed test-tree file. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
