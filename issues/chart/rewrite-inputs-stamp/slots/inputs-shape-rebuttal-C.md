# Rebuttal: inputs-shape (Slot C)

Disagreements only against `slots/inputs-shape-merged.md`:

## 1. Q2 option `2b` (every row a root) silently disables a live regression guard on `happy`

- **Evidence**:
  - `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/services.yaml:80` records `has_child_pages: true` (and `new-patients.yaml:61` records `has_child_pages: false`).
  - `.claude/skills/write-content/scripts/map-unit-types.ts:75, 86` computes `has_child_pages` solely from `entry.tree_parent` (`parents.has(routeKey(entry.route))`). With every row a root, `ia-tree.ts:44` omits `tree_parent` everywhere, so `map-unit-types.ts` outputs `has_child_pages: false` for `/services/`.
  - `.claude/hooks/tests/client-voice-spine.test.ts:559-565` gates the canonical child-enumeration assertion behind `if (spec.inputs.has_child_pages === true)`.
- **Consequence if `2b` is taken**: On the next `happy` recapture, Step 3 copies `has_child_pages: false` from Step 4 (`extract-unit-specs.md:756`) into `services.yaml`, silently turning `client-voice-spine.test.ts:559-565` into a dead no-op while the suite stays green. Take `2a`.

## 2. Q3 option `3b` (no test in this leaf) leaves #761 without a regression guard, and `3a` needs an export from `capture-website.ts`

- **Against `3b` — Evidence**:
  - `standing-design.md` (*"A test exists only as the proof of a done-criterion or as the red-first reproduction of a proven bug"*, *"Each done-criterion is proven by the cheapest sufficient test that catches its failure"*).
  - Existing precedent: `.claude/hooks/tests/recording-driver-inputs.test.ts:113-124` (commit `0134cea9dd`) already guards `composition-spine`'s stamped plans with a plain `bun test` calling `map-unit-types.ts`.
  - **Consequence if `3b` is taken**: Nothing in `bun test` catches future prep contract drift on `website/inputs`; the next contract change strands `website/inputs` silently until a leaf burns a paid capture grant. Take `3a`.
- **Gap in `3a` wording — Evidence**:
  - `inputs-shape-merged.md:32` specifies *"reading every case's handoff from `prepHandoff` (no hand-copied case list)"*.
  - `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:114` defines `const PREP_ONLY_CASES = [...]` **without `export`**; only `prepHandoff` (`:355`) is exported.
  - **Consequence if left as written**: Implementing `3a` without exporting the `prepHandoff` case list from `capture-website.ts` forces the test either to violate `standing-design.md` (*"A test never keeps a hand-copied list of another file's entries"*) or to expand `capture-website.ts` exports ad hoc during implementation. Name the export explicitly in `3a` (and include Step 5c positional rewrite-mode invocation `[unit_id ...]` per `extract-unit-specs.md:786, 789`).

## 3. Q4 option `4b` (keep `CONTACT` and `offices[]` on `home`) knowingly stamps invalid contract values into rewritten/new files

- **Evidence**:
  - **`CONTACT` is not a valid IA `TYPE` in the current contract**:
    - `.claude/skills/write-content/scripts/unit-type-rules.ts:41` (`PAGE_TYPES`, asserted by `map-unit-types.test.ts:260-265`) does not contain `CONTACT`.
    - `.claude/skills/arch-create-ia/scripts/ia-plan.ts:94` (`ROLE_TYPES.utility`) allows only `['CUSTOM', 'SECONDARY']`.
    - `.claude/skills/_shared/libraries/wireframe/wireframe.ts:378-408` (`resolveStem`): tested offline — `resolveStem({ route: '/contact/', type: 'CONTACT' }, ...)` **throws** `ROUTE_STEM_MISSING: /contact/: no base stem for type CONTACT; rerun wireframing`, whereas `type: 'SECONDARY'` returns `secondary`.
    - `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/wireframes/wireframes/briefs/secondary-contact.yaml:2` already has `template_type: SECONDARY`, and commit `5a5b8299f` itself (`run-batch-lane-trace.ts:226`) uses `SECONDARY | SECONDARY` for `/contact`.
    - Tested offline with `SECONDARY | SECONDARY` on `/contact/`: `mapEntries` still outputs `unit_id: "contact"`, `unit_type: "core-contact"`, `output_relpath: "core-pages/contact.md"`, `page_title: "Contact"`, `has_child_pages: false`, and `carry-wireframe-briefs.ts` over `happy`'s recorded `contact.yaml` exits `0` with `contact.yaml` **byte-identical** (`true`). So `4b`'s premise that switching to `SECONDARY` changes model-facing spec outputs is false.
  - **`offices[]` on `page_role: home` leaves `officeTypes` empty**:
    - `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts:144-148` reads `officeTypes` **only** from entries with `page_role === 'gbp_landing_page'` (`entry.offices ?? []`); `ia-plan.ts:431-433, 535-544` (`landingOf`, `officeProblems`) uses the same rule.
    - Today `website/inputs/page-plan.yaml:2-13` puts `offices: [{office: summit, office_type: plb}]` on `page_role: home` and only `office: summit` on `page_role: gbp_landing_page`, so `carry-wireframe-briefs.ts` builds an empty `officeTypes` map.
- **Consequence if `4b` is taken**: This leaf is already rewriting both `ia.md` files into `## Page Hierarchy` and authoring a brand-new `website/inputs/rewrite/page-plan.yaml`. Keeping `CONTACT` and misplaced `offices[]` writes known-invalid fields against the signpost *"fix at the point the wrong state is created"*, leaving two traps: any `plan-units.ts`/`resolveStem` or `ROLE_TYPES` check fails on `/contact/`, and any page brief that adds `office: summit` halts Step 5c with `OFFICE_UNKNOWN`. Take `4a`.

## 4. Open question: leaving `ecommerce` and `local`/`sab` stranded inputs unseeded ("recorded only under autopilot")

- **Evidence**:
  - Offline checks confirmed `ecommerce/inputs/` (`ecommercePrepHandoff` at `capture-website.ts:399-432` omits `page_plan_path`; `ia.md` fails `parseIaRows` with `IA_TREE_INVALID`; `meta-mapping.md` parses to `[]`; flat wireframes) and `capture-local.ts` `local`/`sab` inputs (`sab-inputs/ia.md` flat, `meta-mapping.md` parses to `[]`, flat wireframes, `sabPrepHandoff` inherits PLB `page_plan_path`) are stranded on the exact pre-`f5be30184`/pre-`5a5b8299f` defect documented in `learnings/history/2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md`.
- **Consequence if left as "recorded only" with no seed**: The defect disappears into a closed leaf report; the next leaf needing an `ecommerce` or `local` capture will burn its paid grant on the same `PAGE_PLAN_UNSTAMPED` / `ROUTE_STEM_MISSING` wall before rediscovering it. File a follow-up seed for `ecommerce` + `local`/`sab` inputs (and an all-drivers check once migrated).
