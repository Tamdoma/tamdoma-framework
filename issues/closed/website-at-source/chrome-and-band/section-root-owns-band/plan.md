# Plan: section-root-owns-band

Slot A synthesis, 2026-11-24. Sources: `brief.md`, `design.md` (kit-chrome.md taken 2a + corrections), live checkout at `/home/ivan/.akrogon/worktrees/framework/section-root-owns-band`.

## Decisions

- **D1 — Check function home.** New `findSectionRootViolations(html)` in `.claude/skills/design-create-components/scripts/lib/section-root-band.ts`, calling `extractCompSections` from `dev-build-astro/scripts/lib/comp-section-scan.js` (design: the parser, no check added to it). Rule: for each wrapper element whose `id` starts `comp-section-`, every `data-section` descendant must have no ancestor element inside the wrapper other than the wrapper itself. Ancestor test on the scan's source ranges: element `A` is an intervening ancestor of root `R` inside wrapper `W` when `A.start > W.start`, `A.start < R.start`, `A.end > R.start`. Preceding closed siblings (the allowed `comp-label` div, decoration divs) end before `R.start` and never match; self-closing/unclosed elements end at their open tag and never match. `comp-block-*` and standalone `comp-{root}` wrappers are skipped — a block's `data-section` root legitimately nests (fixture `comp-block-stat`: `data-section` inside `<dl>`); `id="comp-section-*"` elements without `class="comp-wrapper"` are bare markup, outside scope (fixture `internal-gate-function/.../fidelity/project/_component-library.html` puts `id="comp-section-hero"` on the section itself with no `data-section`).
- **D2 — Gate command and halt code.** `bun .claude/skills/design-create-components/scripts/verify-section-root-band.ts --library <path>` prints one `SECTION_BAND_OUTSIDE_ROOT: <compId> data-section="<value>" nested inside <ancestor-tag>` line per violation and exits 1; clean output and exit 0 when the library passes. CLI lives in the same verify script (precedent: `check-candidate-bindings.js` is both invoked command and tested surface).
- **D3 — Rule homes (exactly two).** `kit/contracts.md` "Wrapper Rules" gains: inside a `comp-section-*` `comp-wrapper`, the `data-section` root is the first element child — no element (a band or wrap div) sits between `comp-wrapper` and the root; a `comp-label` sibling is allowed; two sections sharing one band become one section with two blocks; block and standalone wrappers are not checked. `whole-skill-default.md` Step 9 gains a blocking "Section Band Gate" item running the D2 command and citing the halt code. `fidelity-gate.md` and pre-page gate text untouched (locked). SKILL.md keeps its contract-table pointer to `kit/contracts.md`; no new row.
- **D4 — Open for the plan resolved.** Halt code: `SECTION_BAND_OUTSIDE_ROOT` (names the defect the door records). Validation subroutine that prints it: `phases/whole-skill-default` Step 9 — the only library-validation step that exists (design notes `subroutines/finalize/` does not exist; `targeted/apply-change` runs no output gates).
- **D5 — Test surface.** `bun test --isolate ./.claude/skills/design-create-components/test/section-root-band.test.ts` exercises the check through the D2 CLI (`Bun.spawnSync`), matching `coverage-runner-aggregation.test.ts`'s spawn-and-read-exit pattern. Fixtures under `kit/fixtures/section-root-band/`: `positive.html` (three wrapped sections with `data-section` first and a `comp-label` sibling, mirrored on the committed declared-surfaces library), `negative.html` (Buffalo pre-fix shape: band `<div>` wrapping the `data-section` root inside `comp-section-local-area`), `scope.html` (`comp-block-*` with nested `data-section`, standalone `comp-*`, bare `section[id="comp-section-*"][data-section]` with no `comp-wrapper`). Plus one case scanning every committed `**/_component-library.html` for zero violations (criterion 2's "fixture libraries still pass", charting probe B R7).
- **D6 — Suite wiring.** `package.json` gains `test:section-root-band = bun test --isolate ./.claude/skills/design-create-components/test/section-root-band.test.ts`, added to `framework:verify:rest-a` beside the other component coverage tests; it runs at merge inside `merge_checks.verify`. The leaf adds no merge check of its own — proof lives on the criterion commands only.
- **D7 — Commit split.** Test commit: test file, three fixtures, `package.json` script + lane entry. Product commit: `scripts/lib/section-root-band.ts`, `scripts/verify-section-root-band.ts`, contracts.md rule, Step 9 gate. No `Test-Change` trailer — the commit adds a new test file rather than a case to an existing one.
- **D8 — Conflict note for review.** Brief says "using `comp-section-scan.js` as the parser" reads the same in design; no brief/design conflict found. Design's "Open for the plan" items both resolved (D4). C's standing dissent (band-less sections unguarded) stays unaddressed by design; the plan does not widen scope into it.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` — parser (`scanElements`, `attrValue`, `extractCompSections`); tags only, element `start`/`end` source ranges.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — `descendantDataSections` (line ~102) shows the established containment semantics: `e.start <= el.start || e.start >= el.end` skip; `isWrapped` via `class~="comp-wrapper"`.
- `.claude/skills/design-create-components/kit/contracts.md` — Wrapper Rules (line ~154), Component Spec Format block (`<dl>`+`comp-label` precedents).
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — Step 9 Styling Gate (line ~373): gate prose pattern, `HALT: <CODE>` format.
- `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts` + `test/coverage-runner-aggregation.test.ts` — fixture/self-test pattern, halt-code naming (`MARKDOWN_FIELD_COVERAGE_FAILED`), spawn-based assertion.
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-library.html` — committed wrapped library: `comp-section-*` roots first after `comp-label`; `comp-block-stat` nests `data-section` inside `<dl>`; `comp-section-stats` shows the *verified* banded shape (band as the `data-section` root's own classes).
- `docs/reference-index.md` → skills AREA; `issues/config.yaml` — `checks.cheap = bun run framework:verify:cheap`, `merge_checks.verify = bun run framework:verify`.
- `learnings/LESSONS.md` — no live lesson covers this mechanism; the 2026-10-26 input-preparation lesson is already honored by reusing one parser.

## Interfaces needed

```ts
// scripts/lib/section-root-band.ts
import { extractCompSections } from '../../dev-build-astro/scripts/lib/comp-section-scan.js';
export interface SectionRootViolation { componentId: string; dataSection: string; ancestorTag: string; }
export function findSectionRootViolations(html: string): SectionRootViolation[];
```

`bun` resolves the `.js` specifier to the CJS parser (`moduleResolution: bundler`, precedent: `extract-template-family.ts` imports `./lib/composition/*.js`).

## Waves

Every wave ends up holding one unit — the leaf is one owned surface (one check, one gate, two doc lines). **Serial-solo**: A implements this plan itself, no workers.

| Wave | Unit | Owns |
|------|------|------|
| 1 | U1: check + gate + contract (test commit then product commit per D7) | `scripts/lib/section-root-band.ts`, `scripts/verify-section-root-band.ts`, `kit/contracts.md`, `subroutines/phases/whole-skill-default.md`, `test/section-root-band.test.ts`, `kit/fixtures/section-root-band/*`, `package.json` |

Doc impact: `kit/contracts.md` and `subroutines/phases/whole-skill-default.md` only. `fidelity-gate.md`, `kit/quickref.md`, SKILL.md untouched.

## Criterion proofs

### C1 — Refuses nested `data-section` root, naming the component; passes verified shape + `comp-label` sibling

Observation: real boundary is the parsed element tree of `_component-library.html`; before = exit 0/no findings on `negative.html`; after = exit 1 with `SECTION_BAND_OUTSIDE_ROOT` naming `comp-section-local-area`; product failure caught = the #842 band loss reaching dev-build-astro. Command (seconds, rerun on any edit to the check or fixtures):

```
akrogon run-check --name c1-band-refusal -- bun test --isolate ./.claude/skills/design-create-components/test/section-root-band.test.ts -t "negative|positive"
```

Red at planning: import error — test file imports `./../scripts/lib/section-root-band.js` which does not exist until the product commit (`Cannot find module`). Deliberate break at implement review: comment the ancestor test in `findSectionRootViolations` so it returns `[]` — `negative.html` case fails `expected exit 1`. Traced condition ("names the component"): only the finding printer writes `compId`; a break that drops the id fails the `toContain('comp-section-local-area')` assertion.

### C2 — Block/standalone wrappers and bare `section[data-section]` markup not refused; committed fixture libraries pass

Observation: same boundary; `scope.html` and every committed `**/_component-library.html` exit 0; before = would fail only if the check mis-scoped (it does not exist pre-change, so the case is red on the same import error); failure caught = refusing valid libraries (B R7 regression).

```
akrogon run-check --name c2-scope -- bun test --isolate ./.claude/skills/design-create-components/test/section-root-band.test.ts -t "scope|committed"
```

Traced conditions: (a) `comp-block-*` skipped — break: remove the `comp-section-` prefix filter, `scope.html` yields findings → fails `expected exit 0`; (b) `comp-wrapper` required — break: drop the wrapper-class test, bare `section[id]` in the fidelity fixture would read `data-section` as a nested root... actually the bare form has no `comp-wrapper` parent so `comp-block-stat`'s `<dl>` nesting inside `comp-block-` also breaks on (a); the scope fixture covers both. Red shown by the same import error; deliberate breaks verified during implement, not committed.

Both proofs are the leaf's own tests under `checks` semantics — no `merge_checks` additions.

## Kept runs

Recorded at plan.synthesis (red states; greens happen in implement):

- `check c1-band-refusal: 1 .../check-c1-band-refusal-1795479792750-3784959.log` — intended red: `Cannot find module '../scripts/lib/section-root-band.js'` (check does not exist yet). Note: the first run at `1795479771779` failed on `js-yaml` absent — `node_modules` was missing; resolved by the configured `bun install --frozen-lockfile --backend=copyfile` setup step.
- `check c2-scope: 1 .../check-c2-scope-1795479795714-3807914.log` — same intended red, `Cannot find module`.
- `check c1-band-refusal-break1: 1 .../check-c1-band-refusal-break1-1795479803736-3873532.log` — deliberate break (stub `findSectionRootViolations` returns `[]`): `negative` case fails refusal assertions; `positive` fails on missing gate script. Discarded.
- `check c2-scope-break2: 1 .../check-c2-scope-break2-1795479814664-3960886.log` — deliberate break (prefix/wrapper filters removed): `scope` case reports violations on `comp-block-stat` and `comp-cta-banner`. Discarded.

Test commit on leaf branch: `0e192ff048 test: section-root-band rule proofs` (test file + 3 fixtures + `package.json` script and `rest-a` wiring; no Test-Change trailer — new file, not a case added to an existing one).

## Implementation notes

- 2026-11-24: Step 6 applies Wrapper Rules before preserving the rest of the variant markup, as required by the brief's rule that sections sharing a band become one section with two blocks.
