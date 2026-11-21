# Territory Map: rewrite-inputs-stamp (Slot C)

Date: 2026-11-20
Seat: Slot C (independent consultant to Slot A, `t1xr`)
Scope: Bring `website/inputs` (shared `page-plan.yaml`, `ia/ia.md`, `rewrite/ia/ia.md`, `rewrite/meta-mapping.md`, and rewrite wireframe coverage) to the stamped page-plan contract from `5a5b8299f` so `capture-website.ts --case rewrite` (and `happy`/`neutral`/`no-voc-approved`) pass prep without a paid run inside this leaf.

---

## Executive summary (key discoveries beyond #761)

Running the current prep validators offline against the committed inputs surfaced **three critical facts not in #761**:

1. **B5 (unlisted Step 2.6 / Step 5c blocker in `website/inputs/wireframes/`)**: `prepHandoff('rewrite')` (`capture-website.ts:361`) uses the shared `website/inputs/wireframes`, whose `wireframes/briefs/service.yaml:3-4` lists **only** `/services/sports-injury/`. Running `readWireframes` + `joinRoute` offline fails `ROUTE_STEM_MISSING` on both `/services/pelvic-floor/` and `/services/post-surgical-rehab/`. Fixing only B1–B4 will cause `repeats-move-to-verify`'s next paid run under N8 to halt at Step 2.6 / Step 5c instead of Step 4.
2. **B4b (`rewrite/meta-mapping.md` header mismatch)**: `meta-mapping.js:99-102` only recognizes a Quick Reference Table whose header contains `| page url |`, `| title tag |`, and `| meta description |`. Because `rewrite/meta-mapping.md:13` uses `| Route | SEO Title | ...`, `parseMetaMapping` returns an empty Map (`[]`). Adding an `H1` column alone without fixing the header names still halts Step 5c with `H1_MISSING /`.
3. **Hidden test breakage on `website/inputs/ia/ia.md`**: `.claude/hooks/tests/map-unit-types.test.ts:294-295` reads `website/inputs/ia/ia.md` and extracts flat list rows with `.filter(line => line.startsWith('- '))`. Converting `website/inputs/ia/ia.md` from `## Page Inventory` to `## Page Hierarchy` breaks that test unless it is updated in the same leaf.

---

## Direct answers to brief questions (with evidence)

### 1. Do `happy`, `refine`, and `repair` halt today at Step 4? Which of B1–B4 (and B5) are real?

#### Case-by-case status in `capture-website.ts` (and coupled `capture-local.ts`)

| Case | Runs `write-content prep`? | Halts at Step 4 today? | Evidence |
|---|---|---|---|
| `happy` | Yes (`capture-website.ts:588`) | **Yes** (`PAGE_PLAN_UNSTAMPED`) | `prepHandoff('happy')` (`:355-394`) passes `website/inputs/page-plan.yaml`; `map-unit-types.ts` exits `1`. |
| `neutral`, `no-voc-approved` | Yes (`capture-website.ts:614-617`) | **Yes** (`PAGE_PLAN_UNSTAMPED`) | Same `prepHandoff(caseName)` and `page_plan_path`. |
| `stop`, `no-voc` | Yes (`:614-617`) | **No (halts earlier)** | `stop` halts at Step 0 (`MISSING_VOICE_SOURCE`, `extract-unit-specs.md:122`); `no-voc` halts at Step 0b (`NO_CUSTOMER_WORDS`, `:142`), before Step 4. |
| `refine` | **No** (`:291-292, 619-644`) | **No** | Seeds from recorded `happy` workspace (`restoreWorkspace`); runs `design-create-mockup` (`mockup-refine`) and `write-content` (`apply-change`), never `extract-unit-specs` or `page-plan.yaml`. Only transitively affected if `happy` is re-recorded (`website/README.md`). |
| `repair` | **No** (`:291, 293, 646-674`) | **No** | Restores recorded `happy` + `refine`; runs `gate-repairs`, `batch-lane repair`, and `write-batch` slot dispatch, never `prep`. |
| `rewrite` | Yes, twice (`:831`, `:853`) | **Yes** (`PAGE_PLAN_UNSTAMPED`, then B2/B4/B5) | `prepHandoff('rewrite')` (`:355-394`) and `rewritePrepHandoff` (`:435-453`) pass shared `page-plan.yaml` + `rewrite/{ia,meta-mapping}` + shared `wireframes/`. |
| `ecommerce` (adjacent) | Yes (`:1027`) | **Yes** (`validate-handoff` / `PLAN_MISSING` + flat wireframes) | `ecommercePrepHandoff()` (`:399-432`) omits `page_plan_path`; `ecommerce/inputs/ia/ia.md` uses `## Page Inventory`; `ecommerce/inputs/meta-mapping.md` parses to `[]`; `ecommerce/inputs/wireframes/` are flat `.md`. |
| `capture-local.ts` `local` & `sab` (adjacent) | Yes (`capture-local.ts:398, 402, 563`) | **Yes** | Both `localPrepHandoff()` (`:287-295`) and `sabPrepHandoff()` (`:297-311`) inherit `prepHandoff('rewrite')` (and both still use pre-D14 flat wireframes). |

