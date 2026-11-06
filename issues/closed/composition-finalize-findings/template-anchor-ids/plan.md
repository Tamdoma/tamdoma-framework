# Plan: template-anchor-ids (slot A, plan.synthesis)

Leaf: `issues/open/composition-finalize-findings/template-anchor-ids`
Branch: `template-anchor-ids` in worktree `/home/ivan/.akrogon/worktrees/framework/template-anchor-ids`
Runner: `bun`; test runners `test:action-check`, `test:composition-rules` (both already in package.json).

## Decisions

- **D1 — CLI flag.** `check-candidate-bindings.js` gains `--component-library <file>` in the existing flag-parse loop and the usage strings. Guard in `main`, beside the `--mockup` guard: flag on a single-page composition (`!isTemplate`) -> `halt('INVALID_INPUT', '--component-library is valid only on template compositions')`; named file absent -> `halt('INVALID_INPUT', 'component library missing: <file>')`. Absent flag -> writer-slug anchors only, zero behavior change. (Design 4a; brief DC4.)
- **D2 — Shared scanner helper.** New `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` (CommonJS, matching lib/*) receives `scanElements`, `attrValue`, `extractCompSections` verbatim from `verify-mockup-fidelity.js` and exports all three. The verifier requires it and drops its copies; no other edit lands in the verifier. Only consumer today is the verifier; the checker becomes the second.
- **D3 — Library anchor index.** `libraryAnchors` = Map compId -> inner id list: for each `comp-*` block from `extractCompSections`, every `id` on elements strictly inside `[start, end)` (start exclusive, end inclusive), excluding the wrapper's own `comp-*` id. Collected once in `main` when the flag is bound.
- **D4 — Member anchor list.** For template compositions with a bound library, a pre-pass before any member's `checkBinding` computes each `pages[]` member's anchor route `memberRoute = writerPage?.route ? normalizeRouteValue(writerPage.route) : '/' + slug`, merges that member's mounted inner ids into `fragments[memberRoute]`, and falls `pageArg.route` back to `memberRoute` when the writer page/route is absent. Mount set = non-null `composition.chrome` values + each **active** section's `component` + each active section's `content_atoms[].atom` whose `condition === 'always'`. Active mirrors the existing per-member conditional filter (writer kind + `conditional===true` + all sources absent -> inactive). `when_present` atoms mount nothing; inactive sections mount nothing. This is a local fix of the current silent loss: writer pages without `route` frontmatter contribute their heading slugs to `fragments['/'+slug]` through this same join (previously they were keyed nowhere). Cross-route refs resolve on the target member's list via the existing `refValueResolves` fragment lookup — no resolver change.
- **D5 — Validator input.** `composition-validator.md` gains optional `component_library_path` (the component-library directory, same object the parent skill's required `component_library_path` input supplies; the `_component-library.html` file inside it is what reaches the flag). Gates 12 and 13 command blocks append `[--component-library <component_library_path>/_component-library.html]` for template units with a template-only note (custom units omit it identically to `--mockup`). SKILL.md: add `component_library_path` to the finalize row's key-input cell only.
- **D6 — contracts.md.** Extend only the `**Fragment rule:**` paragraph: on template compositions the flag-bound library adds the inner ids of each mounted component to that member's anchor set (chrome + active-section components + `always` atoms). No other paragraph.
- **D7 — Proof surface.** Extend `test/verify-action-check-fixtures.js` (the CLI-boundary runner, `test:action-check`): add `'component-library'` to its flag loop (case-relative path) and optional `expectHalt` substring compared on stderr. New cases under `test/action-check-fixtures/cases/` (shared `components/CompSectionLinks.astro` stub added, props `atomHref/atomText/gridHref/gridText/ownHref/ownText/sectionHref/sectionText/wrapperHref/wrapperText`). Instruction-doc assertions land in `scripts/verify-composition-rules-fixtures.js` (`test:composition-rules`), which already text-checks the validator doc.
- **D8 — No paid/live stage.** Proofs are CLI fixture runs and text inspection only; no grant, no model launch (design proof limit C L5). Composition-spine recordings replay unchanged (flag is optional).

### Open-for-the-plan questions

Design "Open for the plan" items all resolve inside D1–D7 (flag shape, helper placement, mount-set membership, docs placement). None left open; design's standing dissents (derive path without flag; component source as second record) stay rejected per binding decisions.

### Brief/design conflicts

None found. `component_library_path` directory-vs-file: parent SKILL.md calls `component_library_path` the library **directory**; the CLI flag takes the **file**. The validator input stays the directory (consistent with its own `component_map` file input pattern), the gate command composes the file path. Recorded for review.

## Read-first paths

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — flag loop, `--mockup` guard, fragments map, member loop.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `refValueResolves` (fragments + ownRoute semantics), literal href checking (HREF_PROP), `checkBinding` options.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — `scanElements`, `attrValue`, `extractCompSections` to move.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gates 12/13 blocks and input tables.
- `.claude/skills/design-create-compositions/kit/contracts.md` — Candidate Binding + Fragment rule paragraphs (~line 237–268).
- `.claude/skills/design-create-compositions/SKILL.md` — finalize row (~line 111).
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` + `test/action-check-fixtures/cases/{real-fragment,broken-fragment}` — fixture format.
- `.claude/hooks/tests/fixtures/composition-spine/family/` — real template composition + writer routes (`/services/<slug>/`).
- `.claude/skills/design-create-components/kit/fixtures/markdown-piping/_component-library.html` — minimal `id="comp-*"` library shape.
- `learnings/LESSONS.md` — read; no lesson alters this plan.

## Interfaces

- `require('../../dev-build-astro/scripts/lib/comp-section-scan.js')` -> `{ scanElements, attrValue, extractCompSections }`.
- `checkBinding(..., { fragments })` unchanged: fragments[route] = anchor ids per normalized route.
- Case spec gains `flags["component-library"]` (case-relative) and `expectHalt` (stderr substring).

## Checklist

### Wave 1 (parallel)

**U1 — shared scanner + fidelity rewire**
Owns: `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` (new), `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (import swap only).
- Move the three functions verbatim; verifier requires the lib. No behavior change.
- Verify: `akrogon run-check --name fidelity-replay -- bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts` (existing fidelity lanes stay green); `bun run hooks:typecheck` clean.

**U2 — test machinery + fixtures**
Owns: `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`, `test/action-check-fixtures/components/CompSectionLinks.astro` (new), `test/action-check-fixtures/cases/template-anchor-*/` (new dirs), `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (two docs assert lines).
- Verifier: `component-library` in flag list (case-relative); `expectHalt` optional stderr-substring check.
- CompSectionLinks.astro Props: optional `atomHref/atomText/gridHref/gridText/ownHref/ownText/sectionHref/sectionText/wrapperHref/wrapperText`.
- Cases (each: composition.json, component-map.json, writer/*.md, case.json):
  - `template-anchor-pass` (C1, C3, always-atom, cross-route, writer-slug): template, pages `[plumbing, drain-cleaning]`; `comp-section-links` section (props-only, consumer per ref pair) binding `gridHref=#proizvodi`, `sectionHref=#site-nav` (chrome header inner id), `atomHref=#order-nav` (always atom `comp-block-nav-cta` on grid section), `ownHref=#details` (writer heading slug), `wrapperHref=/services/drain-cleaning/#order-nav` (cross-route); grid section (conditional, `content_mapping: grid`) mounts `comp-block-product-grid`; writer pages carry `route` and a `## Details` heading in `grid`. library.html: `comp-block-product-grid` block w/ `id="proizvodi"`, `comp-block-nav-cta` w/ `id="order-nav"`, `comp-header-main` w/ `id="site-nav"`, `comp-section-links` block, `comp-block-shelf` w/ `id="shelf-extra"` (unmounted).
  - `template-anchor-conditional-absent` (C2a): same shape minus `grid` marker on drain-cleaning writer file. expectFindings `[drain-cleaning links unresolved-ref gridHref=#proizvodi design-create-compositions]`, exit 1.
  - `template-anchor-unmounted` (C2b/C2e): same as pass minus the grid section; writer files carry section markers and **no headings**. Findings on both members for `gridHref=#proizvodi`.
  - `template-anchor-when-present` (C2c): atom `comp-block-nav-cta` under `condition: "when_present"`; ref `#order-nav` fails on both members.
  - `template-anchor-wrapper-only` (C2d): ref `#comp-block-product-grid` (wrapper id only) fails on both members.
  - `template-anchor-single-page-flag` (C4): CUSTOM composition + `component-library` flag -> `expectHalt: "INVALID_INPUT"`, exit 1.
  - `template-anchor-missing-library` (C4): template + flag -> nonexistent file -> `expectHalt: "INVALID_INPUT"`, exit 1.
- `verify-composition-rules-fixtures.js`: add docs cases asserting `component_library_path` appears in validatorMarkdown and `--component-library` appears at least twice (Gate 12 + Gate 13 blocks).

**U3 — instruction docs**
Owns: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, `.claude/skills/design-create-compositions/SKILL.md` (finalize row), `.claude/skills/design-create-compositions/kit/contracts.md` (Fragment paragraph).
Depends on: nothing (text only); parallel with U1/U2.
- Edits per D5/D6.

### Wave 2

**U4 — checker**
Owns: `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`.
Depends on: U1 (imports `comp-section-scan.js`).
- Flag parse + guards (D1), library index (D3), member anchor pre-pass + pageArg fallback (D4).

Waves are not serial-solo (W1 has 3 units, W2 has 1).

## Done-criteria -> observation

| DC | Observation | Command | Size | Rerun trigger |
|----|-------------|---------|------|---------------|
| C1 pass + C3 chrome + always-atom + cross-route + writer slug | `template-anchor-pass` exits 0, no findings, through the real CLI on fixture inputs | `akrogon run-check --name action-check -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` | seconds | any change to check-candidate-bindings.js, comp-section-scan.js, or the case dirs |
| C2a conditional-absent | `template-anchor-conditional-absent` emits exactly `drain-cleaning links unresolved-ref gridHref=#proizvodi ...` | same runner | seconds | same |
| C2b/C2e unmounted-only id, headingless members | `template-anchor-unmounted` emits per-member `unresolved-ref gridHref=#proizvodi` | same | seconds | same |
| C2c when_present atom | `template-anchor-when-present` emits per-member `unresolved-ref atomHref=#order-nav` | same | seconds | same |
| C2d wrapper id | `template-anchor-wrapper-only` emits per-member `unresolved-ref wrapperHref=#comp-block-product-grid` | same | seconds | same |
| C4 flag abuse | `template-anchor-single-page-flag`, `template-anchor-missing-library` print `HALT: INVALID_INPUT`, exit 1 | same | seconds | same |
| C4 docs parity | `docs:` cases in composition-rules verifier see `component_library_path` + `--component-library` in both gate blocks | `akrogon run-check --name composition-rules -- node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` | seconds | validator md edits |
| C4 single-page/fidelity unchanged | existing 34 action-check cases stay identical (real-fragment, broken-fragment, landing-* mockup cases); fidelity replay green | `test:action-check` above + `fidelity-replay` above | minutes | comp-section-scan.js, verify-mockup-fidelity.js |

### Condition traces (decision -> condition -> case)

- D3/D4 -> C1 "only mounted ids join": case `template-anchor-pass` red at planning (feature absent); condition additionally shown red by temp edit `mount = all compIds` -> case fails on `shelf-extra`-style wrong joins (recorded below after run).
- D4 -> C2a "conditional filtering gates the join": temp edit dropping the active-section filter turns `template-anchor-conditional-absent` green-and-wrong; red run recorded.
- D3 -> C2c "`when_present` approves nothing": temp edit `condition !== 'never'` joins the atom; red run recorded.
- D3 -> C2d "wrapper id excluded": temp edit including the wrapper id turns the case green-and-wrong; red run recorded.
- D4 -> C2b "unmounted component approves nothing" + C2e "headingless members still fail": inherent in mount-set construction; case red by missing feature.
- D4 route fallback -> C2 members without writer files: `template-anchor-orphan-member`-equivalent behavior is subsumed — writer-less members get `/<slug>` anchors via the fallback (traced: `pageArg.route` fallback + `fragments['/'+slug]` init). No separate fixture: mounting on a writer-less member is indistinguishable through the fragment verdict from the headingless-member case; the fallback line is the only new branch and is exercised by the headingless case's route-key construction.
- D1 -> C4 halt conditions: `expectHalt` cases; red at base via mismatched halt string (`unknown flag` vs `component library missing`).
- D2 -> "fidelity behavior unchanged": pure move, no condition to violate; existing replay lanes prove the move.

## Red evidence

`check action-check-red: 1 .../check-action-check-red-1793873667301-3218611.log` — after `bun install` (worktree had no node_modules):

- `template-anchor-pass`: `exit=1 want 0 stderr=HALT: INVALID_INPUT: unknown flag --component-library` (C1/C3 red by missing feature).
- `template-anchor-conditional-absent`: `findings=[] want [drain-cleaning links unresolved-ref gridHref=#proizvodi ...]` (C2a).
- `template-anchor-unmounted`: `findings=[] want [per-member gridHref=#proizvodi]` (C2b/C2e).
- `template-anchor-when-present`: `findings=[] want [per-member atomHref=#order-nav]` (C2c).
- `template-anchor-wrapper-only`: `findings=[] want [per-member wrapperHref=#comp-block-product-grid]` (C2d).
- `template-anchor-single-page-flag`: `stderr missing halt 'valid only on template compositions'` (C4).
- `template-anchor-missing-library`: `stderr missing halt 'component library missing'` (C4).
- All 34 pre-existing cases PASS unchanged at red.

`check composition-rules-red: 1 .../check-composition-rules-red-1793873679594-3219405.log`:

- `docs: component_library_path input documented` FAIL; `docs: --component-library passed at Gates 12 and 13` FAIL (found 0). All other cases PASS.

Per-condition violation runs (temp edits against implemented U4, each discarded after the run):

- `check cond-t1-active-dropped` — dropped the conditional filter: `template-anchor-conditional-absent` went `exit=0 findings=[]` (would falsely pass; red confirmed).
- `check cond-t2-when-present-joined` — joined atoms under any condition: `template-anchor-when-present` went `exit=0 findings=[]` (red confirmed).
- `check cond-t3-wrapper-included` — widened the range to include the comp-* wrapper element: `template-anchor-wrapper-only` went `exit=0 findings=[]` (red confirmed). Note: an earlier `id !== block.compId` guard was dead code — the wrapper element is already excluded by `el.start <= block.start`; it was removed.
- `check cond-t4-route-fallback-dropped` — dropped the `memberRoutes` fallback on `pageArg.route`: `template-anchor-orphan-member` went `exit=0 findings=[]` (the writer-less member's refs passed unproven; red confirmed).

Green evidence after implementation (all through `akrogon run-check`):

- `check action-check: 0` — 41/41 cases pass: 34 pre-existing + 7 new (8 with orphan-member).
- `check composition-rules: 0` — both docs assertions pass.
- `check fidelity-replay: 0` — 17/17 internal-gate-function tests pass; first run caught `normalizeWhitespace` still needed inside the verifier (restored locally).
- `check composition-spine: 0` — 99/99; the flagged Gate 12/13 CLI on the recorded service template stays clean (flag optional).
- `check hooks-typecheck: 0`, `check own-modules: 0`, `check lint: 0` (pre-existing infos only).

## Human blockers / env

`akrogon status` reports `env_names: []` — no credential the design names exists. No blockers.
