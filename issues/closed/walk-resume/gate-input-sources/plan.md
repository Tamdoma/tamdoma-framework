# Plan: gate-input-sources

Debate is off (`debate: "no"`); synthesized directly from brief.md and design.md. Brief and design agree; no conflicts to note.

Dependency check: none declared. Live surface confirmed at this worktree's base: the `GATE_INPUT_UNBOUND` runtime binder (`skill-completion.ts:1021-1112`), route-bound gate matching + `GATE_ROUTE_UNDECLARED`/`GATE_ROUTE_UNRESOLVED` (`skill-completion.ts:1242-1296`, `gateBindingMatches` :1161), and the receiving-manifest admission rule (`validate-handoff-schema.ts:1424-1473`, `resolveReceivingManifest` :1436-1450) all exist as the design describes. `loadDeclaredArgTypes` ignores variant `when` (`subroutine-registry.ts:174-215`) — not a route oracle, exactly as the design warns.

## Decisions

- **D1 — `token-contrast` splits by route; `--verify` takes exactly one path.** `design-create-design-system/verification-gates.json` replaces the `phases: ["*"]` multi-candidate entry with three route-bound entries, all `id: "token-contrast"`: `routes: ["default"]` → `--verify ${output_path}/tokens.yaml`; `routes: ["satellite"]` → `--verify ${output_path}/05-design-system/tokens.yaml`; `routes: ["targeted"]` → `--verify ${design_system_path}`. Binding sources: `output_path` is required on `finalize/brand-tokens` (default receiving manifest), `finalize/satellite-tokens` (satellite), and SKILL.md; `design_system_path` is required on `targeted/apply-change` and variant-required on SKILL.md. In `verify-token-contrast.ts`, `--verify` requires exactly one path arg and fails non-zero naming the resolved path when the file is absent; the first-existing-candidate fallback is deleted, and a directory arg still resolves to `<dir>/tokens.yaml` via `resolveTokensPath`. `--stamp` keeps its single-arg contract unchanged. Gate descriptions updated to the per-route wording. Findings keep gate id `token-contrast`, so no old→new mapping exists (design lock).

- **D2 — `satellite-tokens-schema` converts to route binding.** `phase: "per-site-design-system"` → `routes: ["satellite"]`. Same gate scope, but bound to the route so satellite-route dispatches under any phase name are checked and the gate aligns with the rest of the file. The runner already validates route names against the skill's routes map, so `satellite` is enforced at load.

- **D3 — `project_path` becomes a required input on the two receiving manifests that lack it.** Recorded choice per design 4: `project_path`, never `output_path` (its `workspace-artifact-root` semantics differ). `phases/build-verify.md` gains `required: [project_path: path]` (its Input table already marks it Yes — the frontmatter lagged the doc). `finalize/page-assembly-finalize.md` gains `required: [project_path]` plus `optional: [component_library_path, composition_maps_path, analytics_config_path, schema_recommendations_path]` typed declarations so the gate placeholders bind on that route. `phases/whole-skill-default.md` is unchanged: `project_path` is its declared typed `outputs:` entry — the dispatch carries it, satisfying the "typed output binding" source. Admission refuses a build-verify/page-assembly-finalize handoff missing `project_path` naming the field (`validateManifestInput` → `Missing required input: project_path`), before any work — criterion 4.
  - Note for review (real limitation): the resolver produces no `project_path` automatically (not a `PROJECT_BOUND_KEYS` member, no `input_producers` entry); page-assembly-finalize handoffs must carry it via blueprint `inputs:` or operator overlay. Shipped blueprints declare no `project_path` input — operators/overlays supply it for direct runs; that is the criterion-4 contract working as designed (refuse, name the field).