#### Offline verification of B1–B4 (+ B5) against current scripts

Command outputs run free and offline on `HEAD`:

- **B1 — REAL (`map-unit-types.ts` Step 4 and `carry-wireframe-briefs.ts` Step 5c)**:
  - Command: `bun .claude/skills/write-content/scripts/map-unit-types.ts .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/page-plan.yaml LOCAL`
  - Output (exit `1`): `map-unit-types: PAGE_PLAN_UNSTAMPED: .../website/inputs/page-plan.yaml: / has no name; run arch-create-ia/scripts/stamp-page-plan.ts`
  - `website/inputs/page-plan.yaml` (lines 1-19) has zero `name`, `type`, `page_type`, or `keyword` keys. `readStampedPlan` (`ia-plan.ts:136-145`) is called by both `map-unit-types.ts:104` and `carry-wireframe-briefs.ts:135`.
- **B2 — REAL (wrong route inventory for `rewrite`)**:
  - `website/inputs/page-plan.yaml:1-19` holds the 6 `happy` routes (`/`, `/services/sports-injury/`, `/locations/summit/`, `/services/`, `/new-patients/`, `/contact/`).
  - `website/inputs/rewrite/ia/ia.md:17-22` and `website/inputs/rewrite/site/manifest.yaml:8-79` require `/`, `/services/sports-injury/`, `/services/pelvic-floor/`, `/services/post-surgical-rehab/`, `/locations/summit/`, `/contact/`.
  - Since `5a5b8299f`, `map-unit-types.ts` derives the unit list solely from `page_plan_path`. Feeding `happy`'s plan to `rewrite` omits `/services/pelvic-floor/` and `/services/post-surgical-rehab/`, breaking `runRewrite` at `PLANT_SOURCE_ROUTE = '/services/pelvic-floor/'` (`capture-website.ts:870`) and extraction manifest alignment (`rewrite/site/manifest.yaml:33-58`).
- **B3 — REAL, with two nuances**:
  - Calling `parseIaRows` (`ia-tree.ts:15-18`) offline fails on **both** IA files:
    - `website/inputs/ia/ia.md` → `IA_TREE_INVALID: ia.md holds a flat ## Page Inventory list, which is refused`
    - `website/inputs/rewrite/ia/ia.md` → `IA_TREE_INVALID: ia.md holds a flat ## Page Inventory list, which is refused`
  - *Nuance 1*: Prep itself does not run `stamp-page-plan.ts` or `parseIaRows`; it reads the stamped `page-plan.yaml`. However, `## Page Hierarchy` is required so `page-plan.yaml` is genuinely produced/verified by `stampPlan` (`stamp-page-plan.ts:27`) rather than hand-fabricated, and so Step 1 (`extract-unit-specs.md:160-169`) sees a valid IA tree.
  - *Nuance 2*: `stamp-page-plan.ts` CLI (`stamp-page-plan.ts:49-54`) requires `--phrases <phrases.yaml>`, and `website/inputs/` has no `phrases.yaml`. Because none of Hollow Brook's routes have `page_role: geo_area | geo_service` (`BORROWING_ROLES`, `ia-plan.ts:103`), calling the exported `stampPlan(iaText, plan, [])` (same pattern as `.claude/hooks/tests/harness/stamped-plan.ts:9` and `.claude/workflow/scripts/run-batch-lane-trace.ts:257`) stamps cleanly with `offices = []`.
