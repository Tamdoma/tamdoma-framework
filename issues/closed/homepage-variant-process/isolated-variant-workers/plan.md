# Plan: isolated-variant-workers (slot B synthesis, debate no)

Direct synthesis from brief.md + design.md. No positions/rebuttals (state.yaml `debate: "no"`).
Brief/design agree; no conflict note needed. Credentials: none, no env check.

## Read-first

1. `.claude/skills/design-variant-batch/SKILL.md` — current batch block + Work turns
2. `.claude/skills/_shared/scripts/inject-context.ts` — batch branch, render, frontmatter type
3. `.claude/skills/_shared/scripts/check-batch-reads.ts` — generic reads validator (no edit expected)
4. `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — manifest/assignments/handoff contract
5. `.claude/skills/design-create-mockup/SKILL.md` — libraries, context_loading, routes, batching
6. `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` — full rewrite base (1-297)
7. `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` — Step 2 only
8. `.claude/skills/design-create-mockup/kit/contracts.md` + `kit/quickref.md` + `kit/pattern-mockup-template.html`
9. `issues/chart/design-homepage-variants/sources/motion-techniques.md` + `issues/chart/design-homepage-variants/slots/motion-design-merged.md` (F15 corrections)
10. `.claude/hooks/infrastructure/hook-state-tracking.ts` (claimSlotDispatch 112-131, resolveDispatchIdentity 145-151, resolveDispatchByAgent 230) + `.claude/hooks/infrastructure/enforcement/engine.ts` (RULE_PRIORITIES 24-40) + `.claude/hooks/types/index.ts` (75-79) + `.claude/hooks/pretool/pretool-bash-astro-init.ts` (133-144) + `.claude/hooks/pretool/pretool-web-surface.ts` (22-29)
11. `.claude/workflow/orchestrator/domain-routing.md` + `.claude/workflow/orchestrator/mini-blueprint-plan.md` + `.claude/workspaces/website/blueprints/local-business-website.md` (phase list/table/Phase 4b)
12. `integrations/lens/README.md` (133,141-145) + `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (53) — Lens-safe rules source

## Decisions

