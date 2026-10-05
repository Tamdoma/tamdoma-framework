# Brief 1 — dev-build-astro skill tree split (W1-A)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/component-build-split-u1

## 1. Goal

Split `dev-build-astro`'s whole-build jobs into individual subroutines exactly as the leaf design's 9a answer specifies, implementing plan D1–D3, D5–D7, D12 (skill-tree parts). Text moves verbatim; the only sanctioned new wording is named per file below.

## 2. Acceptance criteria

- AC1. New files `subroutines/phases/{setup,tailwind-setup,content-collections,content-rendering-helpers,layouts,islands}.md` and `{fidelity-gate,pre-page-gate,post-build-gate}.md`, plus `subroutines/finalize/{completion-check,coverage}.md`, exist with standard subroutine frontmatter (pattern: `subroutines/phases/environment-check.md` — `name`, `parent_skill`, `version`, `description`, `inputs`, `outputs`) and minimal `## Purpose`/`## When to Use`/`## Input` sections; bodies hold the moved text verbatim.
- AC2. `subroutines/phases/whole-skill-default.md` keeps every phase heading; each of the six moved sections is replaced by one `**Load:** <relative-path>.md` pointer line under its heading (same convention as the existing `**Load:** `font-setup.md``).
- AC3. `subroutines/phases/tailwind-setup.md` = source `:749-771` minus the font step (line "Install and configure font loading from the font delivery note (`_font-delivery.json`)"), the two mount lines (steps 6 and 7), and the `**Load:** `font-setup.md`` line. `subroutines/phases/layouts.md` = `:999-1042` plus those two mount lines appended. Both carry one offer-run skip sentence restating `font-setup.md` offer bullets (see Steps).
- AC4. `subroutines/phases/verification-gates.md` and `subroutines/finalize/content-extraction-finalize.md` are deleted; `libraries/prohibitions.md` exists holding `verification-gates.md` section `## Prohibition Enforcement Commands` through EOF verbatim.
- AC5. `SKILL.md` `routes:` map gains the five routes in the locked order below; `default` keeps `phases/whole-skill-default`; `context_loading.targets.subroutines` is updated (verification-gates + content-extraction-finalize targets removed, new-file targets added per the library map below); the catalog table drops `phases/verification-gates` + `finalize/content-extraction-finalize` rows and gains rows for the 11 new files; Universal Rules + Prohibited Operations tables replace `phases/verification-gates` with the new gate ids / `libraries/prohibitions.md`; the `## Final Verification` paragraph (~:490-492) defers to each route's own gate entries (one or two sentences, no gate enumeration).
- AC6. `prep/offer-reservation.md` frontmatter demotes all required inputs to `optional` and gains a written self-end guard for non-offer runs; `phases/setup.md` frontmatter puts `site_url` under `optional` and the file gains an existing-project self-end guard as its first process step (sentence form below). `phases/font-setup.md` demotes `font_delivery_path`+`project_path` to `optional`, its `:42` "Invoke from Phase 5 (Tailwind Setup)" wording is retargeted to the `data-extraction-prep` route (one minimal edit), and it gains an absent-note self-end guard.
- AC7. `phases/media-asset-integration.md` gains the moved wrapper Step 2 text (the "Execute `phases/media-asset-integration` … **Skip if:**" block + Step 2.1 diagnostic); `phases/team-data-integration.md` gains moved Step 3 offer-scope text + skip-if, with its internal pointer retargeted away from `phases/content-extraction.md` Step 6 (which stays as the source it names); `phases/content-extraction.md:66` ref to `finalize/content-extraction-finalize` retargets to the `data-extraction-finalize` route (one minimal edit).
- AC8. `bun run contracts:verify` and `bun run hooks:parity` exit 0 from the worktree.

## 3. Read-first

- `ponytail.md` in the skill folder (read it before editing).
- `subroutines/phases/whole-skill-default.md` — move by heading; verify line ranges before cutting.
- `subroutines/phases/verification-gates.md` — split source.
- `subroutines/finalize/content-extraction-finalize.md` — efin split source.
- `subroutines/phases/environment-check.md` — frontmatter/section pattern to copy.
- `subroutines/phases/font-setup.md` lines 42, 55-78 — pointer + offer text to restate.
- `SKILL.md` — routes map, context_loading, catalog, tables, :490-492.

## 4. Change list and interfaces

Owned paths (this unit owns exclusively): `.claude/skills/dev-build-astro/subroutines/**`, `.claude/skills/dev-build-astro/libraries/prohibitions.md`, `.claude/skills/dev-build-astro/SKILL.md`. No shared test resource. No prerequisite unit (wave 1).

Locked route lists (entries are frontmatter `name` values without `.md`):

