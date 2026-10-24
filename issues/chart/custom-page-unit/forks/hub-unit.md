# Hub unit

## Question

Q1. How should write-content write an IA page of TYPE `CUSTOM` that no URL-keyed Step 4 row claims (hubs such as `/services/`, `/services/injectables/`, `/locations/`, `/solutions/`, `/shop/`, landing pages)?

Q2. What should write-content prep do with an IA page that no Step 4 row maps at all (today: no row, no halt, page silently gets no unit)?

Q3. How is the mapping and the new unit proven, given the recorded-output rule for model-facing instructions (map X2)?

### Carries

- Intake: [INTAKE.md](../INTAKE.md), GitHub Tamdoma/tamdoma-framework#301. Consumer already uses a local `custom-page` unit type (`units/custom-page.md`, `unit_type: custom-page`), wiped by every framework update.
- Opening map: `issues/chart/satellite-audit-blockers/slots/map-merged.md` `## C7 custom-page-unit` and `## Cross-chart` X2; B rebuttal R4 in `map-rebuttal-B.md` (reuse an existing unit only if its contract fits without inventing service promises).
- No locks yet. No operator corrections for this chart.

## Findings

Live surfaces inspected at framework 5ee9b5236, 2026-10-19 (A, better-than-training):

- Step 4 table `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` `### Step 4: Determine Unit Types`: URL rows for `/`, `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/pricing/`; TYPE rows for SERVICE*, LOCATION, SERVICE-AREA, SOLUTION, INDUSTRY, RESOURCE, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL. No CUSTOM or SECONDARY TYPE row and no rule for unmatched pages.
- The mapping is prose read by the model. write-content scripts are only `allocate-area-facts.ts` and `check-purchase-facts.ts`.
- CUSTOM hubs are emitted by all scope templates, not only local: PLB `/locations/`, `/services/`; SAB `/service-areas/`, `/services/`; B2B `/solutions/`, `/industries/`, `/resources/`; ecommerce `/shop/`, `/collections/`, `/guides/` (`arch-create-ia/kit/architecture-template-*.md` `## Page Hierarchy`). `arch-create-ia/kit/contracts.md` lists CUSTOM as "Bespoke composition; unique layout per page".
- Downstream needs hub copy: `design-create-compositions/SKILL.md` builds a bespoke composition per CUSTOM page "by reading its written content" and requires "Every CUSTOM page in the IA must have a composition file"; `_shared/scripts/family-membership.ts check` requires every writer unit to resolve to a `custom/` composition, a template's `pages[]` or the SECONDARY list, and types `unit_type` as an open string. So no downstream path writes hub copy instead of write-content (disproves the intake's open alternative).
- Wireframes: local and national wireframe tables (`arch-create-wireframe/kit/contracts.md` `## Template-to-Wireframe Mapping`) cover CUSTOM only for about, contact, pricing; ecommerce has `shop-hub.md`. Other hubs have no wireframe, like the homepage ("layout emerges from content").
- Unit type lists to keep in step: `write-content/SKILL.md` dispatch table, `kit/contracts.md` `unit_type` comment lists, `kit/quickref.md` scope mapping, `write-batch/SKILL.md` unit list, `prep/init-manifest.md`, Step 4 `output_relpath` directory list.

Merged A/B notes: [slots/hub-unit-merged.md](../slots/hub-unit-merged.md); B rebuttal: [slots/hub-unit-rebuttal-B.md](../slots/hub-unit-rebuttal-B.md). B accepts one executable mapping authority that prep invokes (rebuttal R1).

Charting proof, 2026-10-20 (A, under the operator-approved grant in [slots/grant-draft.md](../slots/grant-draft.md), run 1 of 3):