- D1 inject-context `batch.inject`: `Frontmatter.batch` gains `inject?: {create?: string[]}`. In batch branch, for each `work.items[]` create item (no `repair` key, `review_only !== true`), for each key in `inject.create`, read the file named by `item[key]` (repo-relative or repo-absolute with leading `/`, resolved under repo root) and append one `## Unit brief: <unit_id>` section per item after libraries, before subroutines. Repair/review items never injected. Missing key, empty value, or unreadable path exits non-zero with `unit <unit_id> key <key> path <path>`. Keeps existing `--render` slot flow unchanged.
- D2 design-variant-batch frontmatter + Work: `batch.libraries: []`, `batch.inject: {create: [spec_path]}`, `batch.reads.create: [tokens_path, content_files, ia_path]`. Keep `batch.units.variant`, `batch.repairs.*`, `reads.repair` untouched (sibling-owned). Keep model/effort lines byte-identical. Work section: Turn 1 reads only `batch.reads.create` keys for the one assigned unit (string + every list entry, skip null); Turn 2 writes `output_path` + log. On-demand reads allowed: `asset_paths`, `reference_path`, `.claude/skills/design-create-mockup/libraries/motion-reference.md`. Explicit bans: never read another unit's `spec_path`/`path`, never Read own brief again (already injected), never read manifest/assignments. Never Bash. Follow `design-compose-batch` Work wording pattern, minus repair-turn language.
- D3 fixture layout: new `.claude/skills/design-create-mockup/test/batch-fixtures/` with `manifest.yaml` (envelope `blueprint`, `output_dir` with leading `/`, `units[3]`), `_batch-assignments.yaml` (3 batches, `units_per_batch: 1`), 3 briefs `variant-0N-brief.md` each with a unique marker string (e.g. `ISOLATED-MARKER-ALPHA-01`), `objective.txt`, plus real fact files the manifest points at: `tokens.yaml`, `content/homepage.md` (+`manifest.yaml` if needed), `ia.yaml`, one staged local font file + one `asset_paths` entry + one `reference_path`. One brief lists the staged local font as available. Manifest unit keys exactly: `unit_id, unit_type: variant, path: variant-NN-[slug].html, spec_path, tokens_path, content_files, ia_path, asset_paths, reference_path`. `path` relative to `output_dir`, all others repo-relative (or null for `reference_path` when not reskin).
- D4 motion-reference.md: new `libraries/motion-reference.md`, seeded from `sources/motion-techniques.md` + useful Tier-2/3 snippets from the three deleted engine files, corrected per F15 (complete view-progress formula, opacity + SVG stroke alongside transform/clip-path, one-rAF-pass scoped to bespoke JS only, drop 4.x layout techniques). Written as short examples with capability notes, never a menu/quota. In no `context_loading` target, in no `batch.libraries`. Old files deleted, zero remaining references.
- D5 variant-builder.md rewrite (1-297): input table drops whole-assignments read; process = read injected brief + `tokens_path`/`content_files`/`ia_path` (Turn 1), optional on-demand `asset_paths`/`reference_path`/motion-reference, build, write. States Lens-safe rules (relative or scheme-qualified refs only, allowed extensions `.css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf`, <10 MiB each, no custom cursor/scroll lock/preloader), every section `data-section`, motion CSS/JS inline, capability-chosen native path (`CSS.supports('animation-timeline: view()')` example) + JS fallback, content visible under `prefers-reduced-motion` and JS-off (nothing hidden unless JS ran). Font rule: `google|system|licensed-local|hosted-kit` only when brief lists it available; needed-but-unavailable written `access.status: missing` with owner and run stops at font check; builder never stages binaries. No mandatory template, no 178-200 layout rules, no Google-only rule, no variant-01 special case, no DNA/animation-tier mapping. Keeps `one_of` line 60 untouched (sibling-owned).
- D6 kit edits: `contracts.md` 31-47 (drop Google-URL-only, keep full token categories), 49-57 becomes functional contract (Lens-safe + data-section + inline motion + delivery note), 69-89 per-variant checklist (drop CDN-resilience/Tier/Google lines, add Lens-safe/inline-motion/font-note/capability/reduced-motion/JS-off lines), 107 same CDN drop for page checklist. `quickref.md` 6-8 bindings + 62-64 load rules point at motion-reference on demand only. `pattern-mockup-template.html` header labelled optional example, Google Fonts 8-9 removed, all refs relative or scheme-qualified.
- D7 page surfaces: `page-builder.md` 198,242 + `page-assembler.md` 208 reworded to reuse the chosen variant's own carried code, dropping `animation-strategy.md` CDN-resilience citations. No other lines.
- D8 hook rule `variant-builder-no-browser`: `appliesTo: {tools: [Bash, mcp__claude-in-chrome__*], phase: pre}` (prefix match on browser MCP). Run order: (1) if `context.agentId` set, `resolveDispatchByAgent(sessionId, agentId)` → `resolveDispatchIdentity` → block when worker is `design-variant-batch`; (2) if no bound dispatch and agent unbound, scan session `slot_dispatches` for claimed-unbound `worker: design-variant-batch` → block and name pending `slot` + `handoff_path`. All else allow. Register in `engine.ts` RULE_PRIORITIES in critical block (10-19, e.g. 15). Block message names rule id + pending dispatch.
- D9 agentId plumbing: `hooks/types/index.ts` `EnforcementContext` gains `agentId?: string`. Both `pretool-bash-astro-init.ts` and `pretool-web-surface.ts` pass stdin `agentId`/`agent_id` (already parsed by `hook-logger.ts` as `agentId`) into `runEnforcement` context. Rule reads `context.agentId` only, never `invocation.raw`.
- D10 tests: new hook test feeds real hook stdin JSON through both entry points (`harness/run-hook.ts` in sandbox) covering 5 cases: bound variant-batch blocked on Bash + on `mcp__claude-in-chrome__navigate`; child Bash after `claimSlotDispatch` before PostToolUse bind blocked; bound `design-compose-batch` allowed Bash; main session (no agentId) allowed; unbound agent with no pending variant dispatch allowed. New `.claude/hooks/tests/direct-variant-route.test.ts` builds 4 direct-mode handoffs from the fixture (planner `variant-planner`, 3 slot handoffs, finalize `variant-finalize`, `rendered-variants`), asserts `validateParallelExecution` accepts prep+batch, and `inject-context.ts --render`/build renders each stage.
- D11 routes + phases: `design-create-mockup/SKILL.md`: delete `homepage-variants` route, keep `variant-planner: [prep/variant-planner]`, add `variant-finalize: [finalize/variant-assembler]`; `units_per_agent_per_round: 1`; delete engine `context_loading` entries, keep `landing-variants` untouched. `domain-routing.md:23` four stages: `design-create-mockup route variant-planner` → three `design-variant-batch` slot dispatches → `design-create-mockup route variant-finalize` → `test-audit-design-impeccable route rendered-variants`. `mini-blueprint-plan.md` 16-27 optional phase `route`, 97-99 phase may name declared route. Three website blueprints: `mockups-prep` (design-create-mockup, scope prep, route variant-planner) → `mockups` (design-variant-batch, scope execution, parallelizable) → `mockups-finalize` (design-create-mockup, scope finalize, route variant-finalize); update phase lists + tables + Phase 4b/4e sections only on owned lines.
- D12 injected-bytes: script renders the fixture handoff once on base commit (detached git worktree) and once after change, counting bytes per injected source (quickref, contracts, principles, libraries, subroutine, unit brief). Writes `.temp/homepage-variant-process/isolated-variant-workers/injected-bytes.json` as `{sources: [{name, base_bytes, after_bytes}], workers: [{unit_id, model: {declared, effective, evidence}, effort: {...}}]}`. `declared` from `design-variant-batch/SKILL.md` frontmatter; render-only run sets `effective: unavailable`, `evidence: null`. No byte target.