```
data-extraction-prep: phases/environment-check, phases/setup, phases/tailwind-setup,
  phases/font-setup, phases/content-collections, prep/offer-reservation,
  prep/shared-data-prepass, prep/compute-content-batch-assignments
component-build: phases/component-library-analysis, phases/content-rendering-helpers,
  phases/component-build, phases/islands, phases/fidelity-gate
data-extraction-finalize: finalize/completion-check, phases/media-asset-integration,
  phases/image-prop-wiring, phases/team-data-integration, finalize/coverage
page-assembly-prep: phases/plugin-dependency-setup, phases/layouts,
  phases/pre-page-gate, prep/compute-batch-assignments
page-assembly-finalize: finalize/page-assembly-finalize, phases/build-verify,
  phases/post-build-gate
default: phases/whole-skill-default
```

context_loading.targets.subroutines — add entries:
- phases/setup: []
- phases/tailwind-setup: [tailwind-integration, motion-mount-guide]
- phases/content-collections: [content-collections-guide]
- phases/content-rendering-helpers: [content-separation-patterns, tailwind-integration]
- phases/layouts: [content-separation-patterns, mockup-to-components-guide, typed-nav-rendering]
- phases/islands: [islands-patterns]
- phases/fidelity-gate: [content-separation-patterns, mockup-to-components-guide]
- phases/pre-page-gate: []
- phases/post-build-gate: [content-separation-patterns, csp-security-guide, islands-patterns, mockup-to-components-guide, performance-checklist, seo-structured-data, schema-graph-rendering]
- finalize/completion-check: []
- finalize/coverage: [content-separation-patterns]
- phases/component-build: append `libraries/prohibitions.md`
Remove: `phases/verification-gates`, `finalize/content-extraction-finalize`. All paths are `libraries/<name>.md` relative to the skill dir.

