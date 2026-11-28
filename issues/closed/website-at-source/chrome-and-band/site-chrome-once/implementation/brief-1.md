# Brief U1: contracts sweep — compositions + components docs and fixture `mount` keys

## 1. Goal

Land the prose half of leaf `site-chrome-once` (plan decisions D5, D6, D10a): the composition `chrome` object and the legacy `pageComposition` key stop being taught anywhere in the two design skills' contract/kit docs; the component map gains the `mount: "layout"` marker contract; the popup form-name rule lands; kit and hooks fixture maps carry `"mount": "layout"` on their chrome entries.

## 2. Numbered acceptance criteria

1. `design-create-compositions` teaches no `chrome` key: no `chrome` in its template schema example, required-fields list, or Chrome Zone Fields subsection; the fragment-rule sentence names "the component map's `mount: "layout"` components" instead of "non-null `chrome` components".
2. `template-composition.md` keeps Steps numbered as-is: the "Step 2: Define Chrome Zones" block is deleted (later steps keep their numbers 3–5), `chrome` is gone from both JSON examples and the validation checklist.
3. `SKILL.md` template example loses `chrome`; Purpose says "defines the content area structure" (no "chrome zones" wording).
4. `composition-validator.md`: "non-chrome content sections" reads "content sections"; Gate 5 item 8 and Gate 6 item 1 are deleted (item 2 keeps its place; renumber surviving numbered list items inside Gate 6 to stay sequential); the long paragraph after Gate 12/13 list says mounted anchors come from "the component map's `mount: "layout"` components" where it now says "chrome components".
5. `page-planner.md` template row says "shared content area" (no "chrome").
6. `design-create-components/kit/contracts.md`: the `_component-map.json` schema example and Field Definitions gain `mount` (string, optional — `"layout"` marks a component the kit layout mounts once on every page); a "Layout Mount Contract" line states the rule and its consumers; the popup contract line is present; every `pageComposition` trace is gone (schema example key, field row, the `### Page Composition Schema (`pageComposition`) -- Legacy` section, the optional-fields note entry).
7. `quickref.md` has no `pageComposition` bullet; `whole-skill-default.md` (components) has no Step 7b and no `pageComposition` mention; a teaching line beside Step 7's emitted map notes the map may carry `mount` on marked entries.
8. The 3 `composition-rules` kit fixtures (`positive.json`, `geo-surface-multiple-negative.json`, `pages-required-negative.json`) no longer carry a `chrome` key; every `category: "chrome"` entry in the 9 hooks fixture `_component-map.json`/`component-map.json` files gains `"mount": "layout"` while `category`/`source` stay byte-identical.

## 3. Read-first list

- `.claude/skills/design-create-compositions/kit/contracts.md` (schema ~line 95, required fields ~180, Chrome Zone Fields, fragment rule ~267)
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` (Step 2 ~76, examples ~81 and ~204, checklist ~267)
- `.claude/skills/design-create-compositions/SKILL.md` (~154, ~291)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (~191, ~218, ~226, ~352)
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (~110)
- `.claude/skills/design-create-components/kit/contracts.md` (map schema ~155, field table ~195, note ~339, legacy section ~424)
- `.claude/skills/design-create-components/kit/quickref.md` (~39)
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` (Step 7 map ~293, Step 7b ~337–368)
- `.claude/skills/_shared/subroutines/forms/formspark.md` — the popup rule's named source
- `.claude/hooks/tests/fixtures/` — grep `"category": *"chrome"` for the 9 maps
- The plan file itself is not in your worktree; this brief carries its scope.
- `ponytail.md` in the implement-issue skill folder — lazy-senior mode.

## 4. Change list and needed interfaces

Owned paths (all relative to the worktree):

- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
- `.claude/skills/design-create-compositions/SKILL.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/positive.json`
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/geo-surface-multiple-negative.json`
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/pages-required-negative.json`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/kit/quickref.md`
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`
- The 9 hooks fixture maps (find with `grep -rln '"category": *"chrome"' .claude/hooks/tests/fixtures/`):
  - `composition-spine/family/component-library/_component-map.json`
  - `composition-spine/live/component-library/_component-map.json` (3 chrome entries incl. `comp-breadcrumb`)
  - `declared-surfaces/family/component-library/_component-map.json`
  - `declared-surfaces/recordings/composer/inputs/_component-map.json`
  - `declared-surfaces/recordings/composer/output/component-library/_component-map.json`
  - `finished-site-review/recordings/review-acceptable/inputs/design/component-map/_component-map.json`
  - `finished-site-review/recordings/review-unacceptable/inputs/design/component-map/_component-map.json`
  - `image-slot-assignment/pack/component-library/_component-map.json`
  - `image-slot-assignment/recordings/repair/inputs/component-map.json`

Chunks that must land first: none — wave 1 unit, worktree created at lane HEAD `a70abad440` (commit A created your worktree at).

Shared test resource: none. Consumed output: none.

Interface added (the whole leaf depends on this shape):

```json
"comp-header-main": { "astroComponent": "chrome/HeaderMain.astro", "status": "matched", "source": "chrome", "category": "chrome", "mount": "layout" }
```

Concrete edits (each replaces existing text; keep surrounding prose byte-identical):

A. `design-create-compositions/kit/contracts.md`:
   - Delete the `"chrome": { ... },` block (4-zone object) from the template-composition JSON example.
   - Delete the `` `chrome`: Chrome zone component assignments `` required-field line.
   - Delete the whole `### Chrome Zone Fields` subsection (`header`, `footer`, `sidebar`, `breadcrumbs` rows).
   - In the Fragment rule sentence (~line 267), replace "non-null `chrome` components" with "the component map's `mount: "layout"` components".
B. `subroutines/build/template-composition.md`:
   - Purpose line (~40): "Defines shared chrome zones and content area structure" → "Defines the content area structure all pages of that type will use".
   - Delete the `#### Step 2: Define Chrome Zones` block entirely (heading through its bullet list, ending before `#### Step 3:`). Do NOT renumber later steps.
   - Delete the `"chrome": {...}` block from the Step-5 output JSON example (~204).
   - Checklist: delete the `Chrome zones reference valid components` line.
C. `SKILL.md`: Purpose sentence (~154) drop "chrome zones" wording so template composition defines "the content area structure"; delete the `"chrome": {...}` block from the example (~291).
D. `composition-validator.md`: line ~191 "all non-chrome content sections" → "all content sections"; delete Gate 5 item 8 ("Verify chrome zone header components in template compositions can render the navigation structure"); Gate 6 — delete item 1 ("Chrome components (header, footer) should be consistent...") and renumber the remaining item ("Image assignments...") to 1; in the paragraph after Gate 12/13 (~352), "the inner ids of the components that member mounts — chrome components, active-section components..." → "...the component map's `mount: "layout"` components, active-section components...".
E. `page-planner.md` (~110): "Template composition — shared chrome + content area" → "Template composition — shared content area".
F. `design-create-components/kit/contracts.md`:
   - In the `_component-map.json` schema example: delete `"pageComposition": { ... }` block from the top-level JSON (the `"components"` object is the only top-level key shown).
   - Field Definitions table: delete the `pageComposition` row; add `| mount | string | No | `"layout"` marks a component the kit layout mounts once on every page — the site-wide chrome the components step marks from the mockup: header, footer, mobile nav, action bar, contact popup |`.
   - After the field table add a `### Layout Mount Contract` (or extend the field entry with a following paragraph) stating: `mount: "layout"` entries are mounted exactly once by the dev-build-astro kit layout on every page (template and CUSTOM alike); its consumers are `design-create-compositions/scripts/check-candidate-bindings.js` (fragment anchors, id-collision, and refusal of a section binding a layout-mounted component) and the dev-build-astro kit layout patterns.
   - Add the popup contract line: "A contact popup component, when the mockup has one, posts the site quote form's `form_name` — the `form_name` the `forms/formspark` subroutine resolves for `form_key site/quote` (provision receipt `/.spec/shared/business/integrations/formspark.yaml`), verified on Buffalo Exterminators."
   - Delete the `### Page Composition Schema (`pageComposition`) -- Legacy` section (heading through its field tables and Eligibility paragraph, ending before `## Naming Convention`).
   - In the Note at ~339, remove `pageComposition` from the optional-fields list.