- **D4 — Static binding proof (criterion 5).** New `.claude/hooks/tests/gate-input-sources.test.ts`. Oracle `bindableKeys(skill, route)`: required + optional + active-variant input keys of the receiving manifest (route's first entry, SKILL.md fallback — the same `resolveReceivingManifest` chain validation uses, reproduced in-test via `resolveRouteEntries` + `readSubroutineInputs`/`readSubroutineFrontmatter`), plus that manifest's `outputs:` keys, plus `log_path`/`deliverable_dir` (always-required outputs per `getRequiredOutputKeys`), plus `dist_root` when `project_path` is in the set. Gate placeholders come from `args`/`evidence.path` `${key}` extractions of each shipped `verification-gates.json` — never a hand-copied list. Contexts: routes-bound gate → each declared route; `phases: ["*"]` → every shipped blueprint/extension phase dispatching that skill, keyed by its declared `route` (null → SKILL.md manifest); `phases: [name]` → shipped phases whose `name` matches (extensions included; `satellite-network-v2`'s `per-site-design-system` exists only in the test fixture — with D2 nothing named binds there). Blueprint/extension phase `inputs:` keys merge into the context's bindable set (a phase-declared input is a carried input). Checks: every placeholder ∈ bindable set; two planted-gate cases (synthetic gate dict with an undeclared placeholder on one route must produce a violation; asserting the checker enumerates routes × placeholders correctly); absent-value case exercising the real binder (`resolveGateArg`/`bindDeclaredKey` over a handoff missing a key → `GATE_INPUT_UNBOUND`). Unreachable phase gates (e.g. `dev-build-emdash` `phases: ["development"]` — no shipped phase named `development`) are skipped and logged as info, not failures.

- **D5 — `verification-gates.test.ts` updates (Test-Change trailer, #262).** `runDesignSystemGatePhase` is rebuilt around routes: direct-mode handoffs with `route` set; inputs drop `design_system_path` (":97 supplies a key real runs lack" — design note); tokens move to each route's checked path. The vacuous-pass comment at :370-372 goes: token-contrast is no longer wildcard; assertions become per-route (default gate passes only with `output_path/tokens.yaml` stamped, fails naming the file when absent or when only `05-design-system/tokens.yaml` exists — criterion 2). `satellite-tokens-schema` assertion updates to route binding. All other lifecycle tests unchanged.

## Interfaces

- `verify-token-contrast.ts --verify <tokens.yaml|dir>` — exactly one path arg; missing file → exit 1 naming the resolved path; directory → `<dir>/tokens.yaml`. `--stamp <file>` unchanged; `--self-test` unchanged. `runCases`/`stampTokensFile` exports stay.
- Gate entry shape unchanged: `{id, routes: string[], blocking: true, type: "script", script, args, timeout_ms}`; duplicate `id` across route entries is allowed (loader has no unique-id rule).
- Oracle helper (test-only): `bindableKeys(skill: string, route: string | null, phaseInputs?: Set<string>) → Set<string>`.
- `InputManifest` read via `readSubroutineInputs`/`readSubroutineFrontmatter`/`resolveRouteEntries` (existing exports) — no new hook API.

## Read-first list

- `.claude/skills/design-create-design-system/verification-gates.json`, `scripts/verify-token-contrast.ts` (:387-402 CLI + candidates, :169-175 `resolveTokensPath`), `test/token-contrast-runner.test.ts`.
- `.claude/skills/design-create-design-system/SKILL.md` (:58-105 inputs + variant, :106-112 routes) and `subroutines/finalize/{brand-tokens,satellite-tokens}.md`, `subroutines/targeted/apply-change.md` frontmatter.
- `.claude/skills/dev-build-astro/verification-gates.json` (16 gates, all `routes: [default, build-verify, page-assembly-finalize]`), `subroutines/phases/{whole-skill-default,build-verify}.md`, `subroutines/finalize/page-assembly-finalize.md` frontmatter.
- `.claude/hooks/posttool/skill-completion.ts` — `bindDeclaredKey` :1021-1038, `resolveGateArg` :1095-1112, route validation :1242-1296, `gateBindingMatches` :1161, `recordSkippedUnknowns` :730.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveReceivingManifest` :1436-1450, `manifestInputsToValidate` :753, `isManifestVariantActive` :707, `getRequiredOutputKeys` :1145.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `readSubroutineInputs` :224, `readSubroutineFrontmatter` :107, `resolveRouteEntries` :155, `loadDeclaredArgTypes` :174.
- `.claude/hooks/tests/verification-gates.test.ts` (:30-110 harness, :370-372), `gate-input-sources` siblings: `gate-declared-type-binding.test.ts`, `gate-route-binding.test.ts` (fixture/harness patterns, `createTempProjectRoot`).
- `.claude/workspaces/{website,landing-pages,pitch,seo}/blueprints/*.md`, `.claude/extensions/*/extension.yaml` — phase→route enumeration corpus.
- `learnings/LESSONS.md` — 2026-09-13 leaf-artifacts-authoritative-checkout (artifacts under issues/ live in the registered checkout, never the worktree).

## File/criterion checklist (serial-solo)

All units share `.claude/hooks/tests/` + the two verification-gates.json surfaces; waves of 1 → serial-solo (implement-issue rule: A implements, no workers).

| # | Path(s) | Criterion |
|---|---------|-----------|
| 1 | `.claude/hooks/tests/gate-input-sources.test.ts` (new), `.claude/hooks/tests/verification-gates.test.ts` (edit, `Test-Change` trailer) | 1,2,3,5 |
| 2 | `.claude/skills/design-create-design-system/verification-gates.json`, `scripts/verify-token-contrast.ts` | 1,2,3 |
| 3 | `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`, `subroutines/finalize/page-assembly-finalize.md` (frontmatter + Input tables) | 4,5 |

## Verification (per done-criterion)

- **C1** — `bun test .claude/hooks/tests/gate-input-sources.test.ts` 'criterion 1+2' + `verification-gates.test.ts` satellite-route case: a default-route completion whose only tokens file is `output_path/tokens.yaml` (stamped) shows `Gate "token-contrast" passed`; the handoff carries no `design_system_path`. Size: seconds. Rerun trigger: any change to `verification-gates.json`, binder, or the test.
- **C2** — same file: default-route completion with `output_path/tokens.yaml` absent (satellite file present) must not pass token-contrast and names the bound file. Seconds.
- **C3** — same file: satellite-route completion checks only `05-design-system/tokens.yaml`; targeted-route completion passes with an unstamped file planted at `deliverable_dir/tokens.yaml` — proving it reads only `design_system_path`. Seconds.
- **C4** — same file: `validateHandoffSchema` on `build-verify`/`page-assembly-finalize` handoffs missing `project_path` refuses with `Missing required input: project_path`. Seconds.
- **C5** — same file: shipped-surface enumeration, planted unbound placeholder, absent-value binder case. Seconds.
- Whole-check: the two test files + `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test` cover the changed surface; `akrogon verify` at merge.

## Red-first record (plan.synthesis, before product changes)

`check gate-input-sources-static: 1 …/check-gate-input-sources-static-1792263991406-4146074.log` and `check verification-gates-edited: 1 …/check-verification-gates-edited-1792263999867-4150308.log`:

- static proof flags `${project_path}` unbound on `build-verify`/`page-assembly-finalize` ×16 gates (plus `component_library_path`, `analytics_config_path`, `composition_maps_path`, `schema_recommendations_path`, derived `dist_root` on `page-assembly-finalize`) — the C5 criterion failure;
- `build-verify`/`page-assembly-finalize` handoffs missing `project_path` are admitted today — C4 failure;
- `Gate "token-contrast" passed` with no bound file present (vacuous pass, #262); targeted route fails `CONTRAST_VERIFIED_STALE` on the first-existing `deliverable_dir` candidate — C2/C3 failures;
- edited satellite-route case fails on unbound `${design_system_path}` under the wildcard entry — the D5 rewrite's intended red.

## Docs affected

`.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` and `finalize/page-assembly-finalize.md` Input tables (frontmatter change — tables already claim the contract); `verification-gates.json` description strings. No other agent/human doc changes.

## Implementation notes

2026-10-17 check.repair: Require `project_path` on `phases/whole-skill-default`, with a missing-value admission reproduction, as brief criterion 4 and design gate-input decision 1.4 require for every route whose gates bind the build root; its declared output alone is not carried by the resolver (review B F1).

2026-10-17 check.fix: review F2/F3 — oracle corrected to guaranteed sources (required inputs, when-true variants, carried outputs, derived dist_root); the shipped violations it exposed are resolved by making every gate-bound input unconditionally required on its receiving manifest: component_library_path, composition_maps_path, analytics_config_path, schema_recommendations_path on whole-skill-default/build-verify/page-assembly-finalize, and project_path on dev-create-pitch assemble-pitch-page (frontmatter added) plus SKILL-level required (refines D3, consistent with criterion 4 and design 1.1/1.4). writer_content_path is not gate-bound and stays variant-required.
