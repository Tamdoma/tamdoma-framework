# Design: ia-known-routes

## Binding decisions, verbatim

### Signposts (issues/chart/ia-route-parse/forks/signposts.md `## Taken`, copy of issues/chart/shared-promotion-path/forks/signposts.md)


A's picks under Full autopilot, 2026-12-18, not operator words: 1a 2a 3a 4a 5a.

1a and 2a by the evidence. 3a, 4a and 5a by the earlier record's answers and the standing values (removing over adding, function over form). Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a unrelated forks in one chart; 2a a blocked handoff waiting on noise; 3a one more regex per spelling; 4a a parser branch per off-contract file; 5a heavy tests and leftovers.

Nothing dropped.

### extracted-entries-reader (issues/chart/ia-route-parse/forks/extracted-entries-reader.md `## Taken`)


A's pick under Full autopilot, 2026-12-18, not operator words: 1a.

Decided by signpost 3a (delete the copy, reuse the helper) and the probe evidence: a third reader keeps the defect class for any run that passes `--ia`, and 1c breaks 17 cases. Rejected: 1b, it keeps two meanings of an IA route and a Notes-only link passing; 1c, for the probe result and the declared `ia_path` input.

Binding mechanisms carried into the leaf:

- One routes-only reader owned by `.claude/skills/arch-create-ia/scripts`, built on `parseIaRows`. `check-candidate-bindings.js`, `check-extracted-entries.js` and the composition spine take IA routes only from it and never parse tree rows or name `parseIaRows`. All three regex copies are deleted.
- Routes are normalised before the union, once per IA. In extraction they join the shared route set before the unit loop; each unit's own frontmatter route stays per unit.
- Secondary links compare normalised targets against normalised routes, reusing the exported `normalizeRouteValue`.
- Omitted IA, `-` and a missing file give no IA routes, as today. A supplied IA without `## Page Hierarchy`, or with a recognised short row, surfaces `IaTreeError`. A non-row line inside the hierarchy is skipped.
- The 48 fixture `ia.md` files become `## Page Hierarchy` rows holding the same routes, and the fixture runner keeps its expectations. Direct test callers that pass their own route lists stay as they are.

Traps avoided: one regex per spelling (3a); a parser branch for an off-contract file (4a).

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results above are locked; the means are open except the routes-only reader and its owner, which the fork names as required. Criteria 1 to 3 are fixed bugs: each shows red on the base revision and green on the head through a recorded run the leaf makes with `akrogon run-check`, a throwaway script kept outside the worktree that writes the tree IAs and a minimal writer page into a temp directory and runs both real CLIs by the worktree's absolute path. Criteria 1 to 3 add no kept test by default (fixed-bug line); a step joins a kept test only with a keep reason. Criterion 4 compares base and head runs of the same commands. Criterion 5 has two parts: a recorded run (throwaway script outside the worktree, through `akrogon run-check`) that, for each of the 48 fixtures, takes the base file's routes with the base `iaRoutes` scan and the converted file's hierarchy routes with the new reader, normalises both and prints any file whose sets differ, quoting a zero-difference result over 48 files; then the kept fixture runner with unchanged expectations, because the runner checks findings, not route inventories. Criterion 6 is the reviewing seat's reading of the three callers in the diff plus the kept composition spine and page-identity tests; the page-identity guard scans skill `.ts` files only, so it cannot by itself show the `.js` checkers or the hook spine use the reader. No build, boot or browser run; no paid or live call (signpost 5a).

## Leaf architecture

Owned surfaces:
- A routes-only export in `.claude/skills/arch-create-ia/scripts` that reads an IA file path, returns the route strings `parseIaRows` gives for its `## Page Hierarchy` rows (the legend placeholder `/url/` stays skipped), returns none for an omitted path, `-` or a missing file, and lets `IaTreeError` propagate for a supplied file. Open for the plan: whether it lives in `ia-tree.ts` or a new module, provided no `.ts` file under `.claude/skills` outside arch-create-ia has to name `parseIaRows`, `arch-create-ia/scripts/ia-tree` or `Page Hierarchy` (the guard in `page-identity.test.ts`).
- `check-candidate-bindings.js`: `iaRoutes` deleted; the known-route set takes the reader's routes, normalised with `normalizeRouteValue`. A thrown `IaTreeError` becomes the checker's existing `INVALID_INPUT` halt with the error message.
- `check-extracted-entries.js`: `iaRoutes` deleted; the reader runs once per invocation, before the unit loop, and its normalised routes join `allRoutes`; each unit's frontmatter route stays per unit. Secondary-unit link checks compare normalised targets with normalised routes, reusing `normalizeRouteValue` exported from `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`. A thrown `IaTreeError` becomes the checker's `INVALID_INPUT` halt.
- `.claude/hooks/tests/composition-spine.test.ts`: its `iaRoutes` copy deleted; `KNOWN_ROUTES` takes the reader's routes for the fixture `family/ia/architecture.md`, which already parses as a tree.
- The 48 `ia.md` fixtures under `.claude/skills/dev-build-astro/test/check-extracted-entries/` (seven distinct contents): each becomes a `## Page Hierarchy` tree holding exactly its old route set, `producer-routing/ia.md` without a root row as today. The runner `verify-check-extracted-entries-fixtures.ts` and the fixture expectations stay unchanged.
- Comments that describe how the checkers read the IA (`check-candidate-bindings.js` header, `check-extracted-entries.js` usage) are corrected where they now state the wrong rule.

Interfaces kept: both CLIs' arguments and exit codes; `--ia` stays optional on the extraction checker and the composition checker's census mode keeps refusing an IA file; finding line formats.

Consumers of the changed state:
- Both checkers' `unresolved-ref` checks read the known-route set; it now holds normalised hierarchy routes only.
- Kept tests that pass their own route lists to the checkers or their libraries (`hooks/tests/extracted-entries-regressions.test.ts`, `joint-step-order.test.ts`, `thin-composition-gates.test.ts`, `landing-label-coverage.test.ts`) are untouched. Open for the plan: list every kept caller that passes an IA file to either CLI and confirm each passes a tree IA, converting any that does not while keeping its route set.
- The `.js` checkers can require a `.ts` module: the documented commands run them with `bun` and `check-extracted-entries.js` already requires `.ts` modules.

Exclusions:
- The reporter's backticked line followed by an em dash is not read as a route; the consumer fixes its IA (signpost 4a).
- Which inputs each checker allows is unchanged, including `--ia` beside the extraction checker's required landing census.
- `parseIaRows` itself and the IA contract are unchanged, including its skip of the `/url/` legend row.
- The ban on route parsing covers the three consumers above. Independent parsers inside tests that check the parser itself, such as the one in `page-identity.test.ts`, stay.