## Interfaces (literals)

- Manifest: `blueprint` (repo-relative), `output_dir` (repo-absolute, leading `/`), `units[]` with `unit_id, unit_type: variant, path: variant-NN-[slug].html, spec_path, tokens_path, content_files, ia_path, asset_paths, reference_path`. Only `path` rebased by generator.
- Generator: `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <fixture>/manifest.yaml <fixture>/_batch-assignments.yaml .temp/homepage-variant-process/isolated-variant-workers/handoffs fixture__mockups 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`
- Batch: `batch.inject: {create: [spec_path]}`, `batch.reads.create: [tokens_path, content_files, ia_path]`, heading `## Unit brief: <unit_id>`.
- Brief path: `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief.md`. Free Markdown, never parsed.
- Variant output: `[output_path]/variant-NN-[slug].html` + `[output_path]/assets/`, `data-section` per section, relative/scheme-qualified refs, assets allowlist + 10 MiB cap above, no cursor/scroll-lock/preloader.
- Font note: `<script type="application/json" id="font-delivery">{"assets_root":"assets","fonts":[...]}</script>`, entry = `{family, roles, faces[{weight_min, weight_max, style}], variable_axes[{tag,min,max}], language_coverage[], source: local|provider-embed|google|system, files[{path,weight_min,weight_max,style}], embed_url|null, license_evidence, access:{status: granted|missing|not-needed, evidence, owner: client|operator}, chosen_by: client|variant}`.
- Motion: inline style/script, capability check picks native else JS, hidden content only after JS ran, `prefers-reduced-motion: reduce` visible.
- Hook: id `variant-builder-no-browser`, `EnforcementContext.agentId?: string`.
- Phases/routes: `mockups-prep, mockups, mockups-finalize`; `variant-planner, variant-finalize`; direct ends `rendered-variants`.
- Bytes: `{sources: [{name, base_bytes, after_bytes}], workers: [{unit_id, model: {declared, effective, evidence}, effort: {declared, effective, evidence}}]}`.

## Acceptance (maps brief 1-19)

- A1 batch skill block + Work allow/on-demand/sibling bans, model/effort unchanged.
- A2 inject supports `batch.inject` create-only, type + heading + non-zero dangling error naming unit/key/path.
- A3 each of 3 rendered slot contexts has own marker, no sibling marker, has `build/variant-builder` + contract, has zero text from the 4 deleted docs.
- A4 fixture shape + exact generator command writes 3 one-item handoffs.
- A5 `check-batch-reads.ts design-variant-batch` exits 1 on missing `tokens_path` / dangling `ia_path`.
- A6 5 deletes + new motion-reference in no target + grep over owned files empty.
- A7 variant-builder Lens-safe/data-section/inline/capability/JS-path/reduced/JS-off/note, no template/layout/Google-only/assignments-read.
- A8 font choice rule + missing halt + never-stage + fixture staged-font brief renders font name.
- A9 template labelled optional, relative/scheme refs only.
- A10 rule blocks Bash + browser MCP for bound variant-batch and for unbound-during-pending-window, message names dispatch.
- A11 agentId in context type + both pretools pass stdin agentId.
- A12 5 hook stdin cases through both entry points.
- A13 routes delete/keep/add + assembler Step 2 globs top-level `variant-*.html`, ignores `assets/`.
- A14 domain-routing 4 stages + mini-blueprint optional route + planner stays forked leaf.
- A15 direct-variant-route test builds 4 handoffs, parallel validation accepts, all stages render.
- A16 three blueprints prep/execution/finalize with matching tables + Phase 4b lines.
- A17 injected-bytes.json shape + base/after + declared/effective/evidence, no target.
- A18 `hooks:verify, skills:scan, contracts:verify, sections:scan, framework:verify` exit 0 + regenerated coverage committed.
- A19 one e2e command (handoffs + 3 renders), artifacts under `.temp/...`, report names path + exit.

