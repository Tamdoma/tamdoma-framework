# Plan: site-chrome-once

Slot A synthesis, 2026-11-24. Sources: `brief.md`, `design.md` (kit-chrome.md taken 1a + corrections), live checkout at `/home/ivan/.akrogon/worktrees/framework/site-chrome-once`.

## Decisions

- **D1 — Layout list source.** `check-candidate-bindings.js` derives the mounted list as the set of `components` keys whose map entry carries `"mount": "layout"` (exact string, the only defined value). The map is the existing third positional; no new flag. The `composition.chrome` object stops being read entirely; a recorded composition carrying `chrome` parses and checks normally (no rejection added, locked).

- **D2 — Refusal rule and placement.** A section whose `component` resolves to a `mount: "layout"` entry is refused inside the existing per-page `active` loop in `check-candidate-bindings.js`: it reports `layout-mounted` once per rendered page (`<page> <consumer> layout-mounted <component> design-create-compositions`) and `continue`s before the binding and action checks, like `authorityError`. The refusal runs in both single-page and template modes (it reads the map, never `--component-library`). Scope: `section.component` only — `content_atoms[].atom`, `binding.component`, `binding.props`, and `background.component_owned` are not the section's mounted renderer, and the lock names "a section whose component is on it". A `mount: "layout"` entry that resolves through `variant: image` `imageVariant` is still `section.component`'s own map entry, so the check reads `components[section.component].mount`.

- **D3 — Fragment anchors and id-collision read the same list.** In the `--component-library` template pre-pass, `mounted` gains every `mount: "layout"` map key (replacing the `composition.chrome` values loop); active-section components and `condition: "always"` atoms keep their existing membership rules. The same set feeds `memberLooseIds`, so a section consumer id colliding with an inner id of a layout-mounted component reports `id-collision` exactly as chrome components did. Doc comments in the script are updated to "the component map's `mount: \"layout\"` components".