- command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy`, run in a throwaway detached worktree of HEAD 7f3874862 (scratchpad, after `bun install --frozen-lockfile`); a first attempt with a symlinked `node_modules` was refused `dirty-worktree` before any consumer or model launch and does not count as a run
- identity: operator's local Claude Code login on this host (`claude` 2.1.303), no secret copied
- version: framework 7f3874862cc64fb1225ac644bd3dcdcbf1a50309, parent model `claude-sonnet-5-5` effort high (recorded pin `sonnet-5-5-high`)
- result: exit 0, 2026-10-20T06:26:41Z to 06:32:22Z; prep 167 s $0.74, write-1 76 s $0.38 (batch-lane sync 4 complete), verify 93 s $0.68; total $1.80, case wall 337 s; recording written to the throwaway worktree's `website/happy/`; log [slots/proof-capture-2026-10-20.log](../slots/proof-capture-2026-10-20.log)
- cleanup: capture's own absence check passed (case dir, evidence root and `~/.claude.json` trust entries absent); throwaway worktree removed with its recording, `git worktree list` no longer shows it; root checkout untouched
- limits: proves the capture command, login, model pin, batch-lane dispatch and cleanup run end to end at base with the unchanged fixture IA; does not prove the custom-page unit, the CUSTOM fixture rows or `UNMAPPED_IA_PAGE`, which the leaf's criterion 4 recapture proves

Leaf review, 2026-10-20 (B, [slots/leaf-review-B.md](../slots/leaf-review-B.md)); A checked each against the code and accepted all three:

- L1: criterion 1 now allows an `UNMAPPED_IA_PAGE` outcome for real template rows with no mapping (SECONDARY `/careers/`, `/help/`, `/shipping/`, `/returns/`), matching 2a.
- L2: prep emits `inputs.has_child_pages` from the IA tree because write-batch writers cannot read the IA (`write-batch/SKILL.md` reads contract).
- L3: the happy recapture changes the input of the review, verify and refine/repair recordings (`capture-review.ts` `stage4Files`, `capture-verify.ts` restore, `client-voice-spine.test.ts` stage 5 `(a)`). The leaf owns re-recording them and adapting the replay tests; the paid re-records need [slots/grant-draft-2.md](../slots/grant-draft-2.md), awaiting operator approval.

Charting proofs for grant 2, 2026-10-20 (A, under [slots/grant-draft-2.md](../slots/grant-draft-2.md), approved "approved, everything, go."; run 1 of 2 for each command), each in its own throwaway detached worktree of HEAD 7f3874862 after `bun install --frozen-lockfile`, run side by side 11:29:22Z to 11:32:16Z, identity the operator's local Claude Code login (`claude` 2.1.303):

- `capture-review.ts --case record --lanes website`: exit 0; review (opus55-medium) $0.59 103 s, tier pass, plants 7/7, edits 6/6, approved 1/1, check exit 0; verify $0.65 68 s; log [slots/proof-review-2026-10-20.log](../slots/proof-review-2026-10-20.log)
- `capture-verify.ts --case record`: exit 0; verify $0.58 66 s; log [slots/proof-verify-2026-10-20.log](../slots/proof-verify-2026-10-20.log)
- `capture-website.ts --case refine+repair`: exit 1 after both model sessions completed (refine $0.88 132 s, refine-sync $0.25 23 s): the capture's own refine coverage gate failed `COVERAGE fail matched=12 missing=19 invented=19`. Cause (A, better-than-training, git history 2026-10-20): `website/inputs/refine/` (mockup variant, annotations, summary) was rebuilt from the happy homepage at 6a3c7c2bb in d88c2786c, then `website/happy/` was re-recorded in bfd7edb53 without rebuilding it, so the mockup copy no longer matches the writer copy; the refine session itself reports the mismatch (hero line absent from `homepage.md`). Pre-existing at base, independent of this chart. Evidence: [slots/proof-refine-failure/](../slots/proof-refine-failure/), log [slots/proof-refine-2026-10-20.log](../slots/proof-refine-2026-10-20.log). Repair step: the leaf rebuilds `website/inputs/refine/` from its recaptured happy homepage the same way d88c2786c did (documented in `website/README.md`) before recapturing refine+repair.
- cleanup: each capture's absence check passed except the refine failure root, kept by the capture as its failure holder; A copied the small evidence into the chart, removed the root, and confirmed no `/tmp` evidence roots and no `~/.claude.json` trust entries for any of the three roots; all throwaway worktrees removed, root checkout untouched
- total spent: $2.95; remaining under grant 2: 1 run of each command; under grant 1: 2 happy runs
- limits: proves the three commands, login, pins and cleanup run with this identity at base; refine+repair is proven only through both model sessions, not through its coverage gate, which needs the fixture rebuild

## Taken

A's pick under autopilot, 2026-10-19, not operator words: `1a 2a 3a`.

- 1a: new `custom-page` unit type. Step 4 gains a TYPE-keyed `CUSTOM` row after all URL-keyed rows, in every scope; output directory `custom-pages/`; artifact `page_type: custom`. The unit writes editorial framing from sourced facts and IA/wireframe inputs; canonical child listings stay in composition `dataSource` and Step 2.6b still refuses enumeration fields. Every unit_type list is updated (write-content `SKILL.md` dispatch table, `write-batch/SKILL.md` registry, `kit/contracts.md` lists, `kit/quickref.md`, `prep/init-manifest.md` directories, Step 4 `output_relpath` list). Reason: CUSTOM is the producer's intended type in every scope and compositions need written copy per CUSTOM page. Name matches the reporter's workaround; schema compatibility with their local unit is unproven (B R3). Rejected: 1b reuse service/resource/category units (contracts invent promises, A,B); changing IA TYPE values (B R4: TYPE semantics are intended); defaulting unknown TYPEs to custom-page (hides unsupported types, B).
- 2a: prep halts with reason code `UNMAPPED_IA_PAGE`, listing each unmatched IA row (page name, TYPE, route, scope), before spec, manifest or batch-assignment publication. No other new mappings (B R7, R2). Reason: removes the silent-drop class. Rejected: 2b warn and continue. Cost accepted: an IA with a non-legal SECONDARY page now stops prep.
- 3a: Step 4 table moves into product script `.claude/skills/write-content/scripts/map-unit-types.ts` (pattern of `allocate-area-facts.ts`), invoked by prep, with no second table left in prose. Deterministic proof: tests over the real arch-create-ia template rows for CUSTOM coverage, URL precedence for core pages, and `UNMAPPED_IA_PAGE` refusal (fail-before on the base for the reported hub). Model-stage proof: one fresh recapture of the existing `capture-website.ts` `happy` case with one CUSTOM hub row added to its fixture IA, replayed through existing consumers, under an operator-approved paid-launch grant. Rejected: 3b three-scope prose captures (several times the cost, B's original pick, withdrawn in R1). Standing dissent: none.
