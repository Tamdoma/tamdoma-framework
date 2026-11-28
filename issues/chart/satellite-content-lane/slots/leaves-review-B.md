# Leaf Review (Slot B): satellite-content-lane

Disagreements only, reviewed as implementer against current `main` (`bc8ea67550`).

---

## `required-facts-landable/refuse-unlandable-facts` (#876)

### R1-facts — Existential per-page rule lets `#876`'s headline site-2 failure pass, and `brief.md` contradicts `INTAKE.md`
- **Evidence:** `INTAKE.md` (`## Source: Tamdoma/tamdoma-framework#876`, Observation) records that on site-2 `"North Fulton"` and `"North Atlanta"` **were** on the allowlist of 2 of 49 pages (`home`, `editorial-policy`), so 40 of 49 pages shipped without the required sentence. `brief.md` (`## Why`) incorrectly states `"none of which any page allowlist held"`, and `design.md` (`## Taken`, Correction 2026-11-25) makes `check-editorial-direction.ts` existential ("passes when at least one planned page's allowlist ... covers every proper noun in it"). Under that rule, site-2 passes `check-editorial-direction.ts` with exit 0 and `#876`'s primary observed failure is not prevented.
- **Exact correction:** Either (a) restore the site-wide floor check (`buildSiteProperNounAllowlist(...)` unioned with `siteRegionNames(config, siteId)`) so every `required_facts` entry is landable across the site (per-page topic facts already travel in `brief.topic_facts`, not site-wide `editorial-direction.json`), OR (b) if existential is intentionally retained, remove the false `"none of which any page allowlist held"` claim for North Fulton in `brief.md` (`## Why`) and state explicitly that partial-coverage site-2 cases (2 of 49 pages) remain accepted.

### R2-facts — Missing `00-network/citations.json` and `04-content/dilutors.json` in `design.md` for the per-page check
- **Evidence:** `page-brief.ts:pageBrief` (`:96-102`) passes `{ dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? [], citations: inputs.citations, regions: inputs.regions }` into `buildPageProperNounAllowlist` (`content-weaver-contract.ts:1423-1450`). `design.md` (`## Leaf architecture`, Owned surfaces and Open for the plan) omits `00-network/citations.json` (`readPlanCitations`) and `<site>/04-content/dilutors.json` (`loadDilutors`) from the inputs `check-editorial-direction.ts` loads.
- **Exact correction:** If the per-page existential check stays, add `00-network/citations.json` and `<site>/04-content/dilutors.json` to `design.md` (`## Leaf architecture`) so `check-editorial-direction.ts` matches `page-brief.ts:pageBrief`'s exact allowlist inputs.