## Ordered checklist

1. Fixture `.claude/skills/design-create-mockup/test/batch-fixtures/` (manifest, _batch-assignments, 3 briefs+markers, objective, tokens/content/ia/asset/reference/staged-font files) → A4. Verify: exact generator command writes 3 handoffs, one `work.items` each.
2. `.claude/skills/_shared/scripts/inject-context.ts` (type 27-32, batch branch, `## Unit brief` render, dangling fail) → A2,A3. Verify: `--render meta-batch-slot-<n>` on 3 handoffs; marker isolation + subroutine + contract present, 4 deleted-doc strings absent.
3. `.claude/skills/design-variant-batch/SKILL.md` (batch block, Work rewrite, model/effort untouched) → A1. Verify: frontmatter grep + Work text bans/allow-list.
4. Negative reads check (no code change expected) → A5. Verify: `check-batch-reads.ts design-variant-batch` exit 1 on 2 crafted items files.
5. New `libraries/motion-reference.md` + delete `motion-patterns, gsap-patterns, animation-strategy, variant-html-template` → A6 part. Verify: file exists as examples, in no `context_loading`.
6. `.claude/skills/design-create-mockup/SKILL.md` (description, engine→motion-reference, context_loading deletes, `units_per_agent_per_round: 1`, routes, template ref 282) → A4 part,A6 part,A13 part. Verify: `skills:scan` + route grep.
7. `subroutines/build/variant-builder.md` rewrite → A7,A8. Verify: banned strings absent (template/layout/Google-only/assignments-read), required rules present, font halt + note schema present.
8. `kit/contracts.md, kit/quickref.md, kit/pattern-mockup-template.html` → A6 part,A7 part,A9. Verify: contract/checklist text, quickref bindings, template label + ref scan.
9. `subroutines/build/page-builder.md` (198,242) + `subroutines/finalize/page-assembler.md` (208) reword → A6 part. Verify: no `animation-strategy` refs.
10. `subroutines/finalize/variant-assembler.md` Step 2 (79-87) → A13 part. Verify: glob top-level `variant-*.html`, ignore `assets/`.
11. Delete `subroutines/phases/whole-skill-homepage-variants.md` → A6 part,A13 part. Verify: `grep -rn "gsap-patterns|motion-patterns|animation-strategy|variant-html-template|whole-skill-homepage-variants"` over owned files empty.
12. `.claude/hooks/types/index.ts` + `pretool-bash-astro-init.ts` + `pretool-web-surface.ts` + new `infrastructure/enforcement/rules/variant-builder-no-browser.ts` + `infrastructure/enforcement/engine.ts` registration → A10,A11. Verify: `hooks:typecheck`.
13. Hook stdin test + `tests/direct-variant-route.test.ts` (+`checksums.json` regen if required) → A12,A15. Verify: `bun test` files + `hooks:selftest`.
14. `.claude/workflow/orchestrator/domain-routing.md` + `mini-blueprint-plan.md` → A14. Verify: text grep for 4 stages + optional route.
15. Website blueprints ×3 (phase lists, tables, Phase 4b/4e owned lines) → A16. Verify: phase grep + table rows.
16. `.temp/homepage-variant-process/isolated-variant-workers/injected-bytes.json` (base-worktree + after renders) → A17. Verify: JSON shape, declared from SKILL.md, effective unavailable/null.
17. E2E bundle (one command: handoffs + 3 renders + bytes) + `hooks:verify, skills:scan, contracts:verify, sections:scan, framework:verify` + commit regenerated `tests/context-loading-coverage.md` → A18,A19. Verify: exit codes + artifact paths.

## Docs affected (one line each)