- **B4 — REAL, plus B4b (table header format)**:
  - Calling `parseMetaMapping` (`meta-mapping.js:96-108`) offline:
    - `website/inputs/meta-mapping.md` → **OK**, parses all 6 happy routes with non-empty `h1`.
    - `website/inputs/rewrite/meta-mapping.md` → **`[]` (empty Map)** — not only does it lack an `H1` column (B4), its header (`| Route | SEO Title | Meta Description | ...`, line 13) fails the quick-reference header check (`| page url |` + `| title tag |` + `| meta description |` at `meta-mapping.js:99-102`). Step 5c (`carry-wireframe-briefs.ts:59-60`) will halt `H1_MISSING` on `/` unless both the column names and the `H1` column are updated to match `website/inputs/meta-mapping.md:13-22`.
- **B5 — REAL (unreported in #761; blocks Step 2.6 and Step 5c for `rewrite`)**:
  - Calling `readWireframes` + `joinRoute` (`wireframe.ts:315-369`) on `website/inputs/wireframes`:
    - `/`, `/services/sports-injury/`, `/locations/summit/`, `/services/`, `/new-patients/`, `/contact/` → **OK** (`home`, `service`, `location`, `services`, `new-patients`, `secondary-contact`).
    - `/services/pelvic-floor/` → **`ERR ROUTE_STEM_MISSING: /services/pelvic-floor/: no stem brief lists the route; rerun wireframing`**
    - `/services/post-surgical-rehab/` → **`ERR ROUTE_STEM_MISSING: /services/post-surgical-rehab/: no stem brief lists the route; rerun wireframing`**
  - Note: the `service` stem's 5 section ids (`hero`, `service-intro`, `what-to-expect`, `faq`, `cta` in `wireframes/wireframes/service.md`) and the other 3 rewrite stems (`home`, `location`, `secondary-contact`) already match `rewrite/extraction/composition-maps/{templates/services,templates/locations,custom/homepage,custom/contact}.json` section-for-section.

---

### 2. Smallest change for `rewrite` (and `website/inputs`) + zero-paid-call proof

#### Smallest change (honoring the operator lock on shared `page-plan.yaml` + `rewrite/*`)

1. **`website/inputs/ia/ia.md`**: replace `## Page Inventory` with a `## Page Hierarchy` tree nesting `/services/sports-injury/` under `/services/` (preserving `has_child_pages: true` on `/services/` and `false` on `/new-patients/`, matching `website/happy/artifacts/.../unit-specs/{services,new-patients}.yaml` and `client-voice-spine.test.ts:559-565`). Use `SECONDARY | SECONDARY` on `/contact/` (see Fork 5).
2. **`website/inputs/page-plan.yaml`**: stamp from `website/inputs/ia/ia.md` using `stampPlan(iaText, rawPlan, [])`.
3. **`website/inputs/rewrite/ia/ia.md`**: replace `## Page Inventory` with a `## Page Hierarchy` tree for the 6 rewrite routes (all 5 non-home routes direct children of `/`, since rewrite has no `/services/` hub). Use `SECONDARY | SECONDARY` on `/contact/`.
4. **`website/inputs/rewrite/page-plan.yaml`** (new): the 6 rewrite routes (`/` home, `/services/sports-injury/`, `/services/pelvic-floor/`, `/services/post-surgical-rehab/` service, `/locations/summit/` gbp_landing_page, `/contact/` utility), stamped via `stampPlan` from `website/inputs/rewrite/ia/ia.md`.
5. **`website/inputs/rewrite/meta-mapping.md`**: switch to `## Quick Reference Table` with `| Page URL | Title Tag | Meta Description | H1 | Primary Keyword | Secondary Keywords |`, reusing the 4 shared H1s from `website/inputs/meta-mapping.md:17-22` and adding H1s for `/services/pelvic-floor/` and `/services/post-surgical-rehab/`.
6. **`website/inputs/wireframes/`** (B5): add `/services/pelvic-floor/` and `/services/post-surgical-rehab/` to `wireframes/briefs/service.yaml` and `_section-source-map/service.yaml`, plus per-route page briefs `wireframes/briefs/service/services/{pelvic-floor,post-surgical-rehab}.yaml` (and generalize `service.yaml`'s `service-intro` ref away from `sports-injury.md` — see Forks 2–3).
7. **`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:363`**: change `page_plan_path: abs(INPUTS_REL) + '/page-plan.yaml'` to `page_plan_path: abs(iaRoot) + '/page-plan.yaml'` (same `iaRoot` variable already used on `:360` and `:362`). `rewritePrepHandoff` (`:435-453`) spreads `prepHandoff('rewrite').inputs`, so both `prep` and `rewrite-prep` get the new path automatically.
8. **`.claude/hooks/tests/map-unit-types.test.ts:293-303`**: update the test to read `website/inputs/ia/ia.md` directly (now that it is a `## Page Hierarchy` tree) instead of `.filter(line => line.startsWith('- '))`.

#### Zero-paid-call proof (every step free and offline)

1. **Stamp round-trip (`stampPlan` + `parseIaRows`)**: for both `happy` and `rewrite`, `parseIaRows(ia.md)` succeeds and `toYaml(stampPlan(iaText, unstampedPlan, []))` equals the committed `page-plan.yaml` byte-for-byte (same contract as `page-identity.test.ts:125-130`).
2. **Step 4 real CLI (`map-unit-types.ts`)**: run `bun .claude/skills/write-content/scripts/map-unit-types.ts <plan> LOCAL` on both plans derived from `prepHandoff('happy')` and `prepHandoff('rewrite')`:
   - `happy`: exit `0`; emits exact 6 units (`homepage`, `sports-injury`, `summit`, `services` with `has_child_pages: true`, `new-patients` with `has_child_pages: false`, `contact`) matching `happy/artifacts/.../manifest.yaml`.
   - `rewrite`: exit `0`; emits exact 6 units (`homepage`, `sports-injury`, `pelvic-floor`, `post-surgical-rehab`, `summit`, `contact`) whose `output_relpath` values match every `spec_path` in `website/inputs/rewrite/site/manifest.yaml`.
3. **Step 2.6 + Step 5c real CLI (`read-wireframes.ts` + `carry-wireframe-briefs.ts`)**: materialize minimal specs from `map-unit-types.ts` stdout in a temp dir and run real `carry-wireframe-briefs.ts` with each case's `wireframes_path`, `meta_mapping_path`, and `page_plan_path` — both in create mode (all 6 specs) and in rewrite mode (positional `sports-injury summit` args, matching `extract-unit-specs.md:786-789`). Assert exit `0`, non-empty `inputs.seo.h1`, and exact `inputs.sections` matching the rewrite `composition-maps/*.json` `content_source`/`content_mapping` lists!
4. **Handoff & VOC checks**: run real `validate-handoff.ts write-content` on serialized `prepHandoff('happy')` and `prepHandoff('rewrite')` in a temp tree seeded from `website/inputs`, plus `check-voc-research.ts` on `RESEARCH_SOURCE` (already exits `0` / `usable`).
5. **Existing replay & typecheck suites**: `bun test --isolate ./.claude/hooks/tests/{client-voice-spine,website-rewrite,website-writer-voice,map-unit-types,page-identity,recording-driver-inputs}.test.ts` and `bun run hooks:typecheck` all pass with zero recording edits.
6. **Stated unproven boundary**: No `claude -p` model session runs in this leaf; the first real model run of `prep` + `rewrite-prep` is `repeats-move-to-verify`'s granted `capture-website.ts --case rewrite` (grant N8) after this leaf merges.

---

### 3. Shared `page-plan.yaml` vs rewrite-specific `page-plan.yaml`, and impact on `happy`/`refine`/`repair` recordings & replay tests

- **A single `page-plan.yaml` cannot serve both `happy` and `rewrite`.** They intentionally have different 6-page inventories:
  - `happy` tests custom pages (`/services/` hub + `/new-patients/` childless custom page) and asserts `units.map(u => u.unit_id).sort()` equals `['contact', 'homepage', 'new-patients', 'services', 'sports-injury', 'summit']` (`client-voice-spine.test.ts:1137`).
  - `rewrite` tests 3 service pages (`sports-injury`, `pelvic-floor`, `post-surgical-rehab`) so 2 pages rewrite, 4 stay untouched (`website-rewrite.test.ts:221, 302, 324`), and a repeat is planted from untouched `/services/pelvic-floor/` into rewritten `/services/sports-injury/` (`capture-website.ts:163-164, 870-871`).
  - Merging into an 8-route plan breaks both cases' 6-unit expectations; replacing shared with rewrite's routes breaks `happy`'s `meta-mapping.md` and custom-page tests.
- **Therefore: BOTH must exist and be stamped** — stamp `website/inputs/page-plan.yaml` for the 6 `happy` routes AND add stamped `website/inputs/rewrite/page-plan.yaml` for the 6 `rewrite` routes, mirroring how `rewrite/` already owns its own `ia/ia.md` and `meta-mapping.md`.
- **Effect on recorded `happy`, `refine`, `repair` recordings and replay tests**:
  - **Zero impact on any recording** (none are modified or re-recorded; honors signpost `recordings, never hand-patched`).
  - **Zero impact on `client-voice-spine.test.ts`, `website-writer-voice.test.ts`, or `website-rewrite.test.ts`**: inspected every reference to `website/inputs` in `.claude/hooks/tests/*.test.ts`:
    - `client-voice-spine.test.ts:1090, 1263, 1276, 1309` reads only `writer-objective.md`, `rewrite/saved-source`, `rewrite/objective.md`, and `rewrite/site` from `website/inputs/`.
    - `website-writer-voice.test.ts:104` reads only `inputs/refine/annotations.json`.
    - `website-rewrite.test.ts:186, 200, 202, 209` reads only `writer-objective.md`, `rewrite/objective.md`, and `rewrite/saved-source`.
  - **One non-replay unit test IS affected**: `map-unit-types.test.ts:294-295` reads `website/inputs/ia/ia.md` and assumes flat `- ` list syntax. Updating that test is a 2-line fix in this leaf.

---

### 4. The lesson's cross-case committed-inputs check: this leaf, separate leaf, or out of route?

Under `standing-design.md` and `signposts.md` `## Taken`:
- Signpost: *"no new script gate unless a decision names it or it checks text with one right answer"* and *"one leaf per independently checkable outcome"*.
- Standing design: *"A test exists only as the proof of a done-criterion or as the red-first reproduction of a proven bug"*, *"A script decides only what has one right answer"*, *"A test never keeps a hand-copied list of another file's entries... it reads that source"*, and *"No leaf builds or extends machinery to prove its own product"*.
- Existing precedent: commit `0134cea9dd` (2026-11-19) added a plain `bun test` in `.claude/hooks/tests/recording-driver-inputs.test.ts:113-124` running `map-unit-types.ts` on `composition-spine`'s live and family `page-plan.yaml` files — NOT a new hook or gate script.

This splits cleanly into **two distinct pieces**:

1. **A `bun test` validating THIS leaf's `website/inputs` prep cases (`happy` + `rewrite`, derived from `prepHandoff`) against `stampPlan`, `map-unit-types.ts`, and `carry-wireframe-briefs.ts`**:
   - **Verdict: IN THIS LEAF as a done-criterion.**
   - *Why*: It is not a new script gate or machinery; it is the exact cheapest sufficient proof of this leaf's done-criteria with zero paid calls, and the red-first regression test for #761 (one-right-answer mechanical contract). Reading paths from `prepHandoff('happy')` and `prepHandoff('rewrite')` avoids a hand-copied file list.
2. **A repo-wide check covering EVERY capture case's committed inputs (`ecommerce`, `capture-local.ts` `local`/`sab`, `ia-spine`, `schema-spine`, etc.)**:
   - **Verdict: SEPARATE LEAF (and a plain `bun test`, NOT a new script gate).**
   - *Why*: Offline checks above proved that `ecommerce/inputs/` (missing `page-plan.yaml`, flat `ia.md`, empty `parseMetaMapping`, flat wireframes) and `local/{inputs,sab-inputs}/` (flat wireframes, flat `sab-inputs/ia.md`, empty `sab-inputs/meta-mapping.md`, SAB inheriting PLB page plan) are currently stranded on pre-`f5be30184` / pre-`5a5b8299f` layouts. Making "every capture case passes prep validators" a done-criterion of `rewrite-inputs-stamp` would force migrating `ecommerce` and `local`/`sab` fixtures inside this leaf, breaking *"one leaf per independently checkable outcome"*, exceeding the operator's scoped decision, and delaying `repeats-move-to-verify` needlessly.

---

## Material forks

### Fork 1: Page plan layout — shared only, rewrite-only, or both stamped?
- **Question**: How should `page-plan.yaml` serve `happy`/`neutral`/`no-voc-approved` and `rewrite`?
- **Options**:
  - **1a. Stamp shared `website/inputs/page-plan.yaml` (6 `happy` routes, from `website/inputs/ia/ia.md`) AND add stamped `website/inputs/rewrite/page-plan.yaml` (6 `rewrite` routes, from `rewrite/ia/ia.md`), wiring `prepHandoff` to `abs(iaRoot) + '/page-plan.yaml'`.**
  - **1b.** Add only `website/inputs/rewrite/page-plan.yaml` and leave shared `website/inputs/page-plan.yaml` and `website/inputs/ia/ia.md` unstamped.
  - **1c.** Put all 8 routes (or only rewrite's 6 routes) into the single shared `website/inputs/page-plan.yaml`.
- **C's pick**: **1a.** 1c is mechanically broken (incompatible 6-unit inventories). 1b violates the operator decision ("shared page-plan.yaml, rewrite/ia, rewrite/meta-mapping.md") and leaves `happy`/`neutral`/`no-voc-approved` broken at Step 4.

### Fork 2: Wireframe ownership for B5 (`pelvic-floor` and `post-surgical-rehab`)
- **Question**: How should `rewrite`'s two extra service routes pass `readWireframes` / `joinRoute` in Step 2.6 and Step 5c?
- **Options**:
  - **2a. Extend shared `website/inputs/wireframes/`**: add `/services/pelvic-floor/` and `/services/post-surgical-rehab/` to `wireframes/briefs/service.yaml:routes` and `_section-source-map/service.yaml:routes`, and add route page briefs `wireframes/briefs/service/services/{pelvic-floor,post-surgical-rehab}.yaml`. Keep `prepHandoff`'s `wireframes_path` shared (`abs(INPUTS_REL) + '/wireframes'`).
  - **2b. Create a separate `website/inputs/rewrite/wireframes/`** directory containing only rewrite's 4 stems (`home`, `service` with all 3 service routes, `location`, `secondary-contact`), and point `prepHandoff('rewrite')` `wireframes_path` to `abs(iaRoot) + '/wireframes'`.
- **Trade-off**:
  - Verified in `wireframe.ts:309, 352-369` and `carry-wireframe-briefs.ts:150-156`: extra routes in `service.yaml:routes` do **not** affect `happy` (`carry-wireframe-briefs.ts` only joins routes present in `--specs`, and `read-wireframes.ts --route` only joins the requested route). So **2a** adds ~2 small YAML files + 4 lines and avoids duplicating 13 shared wireframe files (`home`, `location`, `secondary-contact`, `overrides.yaml`, sidecars).
  - Risk of 2a: if any future wireframe validator checks `service.yaml:routes ⊆ page-plan.yaml:routes`, `happy`'s 6-route plan wouldn't contain `pelvic-floor`/`post-surgical-rehab`. Today neither `readWireframes` nor `carry-wireframe-briefs.ts` checks that (`carry-wireframe-briefs.ts` checks `spec.route ∈ wireframes`, not `wireframes ⊆ plan`), while `arch-create-wireframe` scripts are not run by `capture-website.ts`.
- **C's pick**: **2a** (smallest diff, zero duplication, passes all prep validators cleanly), noting the 2b alternative cleanly if the chart prefers strict `wireframes.routes == page-plan.routes` parity per case.

### Fork 3: Service-intro brief content for `pelvic-floor` and `post-surgical-rehab`
- **Question**: If `pelvic-floor` and `post-surgical-rehab` share the `service` stem (`wireframes/briefs/service.yaml`), how should their `service-intro` brief avoid citing `services/sports-injury.md`?
- **Options**:
  - **3a. Add per-route page briefs** `briefs/service/services/pelvic-floor.yaml` and `briefs/service/services/post-surgical-rehab.yaml` (citing `services/pelvic-floor.md` and `services/post-surgical-rehab.md`, shaped like `briefs/service/services/sports-injury.yaml`), and neutralize `service.yaml:19,24`'s stem-level `ref` to `services/categories.md` (or keep `sports-injury.yaml` owning sports-injury specifics).
  - **3b. Omit per-route page briefs** for the two new routes and let `wireframe.ts:358, 372` fall back to `service.yaml` (making `service.yaml`'s `service-intro` generic, e.g. `ref: services/categories.md`).
- **C's pick**: **3a.** Real `arch-create-wireframe` emits per-route page briefs for each service route, and `pelvic-floor` is the plant source (`PLANT_SOURCE_ROUTE`) in `rewrite` — giving it an accurate brief citing `services/pelvic-floor.md` (and `services/post-surgical-rehab.md` for post-surgical-rehab) avoids a writer citing sports-injury facts on pelvic-floor or losing `prohibited_topics` (`Dry needling` from `overrides.yaml`) on those pages.

### Fork 4: Scope of the offline validator test (from the lesson)
- **Question**: Should this leaf test only `website/inputs` (`happy` + `rewrite`), or every capture driver's committed inputs repo-wide?
- **Options**:
  - **4a. Test `website/inputs` (`happy` and `rewrite`) in this leaf** (deriving paths from `prepHandoff`), and chart/defer `ecommerce` + `local`/`sab` inputs (and any cross-driver check) as a separate leaf.
  - **4b.** Expand this leaf to migrate `ecommerce/inputs/` and `local/{inputs,sab-inputs}/` too and test all capture cases together.
  - **4c.** Add no input-validator test in this leaf; verify by ad-hoc CLI commands in the implementation report only.
- **C's pick**: **4a.** 4b breaks one-outcome-per-leaf and delays `repeats-move-to-verify`; 4c leaves #761 with no regression test and weakens the leaf's zero-paid-call proof.

### Fork 5: Secondary schema hygiene in `ia.md` and `page-plan.yaml`
- **Question**: While updating `ia.md` and `page-plan.yaml`, should we also align two latent schema mismatches (`CONTACT` → `SECONDARY` on `/contact/`, and moving `offices: [{office: summit, office_type: plb}]` onto `gbp_landing_page` `/locations/summit/`)?
- **Options**:
  - **5a. Align both**: set `/contact/` to `SECONDARY | SECONDARY` in both IA trees (matches `ia-plan.ts:94` `ROLE_TYPES.utility` and `secondary-contact.yaml:2`, while `URL_RULES` at `unit-type-rules.ts:19` still maps `/contact/` to `core-contact`), and keep/place `offices: [{office: summit, office_type: plb}]` on `/locations/summit/` (`page_role: gbp_landing_page`) so `carry-wireframe-briefs.ts:144-148` populates `officeTypes` if any page brief ever sets `office: summit`.
  - **5b.** Keep `CONTACT | CONTACT` and `/` holding `offices[]` verbatim from the old files.
- **C's pick**: **5a.** Zero behavioral change to `map-unit-types.ts` output (`contact` still maps to `core-contact`, `core-pages/contact.md`), and prevents future `ROLE_TYPE_MISMATCH` or `OFFICE_UNKNOWN` failures.

### Fork 6: `map-unit-types.test.ts:294` coupling to `website/inputs/ia/ia.md`
- **Question**: How should `map-unit-types.test.ts:293-303` handle `website/inputs/ia/ia.md` switching from `- ` flat list to `## Page Hierarchy`?
- **Options**:
  - **6a. Update `map-unit-types.test.ts:293-303` in this leaf** to read `website/inputs/ia/ia.md` directly (no `.filter(line => line.startsWith('- '))` adapter needed once the fixture is a tree).
  - **6b.** Keep an inline fixture string in `map-unit-types.test.ts` and decouple it from `website/inputs/ia/ia.md`.
- **C's pick**: **6a** (it already reads the fixture file; deleting the obsolete 1-line flat-list adapter and updating the comment above line 292 is minimal and preserves the test's exact assertion).

---

## Practitioner questions

1. **Wireframes fork (2a vs 2b)**: Does the chart prefer extending shared `website/inputs/wireframes/` (2a, minimal diff) or giving `rewrite` its own `website/inputs/rewrite/wireframes/` (2b, strict 1:1 parity with `rewrite/page-plan.yaml` so no wireframe stem lists a route absent from the case's plan)?
2. **Step 2.6b / `has_child_pages` on `happy`**: Confirming — nesting `/services/sports-injury/` under `/services/` in `website/inputs/ia/ia.md` keeps `has_child_pages: true` for `/services/` (matching `happy` recording `services.yaml:80` and `client-voice-spine.test.ts:559`), whereas `rewrite` has no `/services/` hub so all 5 non-home routes nest directly under `/`. Any objection to that tree shape?
3. **`capture-local.ts` coupling**: `capture-local.ts:288, 298` calls `prepHandoff('rewrite')`. Updating `prepHandoff('rewrite')` to `abs(iaRoot) + '/page-plan.yaml'` makes `localPrepHandoff` match `rewrite`'s 6 routes (good), while `sabPrepHandoff` still inherits that PLB `page-plan.yaml` (harmless today since `sab` is already pre-D14 flat wireframes and not run by tests). Should this leaf leave `capture-local.ts` untouched and record `ecommerce` + `local`/`sab` as a follow-up seed/leaf?
4. **Follow-up seed for `ecommerce` + `local`/`sab` + cross-driver input test**: Should charting file a separate seed/leaf for bringing `ecommerce/inputs/` and `local/{inputs,sab-inputs}/` to the stamped/wireframe contract and adding a cross-driver offline validator test?

---

## Pitfalls over the work's lifetime (and what each option could break or invite)

1. **Missing B5 burns an N8 paid run immediately**: If this leaf fixes only the B1–B4 named in #761 and ships without adding `/services/pelvic-floor/` and `/services/post-surgical-rehab/` to `wireframes/`, `repeats-move-to-verify` will spend 1 of its 2 approved N8 invocations hitting `ROUTE_STEM_MISSING` in Step 2.6 / Step 5c. **Mitigation**: include real `carry-wireframe-briefs.ts` (and `read-wireframes.ts`) in this leaf's offline proof test.
2. **Missing B4b (`| Route | SEO Title |`) silently empties `parseMetaMapping`**: Visually inspecting `rewrite/meta-mapping.md` after adding an `H1` column looks fine to a human, while `meta-mapping.js:99-102` still returns `[]`. **Mitigation**: real `carry-wireframe-briefs.ts` run catches `H1_MISSING` offline.
3. **Breaking `map-unit-types.test.ts:294`**: Converting `website/inputs/ia/ia.md` to `## Page Hierarchy` causes `line.startsWith('- ')` to match 0 lines, turning that test red immediately. **Mitigation**: update `map-unit-types.test.ts:293-303` in this leaf and run it in checks.
4. **Stamping `page-plan.yaml` by hand instead of through `stampPlan`**: Hand-typing `name`/`type`/`page_type`/`keyword`/`tree_parent` invites subtle drift (e.g., quotes on keywords, missing `tree_parent`, wrong key ordering vs `stamp-page-plan.ts:43`). **Mitigation**: generate both plans via `stampPlan` and assert byte-for-byte `stampPlan` round-trip equality in the test.
5. **Flattening `website/inputs/ia/ia.md` instead of nesting `/services/sports-injury/` under `/services/`**: Silently flips `has_child_pages` on `/services/` from `true` to `false`, breaking the custom-page hub contract (`client-voice-spine.test.ts:559-565`) on the next `happy` recapture.
6. **Hardcoding `services/sports-injury.md` in `service.yaml` (under 2a + 3b)**: Causes `pelvic-floor` and `post-surgical-rehab` specs to reference the sports-injury business record in `service-intro`, risking factual cross-contamination on the next rewrite capture. **Mitigation**: pick 3a (per-route page briefs + neutral stem brief).
7. **Option 2a vs future strict wireframe-plan parity checks**: If a future check asserts `wireframes` contains no route absent from `page-plan.yaml`, 2a would fail on `happy` (`pelvic-floor` and `post-surgical-rehab` in `service.yaml` aren't in `happy`'s plan). Choosing 2b avoids that forever at the cost of duplicating ~13 small fixture files under `inputs/rewrite/wireframes/`.
8. **Option 4b scope creep**: Pulling `ecommerce` and `local`/`sab` into this leaf risks breaking `capture-local.ts` or `capture-website.ts --case ecommerce` tests and delays unblocking `repeats-move-to-verify` (which is already waiting with an approved N8 grant).
9. **Not verifying `rewrite/site/manifest.yaml` `spec_path` parity**: `extractRewriteIds` (`capture-website.ts:743-750`) joins writer `manifest.yaml` `path` (`output_relpath`) against `rewrite/site/manifest.yaml` `spec_path`. If any route's `unit_id` or `output_relpath` from `map-unit-types.ts` drifted from `rewrite/site/manifest.yaml`, `runRewrite` would fail *after* spending 3+ paid sessions! **Mitigation**: assert in the offline test that `map-unit-types.ts` `output_relpath` set equals `rewrite/site/manifest.yaml` `spec_path` set.
