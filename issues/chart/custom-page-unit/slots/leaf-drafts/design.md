# Design: custom-page-unit

## Binding decisions, verbatim

### hub-unit (chart `issues/chart/custom-page-unit/forks/hub-unit.md`)

Questions:

Q1. How should write-content write an IA page of TYPE `CUSTOM` that no URL-keyed Step 4 row claims (hubs such as `/services/`, `/services/injectables/`, `/locations/`, `/solutions/`, `/shop/`, landing pages)?

Q2. What should write-content prep do with an IA page that no Step 4 row maps at all (today: no row, no halt, page silently gets no unit)?

Q3. How is the mapping and the new unit proven, given the recorded-output rule for model-facing instructions (map X2)?

Taken:

A's pick under autopilot, 2026-10-19, not operator words: `1a 2a 3a`.

- 1a: new `custom-page` unit type. Step 4 gains a TYPE-keyed `CUSTOM` row after all URL-keyed rows, in every scope; output directory `custom-pages/`; artifact `page_type: custom`. The unit writes editorial framing from sourced facts and IA/wireframe inputs; canonical child listings stay in composition `dataSource` and Step 2.6b still refuses enumeration fields. Every unit_type list is updated (write-content `SKILL.md` dispatch table, `write-batch/SKILL.md` registry, `kit/contracts.md` lists, `kit/quickref.md`, `prep/init-manifest.md` directories, Step 4 `output_relpath` list). Reason: CUSTOM is the producer's intended type in every scope and compositions need written copy per CUSTOM page. Name matches the reporter's workaround; schema compatibility with their local unit is unproven (B R3). Rejected: 1b reuse service/resource/category units (contracts invent promises, A,B); changing IA TYPE values (B R4: TYPE semantics are intended); defaulting unknown TYPEs to custom-page (hides unsupported types, B).
- 2a: prep halts with reason code `UNMAPPED_IA_PAGE`, listing each unmatched IA row (page name, TYPE, route, scope), before spec, manifest or batch-assignment publication. No other new mappings (B R7, R2). Reason: removes the silent-drop class. Rejected: 2b warn and continue. Cost accepted: an IA with a non-legal SECONDARY page now stops prep.
- 3a: Step 4 table moves into product script `.claude/skills/write-content/scripts/map-unit-types.ts` (pattern of `allocate-area-facts.ts`), invoked by prep, with no second table left in prose. Deterministic proof: tests over the real arch-create-ia template rows for CUSTOM coverage, URL precedence for core pages, and `UNMAPPED_IA_PAGE` refusal (fail-before on the base for the reported hub). Model-stage proof: one fresh recapture of the existing `capture-website.ts` `happy` case with one CUSTOM hub row added to its fixture IA, replayed through existing consumers, under an operator-approved paid-launch grant. Rejected: 3b three-scope prose captures (several times the cost, B's original pick, withdrawn in R1). Standing dissent: none.

### hub-sections (chart `issues/chart/custom-page-unit/forks/hub-sections.md`)

Question:

Q1. Where does a `custom-page` unit get its section list and display title when the site's wireframes have no CUSTOM hub wireframe (local and national wireframe tables cover CUSTOM only for about, contact, pricing; ecommerce has `shop-hub.md`)?

Taken:

A's pick under autopilot, 2026-10-19, not operator words: `1a`.

- Structural ownership change, locked explicitly (B rebuttal 1): for pages mapped to `custom-page`, prep emits `inputs.sections: null` as for `core-homepage`, and the custom-page unit owns a fixed editorial outline: hero (H1 = `inputs.page_title`), intro framing, sourced body, CTA, plus an overview framing section (headline and intro copy only) emitted only when the IA tree shows child pages under the page's route; child entities always come from composition `dataSource` (B rebuttal 2 adopted). No arch-create-wireframe change; CUSTOM wireframes (about, contact, pricing, shop-hub) are not read for custom-page units.
- Title: prep emits the IA Page Name column verbatim as `inputs.page_title`, tree and emoji syntax stripped; never the slug or SEO title; a missing name uses the existing render-ready refusal (A,B).
- Proof addition to hub-unit 3a: the single happy recapture adds two CUSTOM rows to the fixture IA, one hub with a child page and one childless page whose Page Name, SEO title and route differ; the recorded artifacts show H1 = Page Name for both, the overview framing section only on the hub, and no enumerated child entities in writer output.
- Reason: homepage precedent, CUSTOM compositions are bespoke from content, avoids the existing TYPE-key collision among CUSTOM wireframes, one skill changed, no wireframe migration for in-flight projects, one paid capture.
- Rejected: 1b per-hub wireframes with route binding (second skill, migration, second paid capture).
- Standing dissent (B): prefers 1b; the homepage exclusion is explicit, not a general CUSTOM rule, and `/shop/` copy now ignores supplied `shop-hub.md` sections.

### Grant

(A,B) The paid captures run only under operator-approved grants in `readiness.yaml`. The grant approved 2026-10-20 ("approve all.") covers happy-case runs only (at most 3 in total, 1 spent by the door on the charting proof). The downstream re-records of criterion 5 run under grant 2 (`issues/chart/custom-page-unit/slots/grant-draft-2.md`, approved 2026-10-20 "approved, everything, go."), at most 2 runs of each command, 1 of each spent by the door on charting proofs, so 1 of each remains for the leaf. Any capture case, model change or run count outside an approved grant takes the operator-blocker stop.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- Criteria 1 to 3 are deterministic and are proven by the leaf's own bun tests at the real boundary: the `map-unit-types.ts` CLI run on real arch-create-ia template rows and on an IA with an unmatched row, plus the existing write-batch context render. The tests read the template files and the unit_type lists from their source files and assert the property; no hand-copied list of templates, TYPEs or unit types.
- Criterion 2 is new behavior with a reported bug behind it: the unmapped-row test and the reported-hub case fail on the base and pass at the head.
- (A,B) Criteria 4 and 5 are the model-stage proof. Changing prep instructions, the new unit subroutine and the fixture IA are model-facing input changes, so the happy recording is stale and is re-recorded once with `capture-website.ts --case happy` at the implementation head, never hand-patched. The existing website-lane replay consumers then run on the committed recording. This uses existing capture machinery only; no runner or replay support is built. The happy case runs its prep, write and verify sessions in their fixed order inside one consumer, which is the existing capture's design. The downstream captures then run one after another because each reads the recording the previous one committed (happy, then review, then verify; refine+repair reads happy).
- No merge requires a live model run: `checks` and `merge_checks` run replay only.

## Leaf architecture

Owned surfaces:

- New product script `.claude/skills/write-content/scripts/map-unit-types.ts`, following the CLI pattern of `allocate-area-facts.ts` in the same folder: it holds the one Step 4 table (URL-keyed rows first, then TYPE-keyed rows, then the new `CUSTOM` row, plus the hybrid-scope rule), reads IA rows and scope, prints each page's unit_type and output directory, and exits non-zero with `UNMAPPED_IA_PAGE` and one line per unmatched row. Exact input and output format: `Open for the plan:` (IA file path plus scope arguments versus JSON on stdin, matching prep's existing script calls).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` `### Step 4: Determine Unit Types`: the prose table and `output_relpath` list are replaced by the script call and its halt; no table copy remains. Step 3 spec templates gain `inputs.page_title` (IA Page Name, tree and emoji syntax stripped) and (A,B) `inputs.has_child_pages` (true when the IA tree lists at least one page under this page's route, child identities never copied) for custom-page units and emit `inputs.sections: null` for them, as for `core-homepage`; Step 2.6 skips wireframe section lookup for custom-page units. A missing Page Name uses the existing `### Step 2.6d` render-ready refusal.
- New unit subroutine `.claude/skills/write-content/subroutines/units/custom-page.md`: fixed editorial outline (hero with H1 = `inputs.page_title`, intro framing, sourced body, CTA, plus an overview framing section with headline and intro copy only when (A,B) `inputs.has_child_pages` is true; the writer never reads the IA, per `write-batch/SKILL.md` reads); artifact frontmatter `page_type: custom`; output `custom-pages/<unit_id>.md`; sourced facts only; never enumerates child entities (Step 2.6b refusal still applies).
- unit_type lists that must name `custom-page`: `write-content/SKILL.md` dispatch table and subroutine registry, `write-batch/SKILL.md` unit registry, `write-content/kit/contracts.md` unit_type lists and required-field sections, `write-content/kit/quickref.md` scope mappings, `write-content/subroutines/prep/init-manifest.md` directory list.
- (A) Fixture inputs `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/refine/` (`variant-01-plain.html`, `annotations.json`, `summary.json`): already stale at base. They were rebuilt from the happy homepage in d88c2786c, then `website/happy/` was re-recorded in bfd7edb53 without rebuilding them, so `capture-website.ts --case refine+repair` fails its refine coverage gate (charting proof 2026-10-20: `COVERAGE fail matched=12 missing=19 invented=19`). After the happy recapture the leaf rebuilds them from the new happy homepage the same way d88c2786c did (`website/README.md` documents the annotations and the post-sync coverage step), as hand-built test input, before recapturing refine+repair.
- Fixture `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/ia` gains the two CUSTOM rows of criterion 4, and `website/happy/` is re-recorded.

