# Brief 2: composition lock fragments, id collisions and planner wireframe paths (unit U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-readers-move-u2`. The repo root is that path, and all paths below are relative to it.

## 1. Goal

`check-candidate-bindings.js` resolves a lock fragment against the section ids the page actually renders (consumer ids) and refuses a section id that repeats another id on the page. The page planner names each unit's wireframe stem list through the shared reader. Plan decisions: D8, D9, D10.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 3'` passes:
   - `[c3-accept]`
   - `[c3-refuse-sliced]`, `[c3-refuse-multi]`, `[c3-refuse-renamed]`
   - `[c3-collision]`

   These are planned tests, committed already, and you do not edit them.
2. Existing checker tests stay green:
   - `bun test ./.claude/hooks/tests/heading-only-ref.test.ts ./.claude/hooks/tests/landing-composition.test.ts`
   - `bun test ./.claude/hooks/tests/composition-spine.test.ts`
   - `bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts`

   In the last file, the planned case `wireframe briefs: ...` is red until A re-records the spine and is not yours. Every other case must stay green.
3. `page-planner.md` sets every custom and template unit's `wireframe_path` from the shared reader, and `design-create-compositions/SKILL.md` declares `wireframes_path`.

## 3. Read first

- `.claude/hooks/tests/wireframe-readers-move.test.ts` (criterion 3 block: fixture shape, CLI args, the `--compositions <dir>` flag and the expected stdout lines)
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`, especially:
  - the header docs 1-90
  - arg parsing 260-300 (the flag allowlist)
  - mockup anchors 340-350
  - component-library anchors 351-370 and 488-531
  - the fragment map 438-451
  - `normalizedSections` and `consumerId` 459-470
  - mockup anchor join 546-556
  - findings and report
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js:97-150` (`normalizeContentAuthority`, `consumerId`)
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:449-481` (`refValueResolves`; an unknown route passes)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:340-380` (checker invocations)
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (unit shapes 215-275, `wireframe_path` rule at 255)
- `.claude/skills/_shared/scripts/read-wireframes.ts` (`--wireframes <W> --route <route>` prints the joined route JSON including `stem`; exit 1 on WireframeError)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths, under `.claude/skills/design-create-compositions/`:

- `scripts/check-candidate-bindings.js`
- `subroutines/prep/page-planner.md`
- `subroutines/finalize/composition-validator.md`
- `SKILL.md`

There are no prerequisites and no shared test resources (tmp dirs).

1. **The `--compositions <dir>` flag (D9).**
   - Add it to the value-flag allowlist and header docs.
   - When given, read every `custom/*.json` and `templates/*.json` under `<dir>` (only those that exist).
   - For each composition, its route keys are `page`, or for a template each member's route (use the same member-route rule the component-library path already uses).
   - Those routes gain, as fragment anchors, the consumer ids of the composition's active sections: `consumerId(section, normalizeContentAuthority(section))`, the same computation `normalizedSections` already does.
   - The composition under check always adds its own sections' consumer ids for its own page routes, with or without the flag.
   - A sliced (`consumer: x--slug`), multi-source or `consumer`-renamed section therefore never offers `#<writer section id>`, so `#services-grid` stays `unresolved-ref`.
   - Reuse the existing helpers for route normalisation and section normalisation, with no second copy.
2. **Rule `id-collision` (D10).**
   - For each page, a consumer id of an active section that equals an id in the page's bound markup that is not a `data-section` root element's id is a finding: `report(page, consumerId, 'id-collision', <id>)`. The output line is `<page> <consumerId> id-collision <id> design-create-compositions`, and it exits 1 like other findings.
   - Bound markup means the `--mockup` file for single pages, and for template members the mounted component inner ids the `--component-library` path already collects.
   - Writer heading slugs are not DOM ids and are excluded.
   - The `data-section` root id equal to the consumer id is expected (dev renders `id=sectionId` on the root) and is no finding.
3. **`composition-validator.md`:** both non-census invocations (lines ~345 and ~371) pass `--compositions <output_path>`, the compositions output root. Census (landing) invocations keep their form.
4. **`page-planner.md` (D8).**
   - The planner takes `wireframes_path` (W, the wireframe set root).
   - For each custom unit route and each template member route, it runs `bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <W> --route <route>` and sets `wireframe_path = <W>/wireframes/<stem>.md` from the printed `stem`.
   - Template members resolving to different stems split into one template unit per stem (`templates/<stem>.json`, members filtered). A template whose members share one stem keeps its current type naming and path.
   - Landing units stay `wireframe_path: null`.
   - A reader exit 1 stops the planner with the reader's error, with no fallback to a type-named file.
   - Update the rule at line ~255 and the unit examples.
5. **`design-create-compositions/SKILL.md`:** declare input `wireframes_path` (resolved by key from `skill-dependencies.yaml`; the producer pattern already exists). Do not edit `skill-dependencies.yaml`, which A regenerates.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Planned tests are A's, and a wrong or red planned test is a mismatch returned to A. The exception is none.
- Do not touch write-content, dev-build-astro, `skill-dependencies.yaml`, recordings or `record-composition-spine.ts`. Other units and A own them. The exception is a revised brief from A.
- Do not derive lock anchors from the wireframe brief or section ids alone. The fragment must name an id the build renders (fork stops-locks-trust K5).
- Do not add a reserved-id list. Collisions are checked against ids present on the page only.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

Restated: tests are A's (exception none); other paths belong to other units (exception a revised brief); anchors come from rendered consumer ids (K5); collisions only against page ids; mismatches go to A.

## 6. Ordered steps

1. Install with `bun install --frozen-lockfile --backend=copyfile`. Run criterion 1 red.
2. Add `--compositions` and the anchors. Run `[c3-accept]` and `[c3-refuse-*]` green.
3. Add `id-collision`. Run `[c3-collision]` green, then criterion 2.
4. Edit `composition-validator.md`, `page-planner.md` and `SKILL.md`.
5. Commit once.

Advisory size: 4 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u2-c3 -- bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 3'`
- `akrogon run-check --name u2-checker -- bun test ./.claude/hooks/tests/heading-only-ref.test.ts ./.claude/hooks/tests/landing-composition.test.ts ./.claude/hooks/tests/composition-spine.test.ts`
- `akrogon run-check --name u2-family -- bun test --isolate ./.claude/hooks/tests/family-membership-spine.test.ts`

The planned `wireframe briefs` case is expected red here. Report the other cases.

## 8. Done-when, evidence and report

All criteria are green, with the cited `check <label>: <exit> <path>` lines, and one commit is on the worktree's detached HEAD. The commit message has no co-author line. This unit changes no existing test file, so it needs no `Test-Change` trailer. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