### R3-facts — Truncated `Taken:` paste artifact in `design.md`
- **Evidence:** `design.md` (`## Binding decisions, verbatim`) begins `Taken:` with a cut-off line (`` `): 1a one home per fact... ``) followed by `## Findings` and a duplicate `## Taken` heading.
- **Exact correction:** Replace the mangled excerpt with the clean verbatim `## Taken` section from `forks/required-facts-landable.md`.

---

## `script-outcome-home/script-outcome-sidecar` (#877)

### R1-sidecar — `brief.md` criterion 5 ("other `writeLogFacts` callers need no change") contradicts `design.md` and breaks 15 existing `parseLogFacts` assertions
- **Evidence:**
  1. `design.md` (`## Taken` Correction 2026-11-25 & `## Leaf architecture`) requires `writeLogFacts` (`log-facts.ts:502-508`) to take `handoff_id` from its caller, which requires editing the other callers (`dev-cf-domain-purchase/scripts/{check-domains,purchase-domains,domain-ready}.ts`, `dev-cf-pages-deploy/scripts/{deploy-core,run-network}.ts`, `dev-cf-workers-deploy/scripts/deploy-core.ts`, `dev-cf-workers-setup/scripts/setup-core.ts`, `test-audit-satellite-network/scripts/{prepare-rendered-review,verify-rendered-review}.ts`), none of which are listed in `Owned surfaces`.
  2. Existing tests of those callers read the `.md` log bytes and call `parseLogFacts(content, ...)` directly: `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts:1026`, `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts:466,667`, and `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (12 calls at `:5118,5180,5209,5256,5287,5302,5328,5473,6937,7224,7290,7374`). Removing YAML frontmatter from `writeLogFacts`'s `.md` output breaks all 15 assertions.
- **Exact correction:** Add those `writeLogFacts` callers and their test files to `design.md` (`## Leaf architecture`, Owned surfaces) so callers pass `handoffId` and the tests switch from `parseLogFacts(content, ...)` to `readLogFacts(logPath, ...)`; update `brief.md` (`## Done-criteria` #5) to drop `"other writeLogFacts callers need no change"`.

### R2-sidecar — Same-handoff retry can pass off a stale sidecar unless `skill-completion.ts:isStaleLog` checks the sidecar's mtime
- **Evidence:** `.claude/hooks/posttool/skill-completion.ts:isStaleLog` (`:1043-1049`, called at `:289`) checks only `fs.statSync(resolveRepoPathField(logPath)).mtimeMs < openedAt - STALE_LOG_TOLERANCE_MS`. On a retry of the same handoff file, `handoff.id` is unchanged; if the agent writes notes to `logPath` on attempt 2 without running the script, `logPath` has a fresh mtime and the stale sidecar from attempt 1 still matches `handoff.id`.
- **Exact correction:** Add `skill-completion.ts:isStaleLog` to `design.md` (`## Leaf architecture`) so when a sidecar exists for `logPath`, `isStaleLog` also checks the sidecar's `mtimeMs` against `openedAt`, and cover this same-handoff stale-sidecar case in `brief.md` (`## Done-criteria` #2).

### R3-sidecar — `verify-network.ts` should populate `facts.halt` when migrating halts onto `writeLogFacts`
- **Evidence:** `verify-network.ts:main` (`:2955`) currently writes `result: FAILED` with no `halt:` field on `verdict === 'halt'`, whereas `skill-completion.ts:completeDispatchResult` (`:385-391`) surfaces `HALT: <code>` only when `facts.halt` is set (as `verify-rendered-review.ts:847` does).
- **Exact correction:** Specify in `design.md` (`## Leaf architecture`, `verify-network.ts`) that `verdict === 'halt'` passes the parsed halt code as `facts.halt` to `writeLogFacts`.

---

## `bare-name-repeat/exempt-bare-names` (#878)

### R1-bare — Truncated `Taken:` paste artifact in `design.md`
- **Evidence:** `design.md` (`## Binding decisions, verbatim`) begins `Taken:` with a cut-off line (`` `). ``) followed by a duplicate `## Taken` heading.
- **Exact correction:** Replace the mangled excerpt with the clean verbatim `## Taken` section from `forks/bare-name-exempt.md`.

### R2-bare — Keep bare names separate from `exemptNorms` so `unit.kind !== 'cell'` does not widen, and preserve `verify-network.ts:1287` `rankedDataRows` re-export
- **Evidence:**
  1. `.claude/skills/_shared/libraries/network-text/index.ts:collectSite` (`:829, 837`) guards `exemptNorms` (headings, `pageTitle`, `suppliedFacts`, `quotations`, `topic_bindings`, `claim_bindings`) behind `unit.kind !== 'cell'`. `design.md` (`## Leaf architecture`) leaves "whether the existing `exemptNorms` set is the right home" open; dropping `unit.kind !== 'cell'` on `exemptNorms` would also exempt headings, page titles, and bindings in table cells, wider than bare business names.
  2. `.claude/skills/write-satellite-content/scripts/verify-network.ts:1287` re-exports `rankedDataRows` (`export { ..., rankedDataRows }`). Deleting `CollectedPage.sentences` (`:1394, 1404-1406`) drops only `isDossierRow` (`:49, :1405`), not the `rankedDataRows` re-export.
- **Exact correction:** In `design.md` (`## Leaf architecture`), specify a dedicated `bareNameNorms` set applied unconditionally (`bareNameNorms.has(norm) || (unit.kind !== 'cell' && ...)`) so `unit.kind !== 'cell'` remains on `exemptNorms`, and note that `verify-network.ts:1287`'s `rankedDataRows` re-export stays intact.

---

## `evidence-fields-rendered/render-evidence-contract` (#879)

### R1-evidence — Criterion 3 omits swap-repair mode and `client_anchor_text` override although both `bun -e` blocks are deleted
- **Evidence:** `.claude/skills/write-satellite-batch/SKILL.md` (`## Work`) has two `bun -e` hash blocks: draft mode (injects `client_link` via `effectiveClientAnchor(b.client_link, d.client_anchor_text)`) and swap-repair mode (hashes the published body as-is to avoid `DILUTOR_COUNT_MISMATCH`). `assemble-page.ts:swapContexts` (`:228-241`) and `finalBodyFor` (`:257-267`) already detect swap-repair mode from `brief.update`. `brief.md` (`## Done-criteria` #3) tests only one assembly fixture body.
- **Exact correction:** Expand criterion 3 to prove the one committed hash command matches `assemble-page.ts` on both (a) a draft body with `client_link` (and `client_anchor_text`), and (b) a swap-repair body (`brief.update` with an applied `dilutor_refresh`) where no client link is re-injected.

### R2-evidence — Scope injection to page/page-repair batches and forbid `.claude/workspaces/` imports in the renderer
- **Evidence:**
  1. `write-satellite-batch` also runs `dilutor_choice`, `chrome`, and `display` units (`write-satellite-batch/SKILL.md` frontmatter `batch.units`/`batch.repairs`), which write no `evidence/<slug>.json`; `write-satellite-content/test/writer-contract-context.test.ts:294-299` pins that page-only instructions stay out of `dilutor_choice` batches.
  2. `context-build.ts` sits in the `inject-context` module graph, which runs against private fixture copies without a `.claude/workspaces/` tree (`gate-repairs.ts:237-240`). Importing `assemble-page.ts` or `content-weaver-contract.ts` into `context-build.ts` would pull `.claude/workspaces/seo/...` imports into `inject-context` and break private-copy tests.
- **Exact correction:** Add to `design.md` (`## Leaf architecture`) that `context-build.ts` injects the rendered evidence-draft block only when a `write-satellite-batch` handoff carries at least one page unit or `PAGE_REPAIR_KINDS` repair, and that the schema renderer reads `page-evidence.schema.json` directly via `node:fs` with zero `.claude/workspaces/` imports.

---

## `batch-scratch/per-batch-scratch` (#880)

### R1-scratch — Unbounded `rmSync` safety gap and unnamed schema/type owned surfaces
- **Evidence:**
  1. `.claude/hooks/types/index.ts:HandoffOutputs` (`:237-241`) has no `scratch_dir?: string`, and `.claude/hooks/validation/validate-handoff-schema.ts:validateOutputPaths` (`:1467-1508`) validates only `log_path` and `deliverable_dir` (never `scratch_dir`).
  2. `design.md` (`## Leaf architecture`) instructs `skill-completion.ts:completeDispatchResult` to delete `handoff.outputs.scratch_dir` without specifying a path-prefix guard. Without validating `outputs.scratch_dir` in `validateOutputPaths` AND verifying in `skill-completion.ts` that the resolved canonical path is a strict child of `<repoRoot>/.temp/batch-scratch/`, a malformed or hand-edited handoff naming `outputs.scratch_dir: "/"` or `"src/"` becomes an arbitrary directory deletion on completion.
- **Exact correction:** Name `.claude/hooks/types/index.ts` (`HandoffOutputs`) and `.claude/hooks/validation/validate-handoff-schema.ts:validateOutputPaths` (`:1467-1508`) in `design.md` (`## Leaf architecture`, Owned surfaces) with strict `.temp/batch-scratch/<id>/` prefix + `validatePathSecurity` validation, require `skill-completion.ts:completeDispatchResult` to refuse `rmSync` outside `<repoRoot>/.temp/batch-scratch/<child>`, and add a refusal case for an out-of-root `outputs.scratch_dir` to `brief.md` (`## Done-criteria` #1 or #4).

### R2-scratch — Stale file-overlap list and already-answered open question in `design.md`
- **Evidence:** `design.md` (`## Leaf architecture`, Exclusions) still lists `batch-lane.ts` as overlapping with `script-outcome-sidecar`, although cleanup moved out of `batch-lane.ts sync` into `skill-completion.ts` (and `pretool-skill.ts` creates `outputs.scratch_dir`). `design.md` (`Open for the plan`) also asks how repair-round handoffs reach `batchHandoffJson`, which is already answered on `main`: `batch-lane.ts:repair` (`:644`) calls `emitHandoffs` (`:163-202`), which calls `batchHandoffJson` (`:170`).
- **Exact correction:** Update Exclusions to list `.claude/hooks/posttool/skill-completion.ts` and `.claude/hooks/pretool/pretool-skill.ts` (not `batch-lane.ts`) as the overlaps with `script-outcome-sidecar`, and drop the answered `Open for the plan` line.
