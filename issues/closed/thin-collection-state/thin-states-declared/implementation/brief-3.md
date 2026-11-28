# Sub-brief U3 — the data-state check (thin-states-declared)

Worktree: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared-u3`
Created at commit: `39e670604e` (leaf head; no chunks must land first — wave 1)
Owned paths: `.claude/skills/dev-build-astro/scripts/verify-thin-state.js` (new), `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`

## 1. Goal

Implement plan decision D13 of the thin-states-declared leaf: a new post-build gate `thin-state` that verifies a declaring component's thin section (0 or 1 rendered members across its collection props) carries the matching `data-state` attribute on its `data-section` root in the built HTML, plus gate registration and documentation.

## 2. Numbered acceptance criteria

1. New `scripts/verify-thin-state.js`, CommonJS, gate-script shape matching its siblings: positional project path, `--dist-root` resolved via `parseDistRoot`/`assertDistRoot` (copy the exact helper usage from `scripts/verify-composition-coverage.js` or `scripts/verify-404.js`), findings as `CODE: detail` lines, `verify-thin-state: ok` to stdout on success, exit 1 on findings.
2. Inputs: `--composition-maps-path` and `--component-library-path` with the same substitution/optional semantics the composition-coverage gate uses. No component map or no composition maps → zero sections qualify → exit 0.
3. Logic: for each composition page (custom and template members resolved to data files through `lib/architecture/composition-page-map-resolver.js` exactly as verify-composition-coverage does), for each section whose component declares `thin_form` (value exactly `comp-section-note` or exactly the component's own map key): count = sum of array lengths over the entry's collection props. A collection prop is a prop whose spec in the role's `component_props` is an object — read collection-ness from the SAME vocabulary the other lanes use: parse `SECTION_SHAPE_BY_ROLE` component_props. The cheap correct path inside dev-build-astro: reuse whatever `section-contract.js` exports for this if present at base (`loadSectionShapeContract` currently parses fields/field_roles only) — if the component-props parsing is absent at your base, implement a local minimal parser ONLY IF it stays under ~40 lines; otherwise duplicate the small object-spec detection inline and note it in the report. Role resolution: `content_atoms[].role` else `section.shape`, first present in the vocabulary. Absent key = 0 items; nested `groups[].items` do NOT count (each top-level group is one member).
4. When count ≤ 1: the member's built HTML (route → dist file) must contain an element whose `id` equals the entry's `sectionId` AND carries `data-section` AND `data-state="empty"` (count 0) or `data-state="single"` (count 1). Missing element, missing/empty attribute or wrong value → `THIN_STATE_MISMATCH: <page>: <sectionId> expected data-state="<empty|single>"` to stderr, naming page and section. Count ≥ 2 → not judged at all.
5. HTML parsing through `node-html-parser` (repo dependency, sibling gates use it).
6. Registration: `verification-gates.json` gains gate id `thin-state` mirroring the composition-coverage entry's shape (same routes, blocking true, args `--project-path ${project_path} --composition-maps-path ${composition_maps_path} --component-library-path ${component_library_path}` — check how dist_root is passed for built-output gates and use the registry's convention; composition-coverage doesn't take dist-root but this gate reads dist, so follow the default-404 entry's `${dist_root}` substitution pattern in addition).
7. Documentation: `post-build-gate.md` gains (a) the thin-state gate in the group-3/checklist bullet list wherever composition-coverage is listed, (b) the report checklist line, (c) one Failure Recovery row: missing/mismatched data-state → the component's thin branch is not rendering — return to component build, never edit dist.
8. The `verify-thin-state` describe block in `.claude/hooks/tests/thin-composition-gates.test.ts` (7 tests) passes fully. Read that test file first — it is the exact contract, including the hand-written fixture shape the script must consume: `.page-map.json` at project root, `src/data/services/<slug>.json` data files with `sections.<id>` entries carrying `sectionId`/`component`, `templates/service.json` compositions, a component library `_component-map.json`, and dist HTML files, invoked as `verify-thin-state.js <project> --dist-root <dist> --composition-maps-path <maps> --component-library-path <library>`. Note the test's invocation uses a POSITIONAL project path plus flags — match that exactly.

## 3. Read-first list

- `.claude/hooks/tests/thin-composition-gates.test.ts` — the exact contract (read fully first).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — sibling shape: arg parsing, page-map resolution, composition iteration, component map loading.
- `.claude/skills/dev-build-astro/scripts/verify-404.js` — the dist-root gate pattern.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — page resolution.
- `.claude/skills/dev-build-astro/verification-gates.json` — the two entries to mirror.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — where composition-coverage is documented.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — component_props shapes.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan.md D13: `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/plan.md`

## 4. Change list and needed interfaces

The test fixture passes `--dist-root` explicitly and places `.build-published.json`/`.build-origin.json` pair files for `assertDistRoot`; mirror verify-404's exact assertion behavior so the fixture passes. Composition sections in the fixture carry `content_mapping` and `binding.consumer_id`; the entry's `sectionId` is the consumer id (e.g. `types`), and the dist root element carries `id="types"`.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture file — tests are locked; a wrong or red planned test is a mismatch returned to A with evidence. Exception: none.
- Do not edit files outside your owned paths (no section-contract.js, no other gates). Exception: none.
- Do not run `git stash`. To set work aside: WIP commit, before returning `git reset --soft 39e670604e` and make one commit.
- Do not stop processes by command-line pattern.
- Restating: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the test file's thin-state section fully, then the sibling gates.
3. Write `verify-thin-state.js` (criteria 1-5).
4. Register the gate in `verification-gates.json` (criterion 6) — validate the JSON parses.
5. Document in `post-build-gate.md` (criterion 7).
6. Run the tests; iterate to green.
7. Commit once, message `feat: thin-state post-build gate verifies data-state on thin sections` (or similar). No Test-Change trailer — you change no test file.

Advisory size: 3 files (one new), under 35 turns.

## 7. Commands

Run through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name <label> -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-u3 && <cmd>'` and cite the printed `check <label>:` line:

- `bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts -t "verify-thin-state"` (label u3-thin-state)

Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Acceptance outcomes: all 7 thin-state tests green; one commit on `39e670604e`; clean status; report the four lines plus commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