Consumers relying on changed state:

- `design-create-compositions/SKILL.md` reads written content per CUSTOM page and `_shared/scripts/family-membership.ts check` resolves every writer unit to a composition, template or SECONDARY entry; `unit_type` is an open string there, so `custom-page` units need no change. `Open for the plan:` confirm `family-membership.ts check` accepts the two new CUSTOM units of the recapture.
- (A,B) Recordings downstream of `website/happy/` and their replay tests in `.claude/hooks/tests/client-voice-spine.test.ts`, owned by this leaf: stage 5 review test `(a)` compares `review/website/before/` byte for byte with the planted stage-4 output (`capture-review.ts` `stage4Files` reads the happy content tree); `capture-verify.ts` restores the happy workspace; `refine`/`repair` reseed from the happy recording. The happy consumers in the test file assume four manifest units, and `expectWebsitePages` compares section markers with `inputs.sections`, which is now null for custom-page units; the leaf adapts these assertions so custom-page artifacts are checked against the custom-page outline instead. `Open for the plan:` which downstream recordings actually change; each changed one is re-recorded under the expanded grant, never hand-patched. The `rewrite` case uses its own inputs under `website/inputs/rewrite/`; `Open for the plan:` confirm it does not read the happy recording.
- The consumer's own local `custom-page` unit (#301 reporter) is replaced by the framework unit on the next update; schema compatibility with their local specs is unproven and not owned here.

Exclusions:

- No arch-create-ia or arch-create-wireframe change; CUSTOM wireframes (about, contact, pricing, shop-hub) are not read for custom-page units.
- No new mapping for other unmatched TYPEs (for example non-legal SECONDARY pages); they now halt with `UNMAPPED_IA_PAGE`.
- Closing #301 happens through this leaf's `sources` at completion.