Frontmatter inputs for new files — only what their text uses; `required` only for inputs every handoff on their routes can supply:
- phases/setup: required output_path (type path, workspace-artifact-root), project_name; optional site_url, offer_slug.
- phases/tailwind-setup: required output_path; optional offer_slug.
- phases/content-collections: required output_path.
- phases/content-rendering-helpers: required output_path.
- phases/layouts: required output_path; optional offer_slug.
- phases/islands: required output_path.
- phases/fidelity-gate: optional mockup_path, chosen_variant_path, component_library_path, composition_maps_path (mirror Gate 1's actual usage).
- phases/pre-page-gate: optional mockup_path, chosen_variant_path, composition_maps_path, output_path.
- phases/post-build-gate: optional output_path, project_name, mockup_path, chosen_variant_path, component_library_path, composition_maps_path, media_manifest_path, team_data_path, analytics_config_path.
- finalize/completion-check: required manifest_path, output_path.
- finalize/coverage: required manifest_path, output_path; optional offer_slug, team_data_path.

Gate split (from `verification-gates.md`):
- fidelity-gate.md ← `### Gate 1: Mockup Fidelity Check` body, MINUS the page/render-evidence composition-parity lines (~:147-151, the page-level half) which move to post-build-gate; the maps-exist/library-refs parity lines (~:144-146) stay.
- pre-page-gate.md ← `### Gate 2: Pre-Page Assembly` body (~:180-211) verbatim.
- post-build-gate.md ← `### Gate 3: Post-Execution Verification` + `## Output` + `## Hook-Enforced Gates` + `## Validation` + `## Failure Recovery` + the moved :147-151 lines.
- libraries/prohibitions.md ← `## Prohibition Enforcement Commands` + `## PROHIBITED Operations` + every prohibition subsection + `### Prohibition Enforcement Script` through EOF, verbatim, with a one-line title/frontmatter (this is a library doc, not a subroutine — follow `libraries/tailwind-integration.md` shape).

Efin distribution (from `finalize/content-extraction-finalize.md`, all verbatim moves):
- finalize/completion-check.md ← `### Step 1: Verify Batch Completion` + manifest/output inputs + the batch-completion checklist rows.
- phases/media-asset-integration.md ← append `### Step 2: Media Asset Integration` callout text + `### Step 2.1: Post-Media Diagnostic` + wrapper "Offer-Scoped Writes" bullet 1 text (its offer section may already cover parts — keep the moved wording verbatim, place under a "From the finalize wrapper" or equivalent heading only if needed to avoid duplication; prefer verbatim move).
- phases/team-data-integration.md ← append `### Step 3: Team Data Integration` + "Offer-Scoped Writes" bullet 2 + team's offer checklist row; retarget its "See: phases/content-extraction.md Step 6" pointer to name this file.
- finalize/coverage.md ← `### Step 4: Verify Content Coverage` + `### Step 4.1: Per-Page-Type Hero Field Gate` + `### Step 5: Return` + "Offer-Scoped Writes" bullet 3 + remaining offer checklist rows + the wrapper's validation checklist rows that belong to coverage/hero.
- Delete `finalize/content-extraction-finalize.md` after distribution.

Sanctioned new wording (only):
- phases/setup.md first step, one guard: `If [output_path] already holds an Astro project (package.json with an astro dependency, astro.config.mjs, and src/), end this entry and log it; its writes apply to fresh projects only.` — same shape as font-setup's offer language; keep wording close to this.
- prep/offer-reservation.md first step, one guard ending the entry when no offer is bound (the handoff carries no `slug`), logged. Its `## When to Use` already scopes to join mode.
- tailwind-setup.md and layouts.md, one sentence each: `On offer-scoped runs, font delivery and offer styles are owned by phases/font-setup: offer fonts and styles land in src/offers/<slug>/styles/offer.css under [data-offer="<slug>"] and font files in public/offers/<slug>/fonts/, so this entry ends and logs itself when offer_slug is bound.`
- phases/font-setup.md: `:42` → name the `data-extraction-prep` route; add one guard ending the entry when `font_delivery_path` is absent/unreadable, logged.
- SKILL.md Final Verification replacement (suggested): `Before completing, run the gates named by the resolved route — the component-build route carries phases/fidelity-gate, page-assembly-prep carries phases/pre-page-gate, page-assembly-finalize carries phases/post-build-gate, and both build routes end with phases/build-verify. The framework migration also requires bun run skills:scan --json, bun run hooks:typecheck, and bun run framework:verify from the framework repository.`

## 5. Do-not, reasons and exceptions

- Do NOT reword moved text (no byte-level edits beyond the sanctioned removals/additions) — the design's "text moves, not rewrites" is locked. Exception: the sanctioned new wording named above and pointer retargets in D12.
- Do NOT change `default` to list the new files — D1 keeps `phases/whole-skill-default` as the only entry with in-file `**Load:**` pointers; that reading is locked for this brief (a mismatch would mean reporting back, not re-planning).
- Do NOT create `subroutines/ownership-record.md` or any record under `subroutines/` — the registry scans that tree.
- Do NOT add inputs required by text but unsupplied on the routes as `required:` — handoff validation flat-maps them; use `optional` per the frontmatter list.
- Do NOT touch blueprints, `common-boilerplate.md`, `dev-assemble-batch`, `kit/contracts.md`, `kit/ownership-record.md`, or any test file — owned by other units.
- Do NOT touch `.claude/hooks/` source.
- Do NOT run `bun run framework:verify` or merge_checks — plan excludes them.
- A conflict with the above returns a mismatch to A with evidence; the exception is a revised brief.

Reasons restated: verbatim moves are locked; route shape is locked; input demotion is required by the validator; non-owned paths belong to sibling units.

## 6. Ordered steps

1. Copy `subroutines/phases/verification-gates.md` tail (`## Prohibition Enforcement Commands` → EOF) into `libraries/prohibitions.md` with a title (AC4).
2. Create the three gate files with frontmatter + minimal preamble + moved bodies (AC1, AC4).
3. Create `finalize/completion-check.md` and `finalize/coverage.md` (AC1); append moved step text to `media-asset-integration.md` and `team-data-integration.md` with the pointer retarget (AC7); delete `finalize/content-extraction-finalize.md` (AC4).
4. Create `phases/setup.md` (with guard + optional site_url), `phases/tailwind-setup.md` (removals + skip sentence), `phases/content-collections.md`, `phases/content-rendering-helpers.md`, `phases/layouts.md` (mount lines + skip sentence), `phases/islands.md` (AC1-AC3, AC6).
5. Edit `subroutines/phases/whole-skill-default.md`: replace each moved section body with its `**Load:**` pointer; update `## Bundled Phase Order` to name the new subroutine files where each moved job sat (AC2).
6. Edit `prep/offer-reservation.md` (guard + inputs demotion) and `phases/font-setup.md` (demotion + :42 retarget + absent-note guard) (AC6).
7. Edit `phases/content-extraction.md:66` retarget (AC7).
8. Edit `SKILL.md`: routes map, context_loading targets, catalog rows (drop 2, add 11 with purpose/use-when copied from each new file's frontmatter), Universal Rules + Prohibited Operations owner columns, Final Verification (AC5). Check `produces:`/`variants` references to deleted names — retarget only if one names a deleted file.
9. Delete `subroutines/phases/verification-gates.md` (AC4). Sweep `grep -rn "verification-gates.md\|content-extraction-finalize" .claude/skills/dev-build-astro/` — only legitimate residual references may remain (verification-gates.json references are fine; report any doc reference left).
10. Run `bun run contracts:verify` and `bun run hooks:parity` (AC8). Commit as one commit `feat(dev-build-astro): split whole-build jobs into route subroutines`.

Advisory size: ~15 files touched/created, ~40 turns.

## 7. Commands

```bash
export AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All ACs pass; both commands exit 0; commit(s) land on the worktree HEAD. No `Test-Change:` trailer needed (no test files owned).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
