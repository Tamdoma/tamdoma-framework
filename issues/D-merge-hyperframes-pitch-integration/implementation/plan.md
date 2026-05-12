# Implementation Plan: Hyperframes Pitch Integration

## Inherited Intent Snapshot

**Requested change.** Add a Hyperframes integration to the Tamdoma framework as the rendering engine behind a new `pitch` workspace whose first blueprint produces a client-facing pitch presentation (Wiebe-toned Astro page with interleaved Hyperframes clips narrated via ElevenLabs).

**Execution outcome sought.** A working `client-pitch-presentation` blueprint that one operator can invoke end-to-end. The blueprint sequences `setup` → `outline` → `pitch-copy` → `narration-synthesis` → `composition` → `render` → `assemble` → `publish` → `deploy`, with checkpoint pauses, a billable-boundary gate before the first paid ElevenLabs call, and atomic staged publish after full-assembly approval. First dogfood produces a deployed Tamdoma audit pitch under a Tamdoma subdomain.

**Why this implementation matters now.** Pitching is the highest-leverage workflow an agency runs and the framework has zero coverage of it today. The four prerequisite contract loosenings (integration umbrella discriminated-union rewrite, shared-library promotion, deploy-skill generalization with required `deploy_mode`, browser-policy exception) are forced by Hyperframes but benefit every future tool of similar shape.

**Constraints and exclusions.** Inherited from `../planning/plan.md` `## Scope` and `## Non-Goals`. Highlights:
- v1 ships local-render only.
- No HeyGen avatars; Hyperframes + ElevenLabs only.
- One genre per run.
- No `admin-update-integration` skill.
- No `robots.txt` mutation; noindex via per-page `<meta>` + `X-Robots-Tag` header.
- Folder-grouping of integrations (`integrations/api/<slug>/`) rejected; Codex hybrid adopted (flat product roots + explicit `kind` + per-shape docs + per-shape `_internal/`).
- `deploy_mode` required; no default. Satellite-network call site migrated in the same pass.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. No transient fallback rules (no parser bridge), no architecture-reopening escape hatches in the plan. The four prerequisite workstreams ship before the pitch pipeline consumes them.

**Execution trigger.** Planning synthesis was approved on 2026-05-12. Implementation drafting and rebuttal rounds complete. Synthesis approval advances the issue from `I-synth-hyperframes-pitch-integration/` to `I-ready-hyperframes-pitch-integration/` in both main checkout and active worktree.

## Implementation Scope

This brief is the single execution contract for the issue. The seven decisions the planning brief explicitly punted to implementation are now resolved:

1. **Workstream execution order.** `E.0` → `E.1` (two commits) → `D` → `F` → `G-partial` → `A` → `B+C parallel` → `G-remainder` → `H`. Detailed below under `## Ordered Execution Structure`.
2. **Branching.** One implementation branch with workstream-sliced commits. Not three separate PRs. Reference-index coherence across this cross-cutting issue is the anchor; a single merge event is the right shape.
3. **Migration commit shape inside Workstream E.** Two commits along no-behavior-change boundaries. Commit 1 is a pure file move + import rewrites (no semantic change). Commit 2 is the discriminated-union runtime migration with explicit `kind` in every config, Hyperframes bridge files, doc split, `verify.ts:30` update, and tests. Missing `kind` is a hard validation error from the moment of commit 2. No parser bridge.
4. **Concrete file moves.** `profile.ts` and `session.ts` move under `_internal/http-runner/`. `types.ts`, `config.ts`, `registry.ts`, `errors.ts`, `ssh.ts`, `ssh.test.ts` stay at `_internal/` top level. `_internal/cli-shellout/` is created only if a real helper emerges during commit 2 drafting; empty folders are not created.
5. **Satellite-network migration mechanics.** Workstream F opens with ordered fact-finding: read `.claude/workflow/orchestrator/input-manifest.md` and inspect whether a live `phase-input-map.json` (or equivalent map) is the orchestrator-consumed phase-input surface today. If yes, migrate via that map. If no surface exists, add the smallest durable orchestrator-supported phase-input surface (a blueprint-phase `inputs:` block plus the manifest/schema/runtime/test changes needed to honor it). Either way, every existing call site of `dev-cf-pages-deploy` carries `deploy_mode` explicitly after the workstream; no hidden defaults survive.
6. **Package-identity verification mechanics.** Operator manual check (read upstream `heygen-com/hyperframes` source) plus automated `npm view <package> name version bin` probe. Both required. Verified package + binary name baked into `integrations/hyperframes/config.yaml`, root `package.json`, `integrations/hyperframes/SETUP.md`, `integrations/hyperframes/README.md`, and `dev-create-pitch/subroutines/media/render-clip.md`. No parameterization, no fallback list — the invocation pattern matches the verified binary exactly.
7. **Dogfood plan.** Subdomain mode, genre `audit`, against `reports.tamdoma.<tld>` (or operator-named). Eight verifiable success criteria locked under `## Workstream H — Verification + Dogfood`. The dogfood is the merge gate.

## Non-Goals

Inherited from `../planning/plan.md` `## Non-Goals` and `## Out of scope`. The implementation phase does not re-litigate any locked fork. Specifically:

- No alternate integration shape encoding. The `kind` discriminator inside flat product roots is locked.
- No `deploy_mode` default at any layer.
- No subroutine-level dispatch of sibling skills. Cross-skill ownership lives at blueprint phases only.
- No `# Simpler Alternative` section. Architecture-reopening fallbacks (skip the `_internal/` split, shell out directly to Wrangler, absorb pitch copywriting back into `dev-create-pitch`) reopen planning forks and are off-limits as pre-authorized escape hatches. If implementation hits a real blocker, the workflow's blocked-state rule applies: `Status: Blocked` + `Blocked by: <reason>` + `Unblocks when: <condition>`, plus a user check-in. Implementation-level deferrals (like `_internal/cli-shellout/` staying empty for v1 if no helper emerges) live in-line in their workstream descriptions, not as a top-level fallback section.

## Deliverables

Inherited from `../planning/plan.md` `## Deliverables` (items 1 through 44 plus sub-items 37a, 37b, 38a, 38b, 40a–40f). The implementation phase produces:

- The ordered execution structure below (no longer "to be picked"; locked).
- Workstream-sliced commits along the order; one merge event.
- The actual code changes per the Deliverables list, anchored to each commit in this brief.
- The actual verification per `## Workstream H — Verification + Dogfood`.
- A passing first dogfood run.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every checked commit honest: commit 1 of Workstream E is a pure file move with passing tests; commit 2 introduces the discriminator with explicit `kind` everywhere and no transient fallback rules.

The four contract loosenings are load-bearing prerequisites; the pitch pipeline is the consumer. Ordering is locked: prerequisites first, consumer second. Inside each workstream, decisions that don't affect other workstreams (e.g., whether `_internal/cli-shellout/` carries a helper for v1) are implementation-level outputs of that workstream's drafting, not pre-committed plan items.

## Ordered Execution Structure

One branch, workstream-sliced commits. The order:

