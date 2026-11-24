# Final-shape check B, one-home-per-fact

Slot B, 2026-11-22, main `9c9a9f63d7`. Defects only. `H/` = `.claude/hooks/`, `S/` = `.claude/skills/`, Buffalo evidence is under `.spec/workspaces/website/` in the Buffalo repo (logs, handoffs, file mtimes).

## review-guards

- **D1, Q1 fails valid work. Scope as written cannot stand.** Nothing in the review run itself writes in scope: `unit-outcomes.json` sits beside the manifest inside the target (`S/_shared/scripts/unit-outcomes.ts`), `supersedeReviewedPages` runs after the check, and hook state lives under `orchestrator/`. The problem is other skills dispatched beside the review.
  - Buffalo did this on 2 of 12 website review runs (file mtimes against each run's `.before.json` and log):
    - Review `353019af` ran 08:47:35 to 08:53:29 on 11-22. SEO planning `455f3973` was dispatched 9 seconds after it and wrote `meta-mapping.md` at 08:49:57.
    - Review `2dd69f69` ran 23:24:06 to 23:33:00 on 11-21. `design-create-compositions` `b8b2be78` ran beside it and wrote `deliverables/design/compositions/…/templates/industry.json` at 23:32:48.
  - Both reviews would exit 1 with `input_changed` for another skill's valid write. A hash cannot tell who wrote a file.
  - This withdraws my rebuttal line that no other skill writes there. I checked the blueprint's `parallel-with` only, not the mini-blueprint walk.
  - Exempting overlapping dispatches is no fix: in the first run it would exempt `meta-mapping.md`, the seed's own file.
  - Two shapes can be built:
    - (a) Keep the hash and make "nothing is dispatched beside a website review" a dispatch rule in the same leaf. Costs wall-clock.
    - (b) Fix it where the writer is known: `validateWritePath` (`H/validation/validate-orchestrator-work.ts`) admits a worker only through a window whose `SkillDispatch.agent_id` is the caller. `SkillDispatch` already holds `window_key` and `agent_id` (`H/infrastructure/hook-state-core.ts`). The stated purpose of that guard is already "a fork writing outside its declared outputs", so this repairs a safety guard and is not a workflow check under 4a. Bash stays open.
  - Recommend (b) through hook-guards, and cut this leaf's hash to `context/writing/<client>/unit-specs/`, which only write-content prep writes and prep never runs beside a review. [LC: batch children under a parent window need a check before (b)]
- Q2 and Q3: no defect. The exact predicate (headings, `---` and HTML comments removed) finds 0 of 451 sections in the committed `client-voice-spine` pages and 0 of 1,963 on Buffalo.

## record-route

- **D2, the lane skill has no `Edit` tool.** `S/admin-add-business-records/SKILL.md` frontmatter lists `tools: Read, Write, Glob, Grep, Bash`. The route needs `Edit` in `tools` and `allowed-tools`. The create route stays safe, because `decideRecordLaneWrite` denies every Edit.
- **D3, paths are named twice.** The gate window is built from `outputs.business_paths` only (`buildDeclaredOutputAuthority`, `validateBusinessPaths`). Items shaped `{path, change, decision}` add a second path list. Declare paths once in `outputs.business_paths` and key the decisions by path, or validation must compare the two lists.
- **D4, the amend worker can be blocked from reading its record.** `H/pretool/pretool-read.ts` denies any subagent business read not in a live window's `read_business_paths`, and `businessReadDecision` looks at every live window, not the caller's. While a write-batch window is live, the amend worker cannot Read the record, and Edit needs that Read. Giving the amend window its own read list would then block other workers. The runbook line must say the amend never runs beside a writer batch, until hook-guards binds windows to callers.
- The rest fits:
  - `ParsedHandoff` carries `route`, so `buildDeclaredOutputAuthority` can fill `amend_business_paths` for route `amend`.
  - `classifyDeclaredBusinessPath` already returns `declared` for any lane path outside `from-client/`.
  - The new gate branch must sit before the `info-gathering` branch in `decideBusinessWrite`, beside the create-only one.
  - "Path exists" is a new handoff check.
- Consequence to record: "widening is removed by Edit-only" holds for Write and Edit only. The skill keeps Bash, and Bash writes bypass the gate (`getBusinessOperation`). Same hole as the create route today.

## h1-home

- **D5, "ships by build alone" is false as written.** Q1 leaves the lookup command in the prepass, and `page-data-build-entry` criterion 5 keeps `prep/shared-data-prepass` as the lookup's writer. The prepass is an agent-run phase step. After an H1 edit the committed `meta-lookup.json` is stale until that phase reruns. The build entry command must run the lookup script before the derivation and find `meta-mapping.md` from the workspace layout. Prepass "Step 4" is then deleted, not replaced.
- **D6, Q2 clashes with the sibling's taken design.** `page-data-derivation` criterion 6 says a run with no meta lookup succeeds, and its interface keeps `[--meta-lookup]` optional. With Q1 the `#` line is no longer read, so such a run ships pages with no H1 or breaks criterion 6.
  - Blueprints with no `meta_mapping_path` exist: `advertising-landing-page.md`, `client-pitch-presentation.md`, `technical-seo-fix.md`.
  - State the scope: a website-lane writer manifest requires the lookup, and name the H1 source for writer pages built with no SEO plan. [LC: whether landing pages pass through this derivation]
- **Blocked-by:**
  - `custom-and-status-page-data` and `page-data-build-entry` are actual dependencies.
  - `page-data-derivation` as a direct entry is file overlap. The H1 change fits main's `extractPage` today, which already takes `--meta-lookup` and sets `heroHeading`. It is still implied through the other two, so the order does not change. List two.
- Small: `extractPage` copies only `title` and `description` from a lookup hit, so the `h1` read is new code there, not a pass-through.

## spec-copies

- **D7, `offices` and `purchase_facts` are not script-carried.** The prep model writes both (`S/write-content/subroutines/prep/extract-unit-specs.md` "Step 2: Read Business Data" office phones, and "Ecommerce Purchase Facts Admission (Step 2.9)"). `check-purchase-facts.ts` only compares. Only `area_facts` (`allocate-area-facts.ts`) and `reviews` (`carry-page-reviews.ts`) are written by scripts.
  - As written the leaf keeps two model-written fact copies. A changed phone record goes stale in specs exactly as #819 did.
  - Move both copies into a script, or drop them with the rest.
  - Dropping `purchase_facts` changes review rule 10 and the `ecommerce/*/03-review` recordings.
- Blocked by the H1 leaf: actual, for the `#` line removal. No other defect.