G. `design-create-components/kit/quickref.md` (~39): delete the `**Page composition specs:**` bullet entirely.
H. `design-create-components/subroutines/phases/whole-skill-default.md`: delete `### Step 7b: Build Page Composition Specs` (heading through its note, JSON example and bullet rules, ending before `### Step 8`); beside Step 7's emitted-map example (~293) add one teaching line: marked chrome entries may carry `"mount": "layout"` (the layout-mount contract in contracts.md).
I. Fixtures: in the 3 `composition-rules` JSONs delete the top-level `"chrome": {...}` member inside the template/composition object (keep every other key byte-identical). In each of the 9 hooks fixture maps, add `"mount": "layout"` to each object whose `"category"` is `"chrome"`, keeping field order sensible (after `"category"`), valid JSON, and every other key byte-identical.

## 5. Do-not, reasons and exceptions

- Do NOT touch `test/action-check-fixtures/` (U3 owns it), `check-candidate-bindings.js` (U3), or any `dev-build-astro` file (U2) — parallel units own them.
- Do NOT touch the 71 other hooks fixture compositions that keep `chrome` keys — recorded compositions stay as recorded (plan lock).
- Do NOT delete or renumber unaffected sections, gates, or steps — the validator's gate numbering and the subroutine's step numbering are locked to their current values.
- Do NOT add `mount` to non-chrome entries, change `category`/`source` values, or reformat JSON — mirror/replay fixtures are consumed loosely and unrelated leaf problems are out of scope.
- Do NOT rename `pageComposition` in code surfaces outside your file list — sibling leaf `section-root-owns-band` owns `consumes_shape` and adjacent concerns.
- Return a mismatch with evidence instead of changing scope or an interface (e.g., if a gate/step number also covers something else, or a `chrome` mention has a live code meaning); the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base, use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft a70abad440` and make the unit's returned commit once, so A's cherry-pick carries all work.
- You write and edit no test beyond the fixture data edits above; a planned test that is wrong or red returns a mismatch, never a test fix.

Restated: every exclusion above stands because the leaf partitions owned surfaces across three units and locks fixture/gate numbering; the only exception is a revised brief from A.

## 6. Ordered steps

1. Edit `design-create-compositions` docs (A–E): read each region, apply the deletions/replacements; acceptance criteria 1–5.
2. Edit `design-create-components` docs (F–H); criteria 6–7.
3. Edit the 12 fixture files (I); criterion 8. Validate all JSON: `node -e 'for (const f of process.argv.slice(1)) JSON.parse(require("fs").readFileSync(f,"utf8"))' <files>`.
4. Verify no `chrome`/`pageComposition` residue: `grep -rn 'chrome\|pageComposition' .claude/skills/design-create-compositions/kit/ .claude/skills/design-create-compositions/subroutines/ .claude/skills/design-create-compositions/SKILL.md .claude/skills/design-create-components/kit/ .claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — remaining hits must each be justified (e.g., filename `component-map/_component-map.json` paths, `category: "chrome"` fixture values, `chrome/` component paths, or explicitly-unrelated meanings like the emdash `SiteChrome` type). List each remaining hit and its justification in your report.
5. Commit once: `feat: drop composition chrome and pageComposition, teach mount:"layout"` with `Test-Change:` trailers for each of the 12 edited fixture files (`Test-Change: .claude/hooks/tests/fixtures/<path> site-chrome-once: category:"chrome" entries gain mount:"layout" per D10a` / `Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/<file> site-chrome-once: chrome object deleted from teaching fixtures per D5`).

Advisory size: ~23 files, ~90 turns. Clearly beyond → mismatch with evidence.

## 7. Commands

- JSON validity check (step 3 above) and residue grep (step 4).
- The fixture runner is U3's; your targeted check is the JSON parse + grep above. Run no other test command; A runs `akrogon verify` and the criterion proofs.

Keep output for non-exempt commands through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 8 acceptance criteria met; JSON parses; residue grep holds only justified hits; one commit on your worktree HEAD carrying the required `Test-Change:` trailers. Report the commit ID, the residue grep result, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
