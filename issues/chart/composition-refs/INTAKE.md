# Intake: composition-refs

## Scope

Every content ref that passes the composition gates resolves in derive-page-data.

Grouping (A): the five reports are four causes. name-coverage (#1070), first-update-scripts (#1074), composition-refs (#1071), variant-rounds (#1072, #1073).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1071
- Operator: door message 2026-12-16 (switch-on)
- Operator: door message 2026-12-16 (dispatch)

## Source: Tamdoma/tamdoma-framework#1071

# design-create-compositions binds writer list lines as `#list-N` refs that dev-build-astro derive-page-data cannot resolve (PAGE_DATA_MISFIT after compositions gates passed)

Source: Tamdoma/tamdoma-framework#1071
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1071

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

In a Direct-mode consumer site (HR, 17 routes: 9 custom pages, an `apartman` detail family of 4 and an `article` family of 4), `design-create-compositions` finished with its composition gates reported passing (Gate 11/12/13 on its run). All 109 content binding refs in the composition maps had the form `<section>#list-N` (e.g. `homepage.json`: `"hero#list-1"`, `"hero#list-2"`, `"hero#list-3"`).

The next step, `dev-build-astro` route `data-extraction-prep`, halted at `prep/derive-page-data` with `PAGE_DATA_MISFIT` (`DERIVE_FAILED family apartman`; the runner stops at the first failing set). A diagnostic rerun of all 11 sets into a scratch project failed every set: `MISSING_CONTENT_SOURCE` 35, `SECTION_FIELD_EMPTY` 74, `ORPHAN_CONTENT` 218 (plus image and role findings with separate causes: `PROP_NOT_IN_ROLE` 23, `IMAGE_ALT_MISSING` 10, `IMAGE_IDENTITY_MISSING` 9).

## Location

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`parseSourceUnits`)
- `.claude/skills/dev-build-astro/scripts/lib/page-data/writer-units.ts`
- Workflow: `design-create-compositions` (route default) → `dev-build-astro` route `data-extraction-prep` → `prep/derive-page-data`
- Consumer at framework HEAD `6d5e493456b5fecc70001d173bdfe366ac0420e6`
- Logs kept in the consumer: `.spec/workspaces/website/logs/design/design-create-compositions/2026-12-15-1fa3bb07-ffdb-4b7f-8b81-2632070d0a09.md`, `.spec/workspaces/website/logs/development/dev-build-astro/2026-12-15-8851ef56-b8fb-4caf-a50d-4727d5467297.md`

## Reproduction

1. Writer pages with `<!-- section: id -->` markers whose content is mostly markdown list lines (in this project every line was a label-prefixed list item such as `- H1: …`, `- Tekst: …`).
2. Run `design-create-compositions`; composition refs are emitted as `<section>#list-N` and its gates pass.
3. Run `dev-build-astro` route `data-extraction-prep`; `prep/derive-page-data` halts with `PAGE_DATA_MISFIT`.

Frequency: seen once (2026-12-15), deterministic on rerun of all sets.

## Expected behavior

Refs that pass the compositions binding gates resolve in `derive-page-data`, or the compositions gates reject refs that `derive-page-data` cannot resolve.

## Urgency

Blocks the Astro build for any site whose composition refs point at list-line (or other non-heading) units. Workaround used: reformat the writer pages to the write-content contract (real H1/H2/H3 headings, prose, lists, links) and re-run `design-create-compositions`; whether the rerun avoids the mismatch is not yet confirmed.

## Suspected cause

Supported hypothesis: the two writer-unit inventories use different local id schemes for non-heading units.
- `candidate-binding.js` `parseSourceUnits` builds ids with a per-kind counter: `localId = kind + '-' + counter` (lines ~207–210), so list lines become `list-1`, `list-2`, … and paragraphs `paragraph-N`; headings use their slug.
- `writer-units.ts` builds ids from the line number: `sourceId + '#u-' + number` (lines ~87–92, 106–108, 136–141, 203–213), so the same list line is `u-<line>`.
- The compositions binding check accepted `#list-N` refs against its own inventory; `derive-page-data` looks them up in the `u-<line>` inventory and finds none, which matches the MISSING_CONTENT_SOURCE / SECTION_FIELD_EMPTY / ORPHAN_CONTENT pattern.
- The compositions contract (`kit/contracts.md` ~218–239) documents only `<source-id>`, `<source-id>#<h3-slug>` and `<source-id>#<slug>@heading` refs, while the `candidate-binding.js` header comment (line ~29) says `#<unit-or-h3-slug>`; the unit-id form is not specified to match `writer-units.ts`.
- Contributing condition (consumer side): the writer pages were not write-content output and had almost no H3 headings, so the compositions run bound to list units instead of H3 slices.

Whose view: reporter and agent (agent confirmed both id schemes by reading the two files).
Files read: `design-create-compositions/scripts/lib/candidate-binding.js` (id generation, header), `dev-build-astro/scripts/lib/page-data/writer-units.ts` (id generation), `design-create-compositions/kit/contracts.md` (ref forms). These are the consumer's vendored framework copies at the SHA above.
Not inspected: which compositions gate script performs the ref resolution and whether it calls `parseSourceUnits`; how `derive-page-data` resolves `#<h3-slug>` refs (that path would show whether H3-slice refs work across both). A compositions run whose refs are all `#<h3-slug>` deriving cleanly would narrow the defect to non-heading units.
Related reports: none found (Tamdoma/tamdoma-framework, `--author @me` created ≥ 2026-12-13, states all, limit 20 → only #1065, unrelated; keyword search "derive-page-data ref", states all, limit 8 → only #187, unrelated).

## Source: operator door message 2026-12-16 (switch-on)

I just pulled 5 issues. Consolidate them and conuslt with slot b (pi gpt 6.3 astra high effort). Full autopilot mode. Less code is always better. Approach it like a systems thinker.

## Source: operator door message 2026-12-16 (dispatch)

When you're done, run akrogon next after each chart handoff.

## Agent findings

Positions from the signposts research, 2026-12-16, at 36a8a264a5. Not a map and not decisions.

- slots/code-trace.md holds the full trace. Slot B's view is issues/chart/name-coverage/slots/signposts-research-B.md C1.
- The resolver is shared (`_shared/libraries/binding-resolution/index.js`). The two inventories differ: the composition gate numbers units by kind, the page-data build uses line ids, and the build also strips heading ordinals before making a slug.
- So `hero#list-1` passes the gate and cannot resolve in the build. B also saw a heading "1. Hello" fail the same way (`1-hello` against `hello`).
- The written contract (design-create-compositions/kit/contracts.md:218-242) allows only `<source>`, `<source>#<h3-slug>` and `<source>#<slug>@heading`. The gate accepts more than the contract.
- A's leaning: make the gate resolve each ref with the build's own section reader and the shared resolver, so what passes the gate resolves by construction. Adds no id scheme.
- Watch: check-extracted-entries.js builds unit refs for offer extraction, and the landing action-check fixtures use `#paragraph-N`. Find out first whether landing pages reach derive-page-data.
- Local client composition maps hold no unit-style refs (grep of .spec composition folders under /home/ivan/Work, 2026-12-16; the grep also found no slice refs at all, so it is weak evidence).