| Position | Workstream | Notes |
|---|---|---|
| 1 | **E.0 — Package identity preflight** | External lookup; runs concurrently with E.1 commit-1 drafting. Resolves canonical npm package name, binary name, version, install mechanism against upstream `heygen-com/hyperframes`. `npm view <package> name version bin` automated probe confirms. No code touched yet. |
| 2 | **E.1 commit 1 — `_internal/http-runner/` file move** | Pure file move: `integrations/_internal/profile.ts` → `integrations/_internal/http-runner/profile.ts`; `integrations/_internal/session.ts` → `integrations/_internal/http-runner/session.ts`. Every import inside `integrations/` is rewritten via the `Grep` sweep below. `IntegrationConfig`, `validateIntegrationConfig`, `loadRegistry`, `verify.ts` are unchanged in this commit. All existing tests pass. `bun run integrations:verify` passes. `lens` and `seo-spider` continue to function. No `kind` discriminator yet. |
| 3 | **E.1 commit 2 — Discriminated-union runtime + config migration + Hyperframes bridge + doc split** | The load-bearing contract change. `IntegrationConfig` becomes a proper discriminated union. `validateIntegrationConfig`, `loadRegistry`, and `verify.ts` rewrite as `kind`-dispatchers. `lens` and `seo-spider` configs migrated to declare `kind: http-runner` explicitly; `hyperframes/config.yaml` declares `kind: cli-shellout`. Hyperframes bridge files created. Docs split: `integrations/docs/http-runner.md` + `integrations/docs/cli-shellout.md` + rewritten `integrations/docs/README.md` + split `add-integration.md`. `integrations/docs/app-api-contract.md` read-and-decide (see Workstream E checklist). `integrations/verify.ts:30` updated to match the final docs filesystem. Missing `kind` is a hard validation error. Tests cover both shapes and missing-`kind` rejection. |
| 4 | **D — Shared-library promotion** | Independent of E. Move humanizer kit and Wiebe library to `_shared/libraries/`. Update every resolver in `test-audit-backlink-portfolio` and `write-draft-landing-copy`. Update `scripts/verify-validation-fixtures.py`'s hardcoded `kit/humanizer-contract/rules` path to the new shared path. Fixture suite passes after the move; `context_loading: legacy_full` still resolves the Wiebe library. |
| 5 | **F — Deploy-skill generalization + satellite-network migration** | Opens with ordered fact-finding on the orchestrator's phase-input surface (see Workstream F checklist). Adds required `deploy_mode: 'satellite' \| 'pitch'` input + `variants:` block. New `subroutines/phases/per-pitch.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/pitch-preflight.md`. Migrates `.claude/workspaces/seo/blueprints/satellite-network.md`'s `per-site-deploy` phase to carry `deploy_mode: satellite` explicitly. Audits every other call site of `dev-cf-pages-deploy`; migrates each. Satellite-network regression suite passes. |
| 6 | **G-partial — Browser-policy exception + scanner verification** | Adds Hyperframes documented exception to `.claude/docs/browser-default.md`. Verifies no Tamdoma source carries literal `puppeteer` / `playwright` strings. Runs `framework:verify`. If flagged, ships a narrow scanner-side allowlist entry keyed to `integrations/hyperframes/**` and `dev-create-pitch/subroutines/media/render-clip.md` plus a hook-level unit test under `.claude/hooks/tests/`. Must precede pitch-pipeline work — flagging surfaces show up only when the `render-clip` shellout path exists. |
| 7 | **A — Pitch workspace + blueprint** | `.claude/workspaces/pitch/manifest.yaml`, `blueprints/client-pitch-presentation.md`, default `client-pitch-presentation-config.json`, three schemas. Phase list per the planning brief; `write-draft-pitch-copy` and `dev-cf-pages-deploy` are dispatched by their own phases. No subroutine-level dispatch of sibling skills. |
| 8 | **B + C parallel — `dev-create-pitch` and `write-draft-pitch-copy` skills** | B authors the heavyweight `dev-create-pitch` skill with the full subroutine catalog (Deliverables items 7–27). `SKILL.md` carries an explicit **local-planning block** per the heavyweight-pipeline precedent (`dev-cf-pages-deploy`, `test-audit-backlink-portfolio`). C authors the sibling write-skill consuming the shared Wiebe library + Humanizer kit. Authoring in parallel cuts wall-clock; no dependency between the two skills' source files. |
| 9 | **G-remainder — `architecture.md`, `framework-overview.md`, `reference-index.md` full audit** | Final docs pass. `reference-index.md` zero-drift is the merge gate. Cannot run earlier; A/B/C create many files whose entries the index must carry. |
| 10 | **H — Verification + dogfood** | Every regression suite plus the first dogfood. Eight success criteria locked below. The dogfood is the merge gate. |

The detailed checklist for each workstream lives in `../planning/plan.md` `## Detailed Checklist` (Workstreams A through H). Implementation-phase additions to that checklist follow.

## Implementation-Phase Checklist Additions

These items refine or sharpen specific lines in `../planning/plan.md` `## Detailed Checklist` and must be honored by the executing agent.

### Workstream E.0 — Package identity preflight

- [ ] Read upstream `heygen-com/hyperframes` README, `package.json`, CLI usage docs. Record the canonical npm package name, binary name, install mechanism, version range.
- [ ] Run `npm view <verified-package> name version bin` as the automated probe. Confirm the response matches the operator-recorded values. Halt on mismatch.
- [ ] Bake the verified pair into:
  - `integrations/hyperframes/config.yaml` `cli: { package, binary, pinned_version }` block
  - Root `package.json` `dependencies`
  - `integrations/hyperframes/SETUP.md`
  - `integrations/hyperframes/README.md`
  - `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md` (exact verified binary in the invocation pattern)

### Workstream E.1 commit 1 — pure file move

- [ ] Create `integrations/_internal/http-runner/` directory.
- [ ] Move `integrations/_internal/profile.ts` → `integrations/_internal/http-runner/profile.ts` using `git mv`.
- [ ] Move `integrations/_internal/session.ts` → `integrations/_internal/http-runner/session.ts` using `git mv`.
- [ ] `Grep` sweep across `integrations/` for `from './_internal/profile'` and `from './_internal/session'`. Rewrite every match to `from './_internal/http-runner/profile'` and `from './_internal/http-runner/session'` respectively. Concrete file targets (verify each before committing):
  - `integrations/_runner.ts` (lines 8, 10 today)
  - `integrations/lens/index.ts`, `lens/shared.ts`, `lens/commands/{doctor,project,pull,resolve}.ts`
  - `integrations/seo-spider/index.ts`, `seo-spider/shared.ts`, `seo-spider/commands/{doctor,project,pull,resolve}.ts`
  - `integrations/tests/*.test.ts` (any that imports the moved helpers)
- [ ] Confirm `bun install`, `bun run hooks:typecheck`, `bun run integrations:verify`, and `bun test integrations/tests` all pass with no semantic change.
- [ ] Commit message: `integrations: relocate http-runner internals under _internal/http-runner/`.

### Workstream E.1 commit 2 — discriminated-union runtime + config migration + Hyperframes bridge + doc split