- **D4 — Fixture rewrites (criterion 2, design's "Proof homes").** The eight `template-anchor-*` fixture compositions lose their `chrome` key; `comp-header-main` gains `"mount": "layout"` in the seven component maps that carry it (`template-anchor-single-page-flag` has no header entry and only loses nothing — it keeps its one-component map). Expected lines stay byte-identical: `template-anchor-pass`, `template-anchor-routeless-heading`, `template-anchor-single-page-flag` still pass clean; `conditional-absent`, `missing-library`, `orphan-member`, `unmounted`, `when-present`, `wrapper-only` keep their identical findings and exits. Two new cases: `layout-mounted-refused` (single-page composition binding `comp-header-main` `mount: "layout"`; expect `home nav layout-mounted comp-header-main design-create-compositions`, exit 1) and `layout-id-collision` (template copy of `template-anchor-pass` with links section `consumer: "site-nav"`; expect one `id-collision site-nav` finding per member, exit 1). Rewrites live inside existing case dirs — `Test-Change` trailer required on the test commit.

- **D5 — Compositions contract prose (all `chrome` teaching removed).** `kit/contracts.md`: delete the `chrome` block from the template schema example, the `chrome` required-field line, and the whole `### Chrome Zone Fields` subsection; the fragment-rule sentence "non-null `chrome` components" becomes "the component map's `mount: \"layout\"` components". `subroutines/build/template-composition.md`: delete Step 2 (Define Chrome Zones) with no renumbering, drop the `chrome` object from both JSON examples, drop the "Chrome zones reference valid components" checklist line, retitle the purpose "Defines the content area structure all pages of that type will use". `SKILL.md`: the template example loses `chrome`; the Purpose paragraph reads "a shared template composition defines the content area structure". `subroutines/finalize/composition-validator.md`: "non-chrome content sections" → "content sections"; Gate 5 item 8 and Gate 6 item 1 deleted (chrome-zone checks no longer exist); Gate 12/13 prose line gains `mount: \"layout\"` components as the mounted-anchor source. `subroutines/prep/page-planner.md` bucket table: "shared chrome + content area" → "shared content area". Recorded compositions carrying `chrome` stay as recorded: hooks fixtures under `.claude/hooks/tests/fixtures/` (71 files) are untouched.

- **D6 — Components contract (`mount` field + `pageComposition` deletion + popup rule).** `kit/contracts.md`: the `_component-map.json` schema example and Field Definitions gain `mount` (string, optional — `"layout"` marks a component the kit layout mounts once on every page: the site-wide chrome the components step marks from the mockup: header, footer, mobile nav, action bar, contact popup). A new "Layout Mount Contract" line states the rule and names its consumer (`check-candidate-bindings.js` anchors/id-collision/refusal; `dev-build-astro` kit layouts mount exactly the marked components once). `pageComposition` is deleted everywhere in the skill: the schema example key, its field row, the `### Page Composition Schema (pageComposition) -- Legacy` section, the optional-fields note entry, `kit/quickref.md`'s "Page composition specs" bullet, and `subroutines/phases/whole-skill-default.md` Step 7b plus the standalone note at line ~339. The popup rule lands as one contract line (in the same section): "a contact popup component, when the mockup has one, posts the site quote form's `form_name` — the `form_name` the `forms/formspark` subroutine resolves for `form_key site/quote` (provision receipt `/.spec/shared/business/integrations/formspark.yaml`), verified on Buffalo Exterminators #842". `whole-skill-default.md` Step 7's example map and the gap-analysis table schema are unchanged in shape (the step's emitted map may carry `mount` on marked entries — one teaching line added beside Step 7's map).

- **D7 — Kit layout patterns mount the marked list.** `kit/pattern-layout-template.astro`: the `<slot name="nav">`/`</slot>` fallbacks inside `<header>` and `<footer>` are replaced with the mount-once teaching pattern — placeholder imports `import Header from '../components/Header.astro'` etc. and direct mounts `<Header />`, `<MobileNav />`, `<Footer />` plus overlay mounts `<ActionBar />`, `<ContactPopup />` where the mockup has them, each commented "mount every `_component-map.json` entry with `mount: \"layout\"` exactly once, before `</body>`". `kit/emdash/pattern-emdash-layout.astro`: already mounts `Header`, `MobileNav`, `Footer` once; its header comment gains one line recording that the mounted set is the component map's `mount: "layout"` entries. Both patterns keep their lifecycle script, SEO head, and slot contracts byte-identical (`verify-mockup-prefix.js` self-test asserts those substrings — checked).

- **D8 — dev-build-astro prose.** `subroutines/phases/whole-skill-default.md` Phase 3C item 3 becomes: site-wide chrome is never read from compositions — the layout mounts the component map's `mount: "layout"` components once (template and CUSTOM pages alike). `subroutines/phases/page-assembly.md` line ~251 "Render chrome zones from template composition's `chrome` object" becomes a pointer to the same layout-mount rule. `kit/README.md` layout-template entry: "slots for header/footer" → "mounts the component map's `mount: \"layout\"` components once".

- **D9 — Out-of-scope exclusions honored.** `site-chrome.json` data file (offices-from-records), `typed-mobile-nav-template.astro` and `mobile.strategy` in `_navigation-spec.json`/`run-extract-worker-reads-proof.ts`/`content-separation-patterns.md`/`typed-nav-rendering.md` (one-mobile-nav), `pageOffice` (dropped in the taken decision), `comp-section-*` band rules and `consumes_shape` (siblings). `src/data` chrome in emdash `adapters.ts` (`SiteChrome` type, `chrome` prop) is the built-site data shape, not the composition object — untouched.

- **D10 — Open for the plan resolved.** (a) Fixture `category: "chrome"`: the nine hooks fixture maps gain `"mount": "layout"` on their `category: "chrome"` entries (comp-header-main, comp-footer-main, comp-breadcrumb where present); `category`/`source` values are left byte-identical — these fixtures feed mirror/replay tests that read map structure loosely, and correcting `category`/`source` is a different leaf's problem. `positive-component-map.json` (markdown-piping kit fixture) already uses `category: "layout"`. (b) Popup form-name source: `form_name` resolved by `forms/formspark` for the site quote form key `site/quote` (Buffalo `popupForm` wiring posts `?form=site/quote`; the contract names the rule and its source, not the value).

- **D11 — Brief/design conflicts.** None found. The brief's "readers ignore an old `chrome` key" and the design's identical line agree; recordings and 71 fixture compositions keep their `chrome` keys. Dev-build-astro's two `chrome` prose readers are edited per the lock's "dev-build-astro readers (prose mentions only)".

## Read-first paths

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — the one code reader of `composition.chrome` (`mounted` set ~line 470, doc comment `--component-library` block).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `checkBinding`, `buildInventory`, finding `rule` vocabulary (`id-collision`, `unresolved-ref`, `binding-missing`).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `sectionComponent` resolution (inline/matched/imageVariant); `componentIdOf`.
- `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` — `extractCompSections`, `looseIds` semantics for library anchors and member collision ids.
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — fixture runner (`case.json` shape; sorted-stdout comparison).
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/template-anchor-pass/` — the pattern every rewritten case follows.
- `.claude/skills/design-create-compositions/kit/contracts.md` — composition schemas, Chrome Zone Fields, fragment rule.
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`, `SKILL.md` (line ~291), `subroutines/finalize/composition-validator.md` (lines 191, 218, 226, 352), `subroutines/prep/page-planner.md` (line ~110) — `chrome` prose to delete.
- `.claude/skills/design-create-components/kit/contracts.md` — component-map schema (line ~165), `pageComposition` legacy section (line ~424), popup rule home.
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` (Step 7 map ~293, Step 7b ~339), `kit/quickref.md` (~39) — `pageComposition` teaching to delete.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`, `kit/emdash/pattern-emdash-layout.astro` — the two mount surfaces.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (line ~296), `subroutines/phases/page-assembly.md` (line ~251), `kit/README.md` (~90) — composition-`chrome` prose.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — `form_key`/`form_name`/`owner` contract the popup rule cites; `_shared/schemas/forms-config.md`.
- Buffalo verified site (read-only reference): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/website/src/layouts/BaseLayout.astro` — mounts `SiteHeader`, `SiteFooter`, `ActionBar`, `ContactPopup` once; `popupForm` posts `site/quote`.
- `learnings/LESSONS.md` — no live lesson covers this mechanism.

## Interfaces needed

Component-map entry (contract):

```json
"comp-header-main": { "status": "matched", "mount": "layout", ... }
```

New finding line in `check-candidate-bindings.js` (existing `report(page, consumer, rule, target)` helper):

```
<page> <consumer> layout-mounted <component> design-create-compositions
```

## Waves

| Wave | Unit | Owns | Shares | Lands after |
|------|------|------|--------|-------------|
| 1 | U1: contracts sweep (compositions + components docs, fixtures `mount`) | `design-create-compositions/kit/contracts.md`, `subroutines/build/template-composition.md`, `SKILL.md`, `subroutines/finalize/composition-validator.md`, `subroutines/prep/page-planner.md`, `kit/fixtures/composition-rules/*.json`, `design-create-components/kit/contracts.md`, `kit/quickref.md`, `subroutines/phases/whole-skill-default.md`, nine hooks fixture `_component-map.json`/`component-map.json` maps | none | — |
| 1 | U2: dev-build-astro kit + prose | `dev-build-astro/kit/pattern-layout-template.astro`, `kit/emdash/pattern-emdash-layout.astro`, `kit/README.md`, `subroutines/phases/whole-skill-default.md`, `subroutines/phases/page-assembly.md` | none | — |
| 2 | U3: bindings checker + cases | `design-create-compositions/scripts/check-candidate-bindings.js`, `test/action-check-fixtures/cases/template-anchor-*`, `test/action-check-fixtures/cases/layout-mounted-refused/`, `test/action-check-fixtures/cases/layout-id-collision/` | none | U1 (map `mount` field must exist in contract so the checker's new source is taught; U1 fixtures land the `mount` keys the rewritten cases read) |

U3 is a serial unit (code + its own fixtures). U1/U2 share no paths and no test resource; U3 lands second because its rewritten cases and the refusal read the `mount` field U1 teaches and the `mount` keys U1 adds to fixture maps it does not own.

Doc impact (all affected docs, one line each): `design-create-compositions/kit/contracts.md`, `subroutines/build/template-composition.md`, `SKILL.md`, `subroutines/finalize/composition-validator.md`, `subroutines/prep/page-planner.md`, `design-create-components/kit/contracts.md`, `kit/quickref.md`, `subroutines/phases/whole-skill-default.md`, `dev-build-astro/kit/README.md`, `subroutines/phases/whole-skill-default.md`, `subroutines/phases/page-assembly.md` — all in-skill doc surfaces listed under Owned surfaces; no agent docs, no human README.

## Criterion proofs

### C1 — A composition section binding a `mount: "layout"` component is refused, naming section and component (brief criterion 1)

Observation: boundary is the CLI run of `check-candidate-bindings.js` over the `layout-mounted-refused` fixture; before = no rule exists (section binds like any component); after = exit 1 with `home nav layout-mounted comp-header-main design-create-compositions`. Failure caught = #842's per-composition chrome mounting reaching a built page. Command (seconds; rerun on any edit to the checker or the case):

```
akrogon run-check --name c1-layout-refused -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js
```

Red at planning: case committed with `expectFindings` for a rule that does not exist — run shows `findings=[] want ["home nav layout-mounted ..."]`, exit 0 want 1. Condition trace (D2): (a) a bound layout component must be refused — break: the case itself is the red; (b) it names the section — break `consumer` off the finding: `expectFindings` exact match fails; (c) it names the component — same exact match on target; (d) must not fire between — break on `mount` lookup from a non-`"layout"` value (`mount: "block"` unlisted → `layout-mounted-refused` stays clean in the same run's PASS/FAIL lines... covered: another case with `mount` absent/non-layout stays green); (e) atoms/`content_atoms` on the list are untouched — `template-anchor-when-present` keeps its identical findings (atom `comp-block-nav-cta` unmarked), proved inside the same command. Deliberate break recorded: `mount` lookup disabled → `layout-mounted-refused` turns green.

### C2 — `#fragment` to a layout-mounted component's anchor resolves; section/layout-mounted id collision still reported; no `chrome` object (brief criterion 2)

Observation: same boundary; `template-anchor-pass` exits 0 with `#site-nav` bound from `comp-header-main` via `mount: "layout"` only (composition carries no `chrome`); `layout-id-collision` exits 1 with `<member> site-nav id-collision site-nav design-create-compositions` per member. Failure caught = layout-mounted anchors/lost collision after the chrome copy is deleted. Command:

```
akrogon run-check --name c2-anchor-collision -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js
```

Red at planning: `template-anchor-pass` rewritten (no `chrome`, `mount` on header) → old code joins no header inner ids → `unresolved-ref sectionHref=#site-nav` findings, exit 1 want 0; `layout-id-collision` → `findings=[] want [id-collision site-nav ...]`. Condition trace (D3): (a) every `mount: "layout"` entry joins member anchors — break: drop the list membership, `template-anchor-pass` fails as above; (b) collision must still be reported — the new case asserts `id-collision`; (c) the old `chrome` key must be ignored — `template-anchor-pass` carries no `chrome` at all, so any reliance on it is red; (d) conditional sections/atoms keep their rules — `conditional-absent`, `when-present`, `unmounted`, `wrapper-only`, `orphan-member` keep identical expected lines inside the same command. Deliberate break recorded: `mounted` built from `composition.chrome` again → `template-anchor-pass` red.

### C3 — Both kit layout patterns mount every `mount: "layout"` component once; no contract/unit/validator text teaches `chrome` or `pageComposition` (brief criterion 3, model-choice form)

Per standing-design's model-choice line: which pieces are chrome is the components step's recorded choice; the leaf's function checks are that the two pattern files and the edited contracts exist, keep valid frontmatter/markers, and keep every locked text change literal. The reviewing seat reads `dev-build-astro/kit/pattern-layout-template.astro`, `kit/emdash/pattern-emdash-layout.astro`, `design-create-compositions/kit/contracts.md`, `template-composition.md`, `SKILL.md`, `composition-validator.md`, `design-create-components/kit/contracts.md`, `kit/quickref.md`, `subroutines/phases/whole-skill-default.md`, and `dev-build-astro` Phase 3C/page-assembly lines for the mount-once teaching and the absence of per-template `chrome`/`pageComposition`. The run the leaf makes anyway: `bun run framework:verify:cheap` (contracts:verify, skills:scan, sections:scan read these files; `verify-mockup-prefix.js` self-test asserts the kept lifecycle/markup substrings). Unproven: that a real build mounts them — asserted by contract, read by review.

```
akrogon run-check --name c3-cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''
```

### C4 — Components contract states the popup form-name rule with its named source (brief criterion 4, model-choice form)

Same form: the reviewing seat reads the contract line in `design-create-components/kit/contracts.md` stating the contact-popup component posts the site quote form's `form_name` and naming its source (`forms/formspark` `form_name` for `site/quote`; Buffalo-verified). Function check = the contract file exists and parses under `contracts:verify`/`skills:scan` in the same `c3-cheap` run. No test, case or deliberate break holds the chosen wording.

## Kept runs

Recorded at plan.synthesis (all intended red, before product code):

- `check c1-layout-refused: 1 .../implementation/check-c1-layout-refused-1795481758670-3407650.log` — intended red: `layout-mounted-refused` exits 0 with no findings (rule does not exist), `layout-id-collision` reports `unresolved-ref ownHref=#links` instead of `id-collision` (pre-adjustment recording; the case's `ownHref` was repointed at the section's rendered id `#site-nav` so the only residue is the missing collision rule), and every rewritten `template-anchor-*` case reads `sectionHref=#site-nav` as unresolved (`chrome` removed, no `mount` list yet).
- `check c2-anchor-collision: 1 .../implementation/check-c2-anchor-collision-1795481773205-554319.log` — intended red after the `ownHref` fix: `layout-id-collision` exits 0 with `findings=[]` (collision rule source absent), `layout-mounted-refused` exits 0 (refusal absent), `template-anchor-pass` exits 1 `unresolved-ref sectionHref=#site-nav`, `conditional-absent`/`orphan-member`/`unmounted` report extra `sectionHref=#site-nav` unresolved lines. Green cases inside both runs: `routeless-heading`, `single-page-flag`, `missing-library`, `when-present`, `wrapper-only` and all non-template cases — the `mount` additions and `chrome` removals break nothing the old code read.

Test commit on leaf branch: `a70abad44 test: layout-mounted bindings proofs` (8 rewritten template-anchor cases + `layout-mounted-refused` + `layout-id-collision`; `Test-Change` trailer per the trailer rule — existing case files edited).

- `check c1-refusal-break: 1 .../implementation/check-c1-refusal-break-1795481821947-911694.log` — deliberate break (discarded before commit): `layout-mounted-refused` and `template-anchor-pass` maps carrying `mount: "section"` instead of `"layout"`. Same intended red — refusal and anchor join are both unimplemented, so flipping the marker value changes nothing the old code reads; at implement review the same flip distinguishes the new rule's membership test.

## Implementation notes

(none yet)

- 2026-11-24, slot B: Brief criterion 2 names the footer. Add a footer-anchor case to the existing bindings CLI fixture runner, retaining the header and collision cases.
- 2026-11-24, slot B: Brief criterion 3 applies to active framework contracts. Remove the retired chrome zones from the national-brand blueprint's template composition output.
- 2026-11-24, slot B: Restore the five captured map snapshots previously included in D10a. The design's recorded-map rule and standing-design's recorded-output rule preserve the capture bytes.