- [agent] `.claude/skills/design-variant-batch/SKILL.md` — batch block + Work isolation rewrite.
- [agent] `.claude/skills/design-create-mockup/SKILL.md` — libraries/routes/batching/template-ref updates.
- [agent] `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` — full Lens-safe/font/motion rewrite.
- [agent] `.claude/skills/design-create-mockup/kit/contracts.md` — functional contract + checklists.
- [agent] `.claude/skills/design-create-mockup/kit/quickref.md` — bindings + load rules.
- [agent] `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html` — optional-example label + relative refs.
- [agent] `.claude/skills/design-create-mockup/libraries/motion-reference.md` — new on-demand examples reference.
- [agent] `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` — drop engine citations.
- [agent] `.claude/skills/design-create-mockup/subroutines/finalize/page-assembler.md` — drop engine citation.
- [agent] `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` — Step 2 glob only.
- [agent] `.claude/skills/design-create-mockup/test/batch-fixtures/*` — new fixture (manifest/assignments/briefs/objective/facts).
- [agent] Deleted: `libraries/motion-patterns.md` — removed engine library.
- [agent] Deleted: `libraries/gsap-patterns.md` — removed engine library.
- [agent] Deleted: `libraries/animation-strategy.md` — removed engine library.
- [agent] Deleted: `libraries/variant-html-template.md` — removed mandatory shell.
- [agent] Deleted: `subroutines/phases/whole-skill-homepage-variants.md` — removed whole-skill route (this leaf only).
- [human] `.claude/workflow/orchestrator/domain-routing.md` — direct-mode 4 stages.
- [human] `.claude/workflow/orchestrator/mini-blueprint-plan.md` — optional phase route.
- [human] `.claude/workspaces/website/blueprints/local-business-website.md` — mockups 3-phase split.
- [human] `.claude/workspaces/website/blueprints/national-brand-website.md` — mockups 3-phase split.
- [human] `.claude/workspaces/website/blueprints/ecommerce-website.md` — mockups 3-phase split.
- [human] `.claude/hooks/tests/context-loading-coverage.md` — regenerated by hooks:verify.

## Verification (concrete)

- `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <fixture>/manifest.yaml <fixture>/_batch-assignments.yaml .temp/homepage-variant-process/isolated-variant-workers/handoffs fixture__mockups 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch` → 3 handoffs, one item each.
- `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-<n> <handoff>` ×3 → own-marker-only + subroutine + contract, no deleted-doc text.
- `bun .claude/skills/_shared/scripts/check-batch-reads.ts design-variant-batch <items>` → exit 1 on 2 negative cases.
- `grep -rn "gsap-patterns|motion-patterns|animation-strategy|variant-html-template|whole-skill-homepage-variants"` over owned files → empty.
- Hook stdin cases via `harness/run-hook.ts` through both pretools → 5 verdicts as A12.
- `bun run hooks:verify && bun run skills:scan && bun run contracts:verify && bun run sections:scan && bun run framework:verify` → all 0.
- E2E one-liner (handoffs + 3 renders + bytes) → artifacts under `.temp/homepage-variant-process/isolated-variant-workers/`, report names path + exit.

## Open limitation

- While a `design-variant-batch` slot dispatch is claimed but unbound, any unbound agent in the same session is blocked on Bash/browser; window ends at PostToolUse bind, message names the dispatch.
- Injected bytes measure prompt injection only; files-loaded/token/cache/wall/repairs belong to the e2e-proof run per K4-A, and no byte target is set.

## Dependency

- Blocked-by `rendered-variant-review`: final green of A15 re-renders the `rendered-variants` route after that leaf lands (route exists today, sibling owns its final shape). All other criteria verify standalone.

## Implementation notes (2026-09-23)

- Workers run only `test_changed` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`. Refines D10/D12 verification split (B runs full suite after last worker).
- Five sequential workers in one worktree, brief order 1→5; each brief owns only its files and reruns `test_changed` before returning. Refines ordered checklist execution.
- `checksums.json` regen (if `hooks:verify` requires it) is the last write to the hook tree, after all hook/test edits. Refines checklist step 13.
- `.temp/homepage-variant-process/isolated-variant-workers/` artifacts are evidence only, never committed; `implementation/report.md` lives only in the registered checkout leaf folder, never on the branch under `issues/`. Refines D12/A19.

## Repair notes (check.fix r1, 2026-09-23)

- D2 correction (reviews A-F1 + B-F1): Turn 1 reads are mode-aware — a unit with a `repair` field reads the `batch.reads.repair` keys, else the `create` keys — and Turn 2 restores the repair sentence (read existing artifact at `path`, change only what `repair.items` flags). Repair units get no injected brief (D1 unchanged), so the no-re-read rule applies to create units only; repair units Read their revised `spec_path`. Mirrors `design-compose-batch` wording. Honors the `rendered-variant-review` exclusion (behavior preserved, frontmatter untouched).
- D2 wording (review A-N3): the never-read ban excepts the named on-demand motion reference alongside `work.items`-named paths.
- D6 scope (review A-N1): per-variant checklist keeps a content-first line, reworded to staged `asset_paths` (what the builder sees); assembler-side `asset_map` validation (sibling steps) untouched.
- D1 path semantics (review A-N2, latent): inject-loop resolution aligns with `check-batch-reads.ts` for leading-slash paths (repo-relative); shared helper and handoff resolution untouched.