- [ ] Update `integrations/_internal/types.ts`: split `IntegrationConfig` into `HttpRunnerIntegrationConfig` (carries `profiles`, `agent_api`, `app`) and `CliShelloutIntegrationConfig` (carries `cli: { package: string; binary: string; pinned_version: string; setup_doc: 'SETUP.md' }`). Exported `IntegrationConfig` is the discriminated union of both keyed on `kind: 'http-runner' | 'cli-shellout'`.
- [ ] Rewrite `validateIntegrationConfig` in `integrations/_internal/config.ts` as a `kind`-dispatcher. Missing `kind` is a hard validation error. No parser bridge, no default.
- [ ] Rewrite `loadRegistry` in `integrations/_internal/registry.ts` as a `kind`-dispatcher. Read `config.yaml.kind` before deciding whether to import `index.ts`. For `cli-shellout`, skip the `index.ts` import and the module-shape validation. Direct-child discovery is preserved (`integrations/<slug>/` still resolves).
- [ ] Rewrite `integrations/verify.ts:38-48`'s registry iteration as a `kind`-dispatcher. For `http-runner`, the existing `commands/{doctor,project,pull,resolve}.ts` + `index.ts` assertions run unchanged. For `cli-shellout`, the loop checks `README.md`, `SETUP.md`, `config.yaml`, `secret-env.md`.
- [ ] Migrate `integrations/lens/config.yaml`: prepend `kind: http-runner` as the first line.
- [ ] Migrate `integrations/seo-spider/config.yaml`: prepend `kind: http-runner` as the first line.
- [ ] Create `integrations/hyperframes/config.yaml` with `kind: cli-shellout` as the first line, plus the verified `cli:` block from E.0.
- [ ] Create `integrations/hyperframes/README.md`, `SETUP.md`, `secret-env.md`.
- [x] **`app-api-contract.md` read-and-decide.** Read `integrations/docs/app-api-contract.md`. Determine whether its content is entirely HTTP-runner agent-API specific (retire + fold into `http-runner.md`) or carries framework-general applicability (preserve at current path or rename to a more accurate name, link from `http-runner.md`). Whichever path is chosen, **update `integrations/verify.ts:30` to match the final docs filesystem**. The verifier-side change is mandatory either way.
- [ ] Rewrite `integrations/docs/README.md` as a short overview that explains the two shapes exist and links to the per-shape contract docs.
- [ ] Create `integrations/docs/http-runner.md` with the full HTTP-runner contract anchored to live runtime lines.
- [ ] Create `integrations/docs/cli-shellout.md` with the full CLI-shellout contract anchored to live runtime lines.
- [ ] Update `integrations/docs/add-integration.md` to split the checklist into HTTP-runner and CLI-shellout sub-checklists.
- [ ] Update `integrations/tests/runner.test.ts` to cover both shapes and assert missing-`kind` fails validation.
- [ ] Add `integrations/tests/hyperframes.test.ts`: register a fixture cli-shellout config; confirm `loadIntegrationConfig`, `loadRegistry`, and `verify.ts` all pass.
- [ ] Add pinned `<verified-package>@<verified-version>` to root `package.json`.
- [ ] Confirm `bun install`, `bun run hooks:typecheck`, `bun run integrations:verify` (all three integrations passing with explicit `kind`), and `bun test integrations/tests` (including the new `hyperframes.test.ts`) all pass.
- [ ] **`_internal/cli-shellout/` decision (implementation-level).** If commit-2 drafting produces a real CLI helper (e.g., a CLI-shape validator that doesn't fit cleanly inline in `_internal/config.ts`), create `integrations/_internal/cli-shellout/` and place the helper there. If no real helper emerges, do not create the folder; an empty folder adds no value.
- [ ] **`ssh.ts` per-file audit (implementation-level).** Read `integrations/_internal/ssh.ts` to determine ownership. If consumed only by HTTP-runner code, move under `_internal/http-runner/` as part of this commit. If kind-agnostic or used by deploy machinery, keep at `_internal/` top level. Conservative default if uncertain: keep at top level.
- [ ] Commit message: `integrations: discriminated-union runtime; add hyperframes (cli-shellout); migrate lens/seo-spider configs to explicit kind`.

### Workstream D — Shared-library promotion

- [ ] Move `.claude/skills/write-draft-landing-copy/libraries/joanna-wiebe-methodology.md` → `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`.
- [ ] Update `write-draft-landing-copy/SKILL.md` `libraries.required.path` to the new shared path.
- [ ] Move `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` → `.claude/skills/_shared/libraries/humanizer-contract/` (all files: INDEX.md, SKILL.md, bibliography, caveat, exceptions, two-pass-audit, wikipedia-signs-of-ai-writing, heuristics/, rules/).
- [ ] Rewrite every resolver path in `test-audit-backlink-portfolio` pointing at `kit/humanizer-contract/...` to the new shared path (`validation/anti-ai-smell`, `validation/source-citation-check`, any fixture INDEX references).
- [ ] **Update `scripts/verify-validation-fixtures.py`'s hardcoded `kit/humanizer-contract/rules` path** to `.claude/skills/_shared/libraries/humanizer-contract/rules`. The verifier script is part of this workstream's edit set, not just its regression surface.
- [ ] Run `scripts/verify-validation-fixtures.py`; confirm zero regression.
- [ ] Confirm `write-draft-landing-copy`'s `context_loading: legacy_full` mode still resolves the Wiebe library at the new shared path.
- [ ] Update `.claude/docs/reference-index.md` to point at the new shared paths and remove the old kit row.

### Workstream F — Deploy-skill generalization

- [ ] **Fact-finding (first step).** Read `.claude/workflow/orchestrator/input-manifest.md` and inspect `.claude/workspaces/seo/blueprints/satellite-network.md` plus any live `phase-input-map.json` (or equivalently named map). Name explicitly: (a) the data surface that carries per-phase input overrides today; (b) the code path that pulls that surface into the dispatched skill's `handoff.inputs`. If the live map is already orchestrator-consumed, use it. If it is referenced but unused, or no map exists, add the smallest durable orchestrator-supported phase-input surface (most likely a blueprint-phase `inputs:` block) plus the manifest/schema/runtime/test updates needed for `deploy_mode: satellite` to be explicit.
- [ ] Add `deploy_mode: 'satellite' | 'pitch'` to `dev-cf-pages-deploy/SKILL.md`'s input manifest as a **required** input. No default.
- [ ] Add a `variants:` block: `deploy_mode == 'satellite'` requires `site_id`, `site_root`, `network_config_path`, `ledger_path`. `deploy_mode == 'pitch'` requires `pitch_id`, `pitch_root`, optional `pitch_ledger_path`.
- [ ] Add new subroutines: `subroutines/phases/per-pitch.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/pitch-preflight.md`. Reuse existing `connectors/wrangler-project` and liveness-verification subroutines.
- [ ] Update `dev-cf-pages-deploy/SKILL.md` Purpose and Subroutines catalog to document both modes.
- [ ] Update `dev-cf-pages-deploy/kit/quickref.md` for both modes.
- [ ] Migrate `.claude/workspaces/seo/blueprints/satellite-network.md`'s `per-site-deploy` phase to carry `deploy_mode: satellite` explicitly through the surface identified by the fact-finding step.
- [ ] Audit every other call site of `dev-cf-pages-deploy` across `.claude/workspaces/`, `.claude/skills/`, `.claude/workflow/`. Migrate each to pass `deploy_mode` explicitly. Zero hidden defaults remain.
- [ ] Run satellite-network regression suite: `bun test .claude/skills/dev-cf-pages-deploy/test`, `bun run test:cast-pbn-status-report`, `bun run test:audit-pbn-network`, `bun run test:satellite-network-blueprint`. All pass after migration.
- [ ] Update `.claude/docs/reference-index.md` description for `dev-cf-pages-deploy`.

### Workstream G-partial — Browser-policy exception

- [ ] Add the Hyperframes documented exception block to `.claude/docs/browser-default.md`. Fields: `surface = '@hyperframes/engine' and 'npx hyperframes render' / 'npx hyperframes preview' shellouts originating from dev-create-pitch`; `reason = third-party rendering engine whose Puppeteer driver is internal to its implementation`; `return path = if Hyperframes upstream adds a CDP-driver attachment mode, migrate to drive through browser-core and retire the exception`; `review date = annual, anchored to Hyperframes' release cadence`.
- [ ] Verify no Tamdoma-authored skill, hook, workflow, or skill-script file mentions `puppeteer` or `playwright` literally. The Hyperframes surface Tamdoma invokes is `npx hyperframes render` — a shellout. Literal forbidden strings should live only in third-party `node_modules/`.
- [ ] If a Tamdoma source line carries the literal forbidden strings (e.g., in a comment explaining the integration), rewrite to avoid the literal.
- [ ] Run `bun run framework:verify`. If the scanner flags the Hyperframes surface despite the above, ship a narrow scanner-side allowlist entry keyed to `integrations/hyperframes/**` plus `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`. Allowlist test (under `.claude/hooks/tests/`) is mandatory if the allowlist ships: asserts the allowlist matches exactly the Hyperframes-specific surface AND rejects an unrelated forbidden-pattern occurrence in a fixture path.

### Workstream A — Pitch workspace + blueprint

Inherited from `../planning/plan.md` `### Workstream A`. No implementation-phase refinements.

### Workstream B — `dev-create-pitch` skill

- [ ] Author `SKILL.md` with frontmatter (name, version, `_schema_version: "3.0.0"`, semantic description, model, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint`, full input manifest including `subroutines` optional array).
- [ ] **Local-planning block.** `SKILL.md` includes an explicit local-planning block alongside the subroutine catalog, matching the heavyweight-pipeline precedent (`dev-cf-pages-deploy`, `test-audit-backlink-portfolio`). The block captures per-invocation planning state (which subroutines fire, which checkpoints apply, which artifacts to expect) at the `SKILL.md` level so leaf subroutines don't re-derive it.
- [ ] Author the subroutine catalog table.
- [ ] Create `kit/quickref.md`.
- [ ] Create each subroutine file under `subroutines/<partition>/<name>.md` per the Deliverables list (items 9–27). Item 27 is `subroutines/finalize/build-deploy-handoff.md` — emits the handoff JSON consumed by the blueprint's `deploy` phase. The phase, not the subroutine, dispatches the deploy skill.
- [ ] Every subroutine ID is two-segment (`<partition>/<name>`).
- [ ] No subroutine spawns a Task against a sibling skill.
- [ ] Add `composition/` partition to `.claude/skills/_shared/subroutines/README.md` (informative-not-exhaustive list addendum).
- [ ] Validate `SKILL.md` against the framework's required-sections checklist.
- [ ] Register the skill in `.claude/docs/reference-index.md`.

### Workstream C — `write-draft-pitch-copy` sibling skill

Inherited from `../planning/plan.md` `### Workstream C`. No implementation-phase refinements.

### Workstream G-remainder — Framework documentation

- [ ] Update `.claude/docs/architecture.md` to describe the loosened integration umbrella and the HTTP-runner vs CLI-shellout shape distinction. Anchor to the runtime discriminator (`kind`).
- [ ] Update `.claude/docs/framework-overview.md` to mention the `pitch` workspace and the `client-pitch-presentation` blueprint.
- [ ] **Full `reference-index.md` audit before adding new entries.** Resolve any drift introduced earlier in the workstream sequence first; then add the new entries for `dev-create-pitch`, `write-draft-pitch-copy`, the `pitch` workspace, the shared-library shared paths, the relocated `_internal/http-runner/` files, the new integration docs, and the Hyperframes integration. Zero drift between live filesystem and index is the merge gate.

### Workstream H — Verification + dogfood

**Regression verification:**

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `bun run integrations:verify` passes against all three integrations (`lens`, `seo-spider`, `hyperframes`) with each declaring `kind` explicitly.
- [ ] `bun test integrations/tests` passes — including `hyperframes.test.ts` and missing-`kind` rejection assertion.
- [ ] `bun run framework:verify` passes after the browser-policy exception is recorded and (if needed) the test-covered scanner allowlist ships.
- [ ] If a scanner allowlist entry shipped, the hook-level unit test under `.claude/hooks/tests/` passes — asserts allowlist matches exactly the Hyperframes-specific surface AND rejects an unrelated forbidden-pattern occurrence.
- [ ] `test-audit-backlink-portfolio` fixture suite (`scripts/verify-validation-fixtures.py`) passes after the humanizer-kit move, resolver-path rewrites, and the hardcoded-path update inside the verifier script itself.
- [ ] `write-draft-landing-copy`'s `context_loading: legacy_full` mode resolves the Wiebe library at its new shared path.
- [ ] Satellite-network regression suite (`test:cast-pbn-status-report`, `test:audit-pbn-network`, `test:satellite-network-blueprint`, plus deploy-skill unit tests) passes after the `satellite-network.md` `per-site-deploy` phase migration.
- [ ] Skill manifests verify: `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-create-pitch` and `bun .claude/hooks/infrastructure/skill-registry.ts manifest write-draft-pitch-copy` both succeed and both skills appear in the catalog.

**First dogfood — eight success criteria (all must pass):**

1. **Checkpoints fire by default.** All four checkpoints (outline / per-clip composition / rendered clips / full assembly) fire. Operator approves each.
2. **Billable-boundary gate fires exactly once.** Before the first ElevenLabs synthesis call. Character-count estimate and dollar estimate both surfaced. Operator confirms Y.
3. **Atomic staged publish lands cleanly.** Every clip renders to `<pitch-root>.staging/`; full-assembly checkpoint approves; staging atomic-swaps into the live `/audit/` URL.
4. **Page renders in a modern browser.** All `<hyperframes-player>` embeds play inline. Narration plays through ElevenLabs UI-cloned voice OR Kokoro fallback per voice config.
5. **Noindex enforced.** The page returns `noindex, nofollow` via `<meta name="robots">` and `X-Robots-Tag: noindex, nofollow` header. Verified via `curl -I` of the deployed URL.
6. **Re-run overwrites cleanly.** Re-running the same dogfood produces a clean overwrite of the live URL. Verified via timestamp comparison of the deployed `index.html` before and after.
7. **Simulated mid-render failure quarantines.** Kill one render shellout via `-9`; the previous successful pitch remains live; the failed staging tree quarantines to `<pitch-root>.failed.<ISO>/`. Verified via inspection of `<pitch-root>/` and `<pitch-root>.failed.<ISO>/` after the simulated kill.
8. **Reference-index zero-drift.** Verified by running the framework's existing index-drift check (or by manual diff against the final filesystem).

The dogfood is a pass/fail gate for `tamdoma-merge-issue`. Any failure routes findings into `## Review Addendum` and rolls the issue to `C-fix`.

**Run the dogfood early in review, not as the final merge-blocker.** Unknown unknowns are likely on the first full pipeline exercise; pulling dogfood forward gives time to amend before approval rather than after.

## Risks

Inherited from `../planning/plan.md` `# Risks` (12 risks) plus the following implementation-phase additions. Each names a concrete failure mode and a concrete mitigation grounded against live repo surfaces.

1. **Workstream E commit-1 leaves an import unrewritten.** Symptom: `bun install` succeeds, `bun run integrations:verify` fails with a "module not found" against the old `_internal/profile` or `_internal/session` path. Likelihood: medium; the sweep across `lens/`, `seo-spider/`, `_runner.ts`, and `tests/` is mechanical but easy to miss one file. Mitigation: before committing, `Grep` `from './_internal/profile'` and `from './_internal/session'` across `integrations/` and confirm zero matches outside `_internal/http-runner/`. The sweep IS the verification.

2. **`integrations/verify.ts:30`'s `app-api-contract.md` hardcode is missed.** Symptom: doc split lands but `verify.ts` still references the old path; `bun run integrations:verify` fails on the next CI run. Likelihood: high without explicit attention; the planning brief itemized `README.md`, `http-runner.md`, `cli-shellout.md`, and `add-integration.md` but did not name `app-api-contract.md`. Mitigation: the Workstream E commit-2 checklist names the read-and-decide step explicitly; whichever path is taken, the verifier line is updated to match the final docs filesystem.

3. **`_internal/ssh.ts` ownership ambiguous.** Symptom: commit 2 moves `ssh.ts` under `_internal/http-runner/` without reading consumers; a non-HTTP-runner consumer breaks. Likelihood: low (framework SSH usage appears deploy-related, not integration-runner-related), but the audit must happen. Mitigation: commit-2 checklist names the per-file audit step. If consumed only by HTTP-runner code, move; otherwise keep at top level.

4. **Phase-input surface not honored by orchestrator.** Symptom: Workstream F's migration adds `inputs: { deploy_mode: satellite }` to `per-site-deploy`, but the orchestrator's Task-envelope construction ignores it. Existing satellite-network deploys silently dispatch without `deploy_mode`; satellite-network regression suite catches the gap. Likelihood: unknown without the fact-finding read. Mitigation: Workstream F opens with named fact-finding on both data surface AND code path; if neither exists, the workstream adds the smallest durable surface alongside the migration, not as a follow-up issue.

5. **Browser-policy scanner allowlist (if needed) keyed too broadly.** Symptom: allowlist matches `integrations/**` instead of `integrations/hyperframes/**`; a future Tamdoma-authored integration that violates Tier-3 silently passes. Likelihood: medium without attention to the test surface. Mitigation: the hook test asserts the allowlist matches exactly the Hyperframes-specific surface AND asserts a fixture forbidden-pattern occurrence in a non-Hyperframes path IS rejected.

6. **Reference-index drift compounds across workstreams.** Symptom: each workstream adds index entries that look correct in isolation but compound into inconsistency by Workstream G-remainder. Likelihood: medium; the index has 100+ entries. Mitigation: Workstream G-remainder begins with a full audit pass against the live filesystem before any new entries are added.

7. **Hyperframes plugin manifest install fails or version-incompatible.** Symptom: dogfood operator follows `SETUP.md`, runs `npx skills add heygen-com/hyperframes`, install fails or installs a version incompatible with the pinned npm package. Likelihood: low for v1 (operators are framework authors), but possible. Mitigation: `subroutines/prep/check-runtime-prereqs.md` confirms the plugin is reachable; halts with a structured error pointing at `SETUP.md` if not.

8. **Dogfood reveals a real bug late in review.** Symptom: code review approves, dogfood runs as the final step, dogfood fails, the branch must be amended after approval. Likelihood: medium; the dogfood exercises every surface for the first time. Mitigation: run the dogfood early in review, not as the final merge-blocker. The dogfood is a draft-state activity that establishes confidence, not an approval-stage rubber stamp.

## Regression Checklist

The regression surfaces this implementation must NOT break:

- `bun run hooks:typecheck`
- `bun run hooks:verify`
- `bun run integrations:verify` (all three integrations, explicit `kind`)
- `bun test integrations/tests` (both shapes + missing-`kind` rejection)
- `bun run framework:verify` (with browser-policy exception recorded; optional test-covered scanner allowlist)
- `scripts/verify-validation-fixtures.py` (after humanizer-kit move + hardcoded-path update)
- `write-draft-landing-copy` `context_loading: legacy_full` resolves Wiebe library at new shared path
- Satellite-network regression suite after `per-site-deploy` phase migration to `deploy_mode: satellite`
- Every other call site of `dev-cf-pages-deploy` after explicit-`deploy_mode` migration
- Skill registry manifests for `dev-create-pitch` and `write-draft-pitch-copy`

## Rollout Notes

- **First dogfood.** Subdomain mode, genre `audit`, against `reports.tamdoma.<tld>` or operator-named. Subdomain is forced by Tamdoma's lack of a `website/` workspace deliverable; `subroutines/prep/select-mode.md` warns and offers to switch if subfolder is picked without `website/` present.
- **Operator setup burden.** `integrations/hyperframes/SETUP.md` documents Node 22 alongside Bun, FFmpeg, headless Chrome, `npx skills add heygen-com/hyperframes` for the operator authoring layer, and the Kokoro-cannot-clone caveat. Dual-runtime expectation is explicit.
- **Backwards-compatibility for existing integrations.** Lens and seo-spider keep their existing paths, commands, and functionality after Workstream E commit 1. After commit 2, they declare `kind: http-runner` explicitly in their `config.yaml`; no other change is visible to consumers.
- **Reference-index discipline.** Zero drift is the merge gate. Workstream G-remainder owns the final audit pass.

## Review Addendum

- Last review date: 2026-05-12
- Checked by agent: Codex
- Checker LLM: Codex GPT-5 session
- Addendum authored by: Codex
- Issue state: D-merge-hyperframes-pitch-integration
- Summary: Codex check-issue review found no remaining blocking implementation findings after static contract review and fresh verification. First dogfood remains explicitly operator-deferred before production reliance.

### Fix Checklist

- [x] No blocking implementation findings remain after the C-fix follow-up.
  - [x] Static contract review confirms the billable-boundary gate, assembly/publish split, pitch deploy handoff/runtime, Direct Mode redirect, app API contract preservation, and cli-shellout runner error ordering align with the plan.
  - [x] Fresh verification passed on 2026-05-12: `bun run integrations:verify`, `bun test integrations/tests`, `bun test ./.claude/skills/dev-cf-pages-deploy/test`, `bun run hooks:typecheck`, `bun run skills:scan --json`, `bun run hooks:verify`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`, `bun run test:audit-pbn-network`, `bun run test:cast-pbn-status-report`, and `bun run framework:verify`.
- [x] **High: The billable-boundary gate is scheduled before approved narration scripts exist.** Fixed by moving `prep/estimate-narration-cost` from `setup` into the `narration-synthesis` phase immediately before `media/synthesize-narration`, after outline and pitch-copy have produced the approved script surface.
  - [x] Move `prep/estimate-narration-cost` to the `narration-synthesis` phase immediately before `media/synthesize-narration`.
  - [x] Ensure the billable-boundary gate still fires exactly once before the first paid ElevenLabs call (Workstream H success criterion 2).
- [x] **High: The full-assembly checkpoint cannot approve before atomic publish.** Fixed by splitting the blueprint into checkpointed `assemble` (`finalize/assemble-pitch-page`) and post-approval `publish` (`finalize/atomic-publish`, `finalize/build-deploy-handoff`) phases.
  - [x] Split `assemble` into two phases: a checkpointed `assemble` phase that runs `finalize/assemble-pitch-page` only and a post-approval `publish` phase that runs `finalize/atomic-publish` + `finalize/build-deploy-handoff`.
  - [x] Verify Workstream H success criterion 3 against the new phase shape: rendered staging → checkpoint approval → atomic swap → deploy handoff write → deploy phase consumes it.
- [x] **High: Pitch deploy handoff and deploy contract do not provide enough information to execute pitch deployment.** Fixed by expanding the pitch deploy handoff and `dev-cf-pages-deploy` pitch variant to carry `outputs.log_path`, `pitch_deploy_mode`, `target_project_name`, `hosting_account_label`, `cf_account_id_env`, `cf_api_token_env`, `target_host`, and subfolder `target_path`; then adding an executable `scripts/run-per-pitch.ts` path through `scripts/deploy-core.ts`.
  - [x] Extend `subroutines/finalize/build-deploy-handoff.md` to emit `outputs.log_path`, plus the pitch deploy mode (`pitch_deploy_mode: subfolder | subdomain`), target project name, hosting-account label, and target domain or subdomain host.
  - [x] Add the corresponding required inputs to `dev-cf-pages-deploy/SKILL.md`'s `pitch` variant block.
  - [x] Tighten `dev-cf-pages-deploy/subroutines/phases/per-pitch.md` so step 4 names the inputs it consumes.
  - [x] Add or document the executable pitch deploy runtime path so `deploy_mode: pitch` can actually run through the Cloudflare deploy primitives without the satellite-only parser rejecting it.
  - [x] Add subfolder `target_path` semantics so `pitch_deploy_mode: subfolder` verifies the assembled artifact and liveness URL at the intended URL subtree.
  - [x] Make `runPerPitchDeploy` either implement `pitch_deploy_mode: subfolder` with the correct subfolder URL/path semantics or reject that mode before mutation.
- [x] **High: `dev-create-pitch/subroutines/phases/per-pitch.md` Direct Mode bypasses blueprint-level sibling skill dispatch and contradicts the locked architecture.** Fixed by changing `phases/per-pitch` into a typed `NEEDS_BLUEPRINT_DISPATCH` halt that redirects whole-pitch execution to the `pitch/client-pitch-presentation` blueprint.
  - [x] Rewrite `phases/per-pitch.md` to halt with `NEEDS_BLUEPRINT_DISPATCH` instructing the operator to invoke the `client-pitch-presentation` blueprint instead of Direct Mode.
  - [x] Update `SKILL.md` catalog row for `phases/per-pitch` to match the halt-and-redirect behavior.
  - [x] Static inspection confirms `phases/per-pitch` no longer describes a pitch path that bypasses `write-draft-pitch-copy`.
- [x] **Medium: `integrations/docs/app-api-contract.md` read-and-decide step half-executed.** Fixed by preserving the file as the HTTP-runner app-side contract, linking it from `integrations/docs/http-runner.md`, and restoring the existence check inside `integrations/verify.ts`.
  - [x] Read `integrations/docs/app-api-contract.md` end-to-end and preserve it as a linked HTTP-runner contract.
  - [x] Update `integrations/tests/hyperframes.test.ts` so its temp repo includes `integrations/docs/app-api-contract.md` and invokes `integrations/verify.ts` against that fixture.
  - [x] Re-run `bun run integrations:verify` after the decision lands.
- [x] **Medium: Workstream-sliced commits promised by the merged plan were not delivered.** Resolved as a documented plan deviation rather than a history rewrite: this worktree follows the framework's active issue-flow convention of accumulating an implementation patch and finalizing it as one issue change, matching recent finalize-implementation precedents. The original bisectability benefit is accepted as not realized for this issue.
  - [x] Document the deliberate deviation and accept the loss of intra-issue bisectability.
- [x] **Low: `integrations/_runner.ts` error-message ordering for cli-shellout integrations.** Fixed by loading config and rejecting non-HTTP-runner integrations before command lookup.
  - [x] Reorder the runner so the `config.kind !== 'http-runner'` check fires before the `module.commands[command]` lookup.
- [ ] **Informational: Untracked `issues/satellite-network/06-integration/D-merge-satellite-network-blueprint-orc/planning/plan.md` exists in the worktree.** Likely cruft from an unrelated workflow leaked into this worktree. Not part of this issue's deliverables.
  - [ ] Operator: investigate origin and either move to its rightful issue root or remove.
- [ ] **Residual risk: first dogfood remains deferred by operator decision.**
  - [ ] Dogfood evidence for the eight Workstream H success criteria remains a post-check operator risk item before relying on this workflow in production.

### Completion Checklist

- [x] Hyperframes package identity was verified with `npm view hyperframes name version bin --json` and baked into config/docs/render invocation as `hyperframes@0.6.0` with binary `hyperframes`.
- [x] `integrations/_internal/profile.ts` and `session.ts` were moved under `_internal/http-runner/`, with runner imports updated.
- [x] Integration configs now use explicit `kind`, and missing `kind` is covered by `integrations/tests/runner.test.ts`.
- [x] CLI-shellout registry/verification does not require `index.ts` or `commands/`, and Hyperframes has `README.md`, `SETUP.md`, `config.yaml`, and `secret-env.md`.
- [x] Shared Joanna Wiebe and humanizer-contract libraries were promoted under `.claude/skills/_shared/libraries/`, with resolver references updated.
- [x] `dev-create-pitch` does not spawn sibling skills; the pitch blueprint owns `write-draft-pitch-copy` and `dev-cf-pages-deploy`.
- [x] `dev-cf-pages-deploy` manifest requires `deploy_mode` with satellite/pitch variants, and the satellite runtime parser rejects missing or non-satellite mode.
- [x] Reference-index entries cover the major new/renamed framework surfaces: pitch workspace, pitch skills, shared-library paths, HTTP-runner internals, integration docs, and Hyperframes.

### Verification Checklist

- [x] `bun run integrations:verify` passed.
- [x] `bun test integrations/tests` passed: 60 pass.
- [x] `bun run hooks:typecheck` passed.
- [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` passed.
- [x] Skill registry manifests passed for `dev-create-pitch`, `write-draft-pitch-copy`, and `dev-cf-pages-deploy`.
- [x] `bun run hooks:verify` passed.
- [x] `bun test ./.claude/hooks/tests/test-handoff-resolver.ts` passed with satellite and pitch deploy phase-input coverage.
- [x] Resolver probes passed for `satellite-network`/`per-site-deploy` and `client-pitch-presentation`/`deploy`; both produce `draft_handoff.inputs.deploy_mode`.
- [x] 2026-05-12 QA re-ran `bun test ./.claude/hooks/tests/test-handoff-resolver.ts`: 19 pass, 0 fail.
- [x] 2026-05-12 QA re-ran resolver probes for satellite and pitch deploy phases; both produce `draft_handoff.inputs.deploy_mode` with source `blueprint_phase`.
- [x] 2026-05-12 Codex added schema coverage for optional phase-level `inputs:`; `bun .claude/hooks/tests/test-phase-decomposition-rules.ts` passed: 16 pass, 0 fail.
- [x] 2026-05-12 Codex fixed overlay precedence against the new input-manifest wording; `bun test ./.claude/hooks/tests/test-handoff-resolver.ts` passed: 20 pass, 0 fail.
- [x] `bun run skills:scan --json` passed.
- [x] `bun run test:audit-pbn-network` passed.
- [x] `bun run framework:verify` passed after restoring the satellite-network coordination-registry fixture expected by `test-satellite-network-blueprint`.
- [x] `bun run test:cast-pbn-status-report` passed after updating its fixture network config to include `strategy.site_type_distribution.local_qa`.
- [x] `bun test ./.claude/skills/dev-cf-pages-deploy/test` passed after replacing the transient `.spec/orchestrator/handoffs/cf-pages-deployer.json` dependency with a stable skill-contract assertion.
- [x] 2026-05-12 Codex re-ran `bun run hooks:verify` and `bun run framework:verify` sequentially after QA fixes; both passed. A prior parallel run was discarded because the two suites collided on shared `.spec/orchestrator/state.md` test fixtures.
- [x] First dogfood is not complete in this checkout; the operator explicitly re-scoped it as deferred on 2026-05-12 so check-issue can proceed without fresh dogfood evidence.

## Done Means

- Every checklist item across Workstreams A through H passes (planning brief's `## Detailed Checklist` + this brief's implementation-phase additions).
- Every Acceptance Criteria item from `../planning/plan.md` `## Acceptance Criteria` (items 0, 0a, 0b, 00, 000, 1–15) is verified by an automated or operator check in Workstream H.
- The first dogfood pitch is deferred by explicit operator decision on 2026-05-12; dogfood remains a post-check operator risk item before relying on the workflow in production.
- `tamdoma-check-issue` runs against the completed implementation and either signs off (issue advances to `D-merge-...`) or returns findings that route into `## Review Addendum`.

## Framework Anchors

### Skills
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` (heavyweight-pipeline precedent for local-planning block; deploy-skill generalization target)
- `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` (shared-library promotion source)
- `.claude/skills/write-draft-landing-copy/SKILL.md` and `libraries/joanna-wiebe-methodology.md` (shared-library promotion source; `context_loading: legacy_full` regression target)
- `.claude/skills/dev-cf-domain-purchase/` (billable-boundary precedent)
- `.claude/skills/_principles/principles-dev.md`

### Documentation
- `.claude/docs/reference-index.md` (merge gate)
- `.claude/docs/architecture.md` (loosened integration umbrella description target)
- `.claude/docs/framework-overview.md`
- `.claude/docs/browser-default.md` (documented-exception slot)
- `.claude/docs/naming-convention.md`
- `.claude/docs/llm-context.md`

### Workflow
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md` (leaf-executor rule; two-segment subroutine ID rule; local-planning block precedent)
- `.claude/workflow/orchestrator/input-manifest.md` (Workstream F fact-finding anchor)

### Principles
- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-write.md`

### Root Artifacts
- `integrations/_internal/types.ts`, `config.ts`, `registry.ts`, `errors.ts`, `ssh.ts`, `profile.ts`, `session.ts`
- `integrations/_runner.ts`
- `integrations/verify.ts` (lines 15-25 import-boundary regex; line 30 doc-existence hardcode; lines 38-48 per-entry assertion loop)
- `integrations/docs/README.md`, `add-integration.md`, `app-api-contract.md` (read-and-decide target)
- `integrations/lens/config.yaml`, `seo-spider/config.yaml` (migration targets)
- `integrations/tests/runner.test.ts`
- `.claude/workspaces/seo/blueprints/satellite-network.md` (`per-site-deploy` phase migration target)
- `scripts/verify-validation-fixtures.py` (hardcoded-path update target)
- `package.json` (pinned Hyperframes dependency target)

## Doc/Code Tensions

- **`integrations/verify.ts:30` hardcodes `app-api-contract.md` existence check.** The planning brief's Workstream E doc-split sub-checklist itemized `README.md`, `http-runner.md`, `cli-shellout.md`, and `add-integration.md`, but did not name `app-api-contract.md`. The implementation phase handles this via the commit-2 read-and-decide step; whichever way the doc-side decision lands, `verify.ts:30` is updated to match the final filesystem.
- **`scripts/verify-validation-fixtures.py` hardcodes `kit/humanizer-contract/rules`.** The planning brief named the script as a regression surface but did not flag the hardcoded path inside. The implementation phase's Workstream D checklist names the script as an edit target alongside the kit move.
- **Phase-input override surface is undocumented in the planning brief.** The brief specified that `deploy_mode` must reach the dispatched skill but did not name the orchestrator surface that carries it. The implementation phase's Workstream F opens with named fact-finding on `.claude/workflow/orchestrator/input-manifest.md` and any live `phase-input-map.json`; both the data surface AND the code path are named explicitly before the migration is specified. If neither exists, the workstream adds the smallest durable surface alongside the migration.
- **`integrations/_internal/ssh.ts` ownership is not explicitly classified in the planning brief.** The brief left `ssh.ts` placement to implementation drafting. The commit-2 checklist names the per-file audit step.
- **`dev-create-pitch/SKILL.md` local-planning block convention is not explicit in the planning brief.** The brief listed subroutines but did not name a local-planning block. The implementation phase's Workstream B checklist names it explicitly, anchored to the heavyweight-pipeline precedent.
- **`integrations/docs/app-api-contract.md` preservation decision.** Surfaced by Claude's check-issue pass on 2026-05-12 and resolved in the C-fix pass. The file remains the app-side HTTP-runner contract; `integrations/docs/http-runner.md` links to it and `integrations/verify.ts` enforces its existence.

## Addendum Log

- 2026-05-12: Implementation plan stub created during issue scaffolding.
- 2026-05-12: Codex QA review addendum authored by Codex using Codex GPT-5 session. Review found one blocking Workstream F contract gap: blueprint phase `inputs:` are present in satellite and pitch blueprints but are not propagated by the live handoff drafting path, leaving required `deploy_mode` unresolved for `dev-cf-pages-deploy`. Verification blockers recorded for missing satellite-network fixture data, existing cast status fixture schema drift, missing deploy-skill handoff fixture, and incomplete external dogfood.
- 2026-05-12: Codex implementation follow-up resolved the Workstream F phase-input propagation gap by parsing blueprint phase `inputs:` and carrying them into generated handoffs. Focused resolver probes and `test-handoff-resolver.ts` now cover satellite and pitch deploy modes.
- 2026-05-12: Codex implementation follow-up cleared the satellite-network regression blockers. `test:cast-pbn-status-report`, `dev-cf-pages-deploy` tests, `test:satellite-network-blueprint`, and `framework:verify` now pass. Remaining unchecked item is the external first dogfood/deployed pitch validation.
- 2026-05-12: Codex QA review addendum refreshed by Codex using Codex GPT-5 session. Runtime phase-input propagation verified, but remaining findings were recorded for incomplete first dogfood, missing blueprint-schema documentation for phase `inputs:`, and resolver/user-overlay precedence drift against `.claude/workflow/orchestrator/input-manifest.md`.
- 2026-05-12: Codex follow-up fixed the QA schema and overlay-precedence findings. Blueprint phase `inputs:` now validate as an optional object, overlay precedence is locked by resolver regression coverage, and sequential `hooks:verify` plus `framework:verify` pass. First dogfood remains the only unchecked merge gate.
- 2026-05-12: Operator explicitly deferred the first dogfood and requested moving on to `check-issue`. Codex recorded the dogfood as a scoped post-check risk item rather than a blocker to entering review.
- 2026-05-12: Codex check-issue review found three blocking pitch workflow contract mismatches: billable-boundary gate ordering, full-assembly checkpoint ordering relative to atomic publish, and incomplete pitch deploy handoff/deploy inputs. No fresh tests were run by operator request.
- 2026-05-12: Claude check-issue second-pass review. Confirmed all three of Codex's prior High findings against the live blueprint (`client-pitch-presentation.md:13`, `:33-36`), the subroutine contracts (`prep/estimate-narration-cost.md:5`, `media/synthesize-narration.md:5`, `finalize/build-deploy-handoff.md:6-16`), and the deploy SKILL.md (`dev-cf-pages-deploy/SKILL.md:36-44`, `:102`, `subroutines/phases/per-pitch.md:18`). Added one new High: `dev-create-pitch/subroutines/phases/per-pitch.md` Direct Mode bypasses blueprint-level sibling skill dispatch (skips `write-draft-pitch-copy`) and contradicts the locked "cross-skill ownership lives at blueprint phases only" rule. Added two Medium: (a) `integrations/docs/app-api-contract.md` read-and-decide step half-executed — `verify.ts:29-32` updated as if the file is retired, but the file is still on disk untouched and its content is not folded into `http-runner.md`; (b) workstream-sliced commits the plan explicitly promised (`integrations: relocate http-runner internals under _internal/http-runner/` + `integrations: discriminated-union runtime; add hyperframes ...`) were not delivered — `git log` shows zero commits, all 83 files staged uncommitted under one branch state. Added one Low (UX-only): `_runner.ts:87-99` checks `module.commands[command]` before `config.kind !== 'http-runner'`, so cli-shellout integrations produce a misleading error message. Flagged the untracked `issues/satellite-network/06-integration/.../planning/plan.md` as out-of-scope cruft for operator investigation. Issue state stays at `C-fix-hyperframes-pitch-integration`. No fresh tests were re-run on this pass.
- 2026-05-12: Codex C-fix implementation pass merged Claude's findings with the earlier Codex findings and fixed the actionable checklist items: moved the billable gate to narration synthesis, split assemble/publish, expanded pitch deploy handoff inputs, changed Direct Mode whole-pitch execution to a `NEEDS_BLUEPRINT_DISPATCH` halt, preserved and re-enforced `app-api-contract.md`, documented the commit-slicing deviation, and reordered cli-shellout runner errors. No test suites were run during this pass per operator instruction.
- 2026-05-12: Codex QA follow-up found two remaining gaps in the C-fix patch: pitch deploy still lacked an executable runtime path, and the Hyperframes fixture did not exercise `integrations/docs/app-api-contract.md` through `integrations/verify.ts`. Codex added `scripts/run-per-pitch.ts`, wired pitch mode through `deploy-core.ts`, documented the runnable pitch path, updated the reference index, added focused pitch-deploy evidence tests, and tightened `integrations/tests/hyperframes.test.ts`. No test suites were run during this pass per operator instruction.
- 2026-05-12: QA recheck found the pitch runtime accepted `pitch_deploy_mode: subfolder` but still used host-root semantics. Codex added `target_path` semantics for subfolder handoffs so preflight reads the assembled page under that subtree, liveness checks `https://<target_host><target_path>`, and pitch deploy evidence records the normalized path. No test suites were run during this pass per operator instruction.
- 2026-05-12: Codex check-issue review by Codex using Codex GPT-5 session. No blocking implementation findings remain after static contract review and fresh verification. Passed: `bun run integrations:verify`, `bun test integrations/tests`, `bun test ./.claude/skills/dev-cf-pages-deploy/test`, `bun run hooks:typecheck`, `bun run skills:scan --json`, `bun run hooks:verify`, `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`, `bun run test:audit-pbn-network`, `bun run test:cast-pbn-status-report`, and `bun run framework:verify`. First dogfood remains operator-deferred before production reliance. Issue remains `D-merge-hyperframes-pitch-integration`.
- 2026-05-12: Planning synthesis approved by user. Implementation drafting initiated; Codex and Claude drafted independent positions plus rebuttal addendums plus (at user request) a second-order rebuttal round.
- 2026-05-12: Implementation synthesis complete. Both consultants converged on a tight merged plan after three drafting rounds. Synthesis absorbed the converged shape:
  - **Workstream order:** `E.0 → E.1 (two commits) → D → F → G-partial → A → B+C parallel → G-remainder → H`.
  - **Branching:** one branch with workstream-sliced commits. Reference-index coherence anchors against three-PR drift risk.
  - **Workstream E commit shape:** two commits along no-behavior-change boundaries — commit 1 is a pure file move of `profile.ts` and `session.ts` under `_internal/http-runner/` with import rewrites and passing tests; commit 2 is the discriminated-union runtime migration with explicit `kind` in every config, Hyperframes bridge files, doc split, `app-api-contract.md` read-and-decide, `verify.ts:30` update, and tests. Missing `kind` is a hard validation error from the moment of commit 2; no parser bridge.
  - **File moves:** `profile.ts` and `session.ts` to `_internal/http-runner/`. `types.ts`, `config.ts`, `registry.ts`, `errors.ts`, `ssh.ts`, `ssh.test.ts` stay at `_internal/` top level. `_internal/cli-shellout/` only created if a real helper emerges during commit-2 drafting.
  - **Satellite-network migration:** Workstream F opens with ordered fact-finding on the orchestrator's phase-input surface (data surface AND code path both named); migrates via that surface if it exists; adds the smallest durable orchestrator-supported phase-input surface if not.
  - **Shared-library promotion:** includes the `scripts/verify-validation-fixtures.py` hardcoded-path update to `_shared/libraries/humanizer-contract/rules` alongside the file moves.
  - **`dev-create-pitch/SKILL.md`** carries an explicit local-planning block per the heavyweight-pipeline precedent.
  - **Package-identity verification:** operator manual check + `npm view` automated probe, both required. Verified pair baked into config, `package.json`, `SETUP.md`, `README.md`, and `render-clip.md` invocation.
  - **Dogfood plan:** subdomain mode, genre `audit`, against `reports.tamdoma.<tld>` or operator-named. Eight verifiable success criteria. Run early in review, not as the final merge-blocker.
  - **No `# Simpler Alternative` section.** Architecture-reopening fallbacks are off-limits as pre-authorized escape hatches; if implementation hits a real blocker, the workflow's blocked-state rule applies. Implementation-level deferrals (`_internal/cli-shellout/` empty for v1; `ssh.ts` audit) live in-line in their workstream descriptions.
  - The issue advances from `I-synth-hyperframes-pitch-integration/` to `I-ready-hyperframes-pitch-integration/` upon user approval, in both main checkout and active worktree.
- 2026-05-12: Claude check-issue re-pass after Codex's C-fix cycle. Verified resolutions against live surfaces:
  - **High #1 (billable-boundary gate ordering):** `client-pitch-presentation.md:21-24` puts `prep/estimate-narration-cost` inside the `narration-synthesis` phase, after `outline` (line 14-17) and `pitch-copy` (line 18-20). The phase ordering now ensures approved scripts exist before the gate fires.
  - **High #2 (atomic publish gated by assemble checkpoint):** Blueprint split into `assemble` phase (`client-pitch-presentation.md:33-36`, `checkpoint: true`, `[finalize/assemble-pitch-page]`) and `publish` phase (`:37-40`, `checkpoint: false`, `[finalize/atomic-publish, finalize/build-deploy-handoff]`). Checkpoint approval now gates the atomic swap.
  - **High #3 (pitch deploy handoff/contract):** `finalize/build-deploy-handoff.md:5-27` emits `outputs.log_path`, `pitch_deploy_mode`, `target_project_name`, `hosting_account_label`, `cf_account_id_env`, `cf_api_token_env`, `target_host`, optional `target_path`, optional `pitch_ledger_path`. `dev-cf-pages-deploy/SKILL.md:36-67` requires the same set under the pitch variant; `:120-125` resolves them at startup; `:137-141` dispatches `scripts/run-per-pitch.ts` as the executable runtime path.
  - **High #4 (Direct Mode bypass):** `dev-create-pitch/subroutines/phases/per-pitch.md:1-12` is now a halt-and-redirect emitting `HALT: NEEDS_BLUEPRINT_DISPATCH`. The matching `SKILL.md:55` catalog row and `:47` Local Planning text both describe the halt behavior. The subroutine no longer absorbs whole-pitch execution.
  - **Medium #5 (`app-api-contract.md` read-and-decide):** `integrations/verify.ts:30` restores the existence check for `integrations/docs/app-api-contract.md`. The file is preserved on disk and linked from `http-runner.md` per the preserve-and-link path. `Doc/Code Tensions` records the resolution.
  - **Medium #6 (workstream-sliced commits):** Accepted as a documented deliberate deviation. `git log --oneline -30` shows the framework's actual convention is one `feat(<slug>): finalize implementation` commit per merged issue (`a15ae1d`/`8712ee2` for design-components-coverage; `febfa69` for expand-site-types; `cdcdd6b` for build-skill-unresolved-css-dependencies; `793191d` for agent-tool-hook-matcher; `520713f` for satellite-network-blueprint-orc). The bisectability promise from the merged plan is accepted as not realized for this issue.
  - **Low #7 (`_runner.ts` error ordering):** `integrations/_runner.ts:88-97` now performs `loadIntegrationConfig` + status check + `config.kind !== 'http-runner'` rejection (line 92-94) BEFORE the `module.commands[command]` lookup (line 95-97). cli-shellout integrations get the truthful "does not expose runner commands" error.
  - **Informational (untracked cruft):** `issues/satellite-network/` remains untracked in the worktree. Operator-hygiene item; not a code-quality blocker for this issue's merge.
  - **Residual risk (deferred dogfood):** First dogfood remains deferred by explicit operator decision on 2026-05-12. Eight Workstream H success criteria stay post-merge operator risk items.
  - Issue state advanced from `C-ready-hyperframes-pitch-integration/` to `D-merge-hyperframes-pitch-integration/` in both worktree and main checkout via `git mv`. No fresh tests re-run on this pass per operator instruction.
