# Position

The planning brief at `../planning/plan.md` locks the right architecture: Codex's hybrid (flat product roots + explicit `kind` discriminator + per-shape docs + per-shape `_internal/`), the four load-bearing prerequisites (umbrella relax + runtime rewrite, shared-library promotion, deploy-skill generalization with required `deploy_mode`, browser-policy exception), the cohesive `dev-create-pitch` skill with sibling `write-draft-pitch-copy`, atomic staged publish, billable-boundary gate, blueprint-level cross-skill dispatch, and reference-index drift as merge gate. None of those calls should be re-litigated here. The implementation phase's job is to land them in an order and shape that minimizes blast radius and produces a reviewable, bisectable history.

Implementation drafting yields seven concrete decisions the planning brief explicitly punts to this phase (`../planning/plan.md` `## Implementation Scope` items 1–7). I land each below with a recommendation grounded against the live runtime (`integrations/_runner.ts`, `integrations/_internal/*.ts`, `integrations/verify.ts`, `.claude/workspaces/seo/blueprints/satellite-network.md`) and the framework's existing migration / verification posture.

The dominant constraint shaping this implementation plan: **the umbrella runtime rewrite (Workstream E) touches surfaces that `lens` and `seo-spider` already depend on at runtime in production framework usage.** Every other workstream is additive — new files, new skills, new docs — and can be ordered relatively freely. Workstream E is the one whose mid-state can break existing integrations if it lands wrong. The plan below treats E as the spine, orders everything else around it, and uses a two-step migration commit shape inside E so the parser bridge has a recoverable mid-point.

Secondary anchoring constraint: **`integrations/verify.ts` hard-references `integrations/docs/app-api-contract.md`** (line 30: `ensureExists(repoRoot, 'integrations/docs/app-api-contract.md')`). This is one more file the doc-split work has to handle, and the planning brief's Workstream E doc-split sub-checklist did not explicitly call it out. Surfaced below.

# Recommended Direction

## Decision 1: Workstream execution order

The merged execution structure converges on **E → D → F → G-partial → A → B+C parallel → G-remainder → H**, with one refinement: inside Workstream E, the package-identity verification step is sequenced first (it has a long external lead time and no internal dependencies), then the runtime rewrite begins.

| Step | Workstream | Why this position |
|---|---|---|
| 1 | E.0 — Package-identity verification | External lookup; no code dependencies; resolves the canonical `hyperframes` package name and binary before anything else can pin against it. Can be done while drafting begins on E.1. |
| 2 | E.1 — Runtime discriminated-union rewrite + lens/seo-spider config migration + `_internal/` split + Hyperframes bridge files | The spine. Every consumer downstream (Workstream B/C composition subroutines, Workstream H verification) depends on `bun run integrations:verify` passing across all three integrations. |
| 3 | D — Shared-library promotion (Humanizer kit + Wiebe library) | Independent of E; could land in parallel but ordering D after E keeps the `_shared/libraries/` move from competing with the `_internal/` move for `reference-index.md` audit attention. D's regression surface is the `test-audit-backlink-portfolio` fixture suite (`scripts/verify-validation-fixtures.py`) — orthogonal to E. |
| 4 | F — `dev-cf-pages-deploy` generalization + required `deploy_mode` + satellite-network migration | Independent of E and D. Ordering F here is a deliberate cooling-off step: the integration runtime is now stable, the shared-library promotion has settled, and F's regression surface (satellite-network fixture suite) is isolated from both. |
| 5 | G-partial — Browser-policy exception block + scanner verification | Cheap. Lands the exception block in `.claude/docs/browser-default.md` and runs `framework:verify` to determine whether a scanner-side allowlist is needed. If yes, the allowlist + its hook test ship here. This must precede pitch-pipeline work because Workstream B introduces the `render-clip` shellout subroutine — and if the scanner flags it, we want to know now, not after B is half-authored. |
| 6 | A — Pitch workspace + blueprint | The first net-new pitch-pipeline workstream. Workspace manifest, blueprint manifest, schemas — none of which has runtime dependencies on E/D/F yet (the blueprint phase list references `dev-create-pitch`, `write-draft-pitch-copy`, and `dev-cf-pages-deploy` but the orchestrator's resolution of those references is exercised by Workstream H, not by A's own deliverables). |
| 7 | B + C — `dev-create-pitch` and `write-draft-pitch-copy` skills, in parallel | The two new skills are independent of each other inside their own boundaries (B consumes C's outputs via blueprint-phase artifacts under `.spec/workspaces/pitch/<client>/copy/`, not via direct imports). Authoring them in parallel cuts wall-clock time without coupling commit shape. |
| 8 | G-remainder — `architecture.md`, `framework-overview.md`, `reference-index.md` full audit | Cannot be done earlier because A/B/C add many new files and G's reference-index audit needs to see the final filesystem. |
| 9 | H — Verification + dogfood | The merge gate. Every regression suite plus the first live dogfood run. |

The brief's existing ordering (`E → D → F → G-partial → A → B+C parallel → G-remainder → H`) is correct; the only refinement is making E.0 (package-identity verification) the explicit zeroth step inside E so it can run concurrently with E.1 drafting rather than blocking it.

## Decision 2: PR slicing

**Recommendation: split into three PRs.**

- **PR 1: "loosen integrations umbrella + migrate existing integrations" — Workstreams E.0 + E.1.** This is the highest-risk PR (runtime rewrite + two existing integrations migrated). Landing it alone gives reviewers focused attention and gives the team a clean rollback point if anything breaks. Closes Acceptance Criteria 0, 0a, 0b. Includes the new Hyperframes integration's static files (`README.md`, `SETUP.md`, `config.yaml`, `secret-env.md`) and the runtime tests. Does not include any `dev-create-pitch` or `write-draft-pitch-copy` code; the framework can sit with the loosened umbrella for any length of time without consuming it.
- **PR 2: "shared-library promotion + deploy-skill generalization + browser-policy exception" — Workstreams D + F + G-partial.** Three load-bearing prerequisites that are all relatively contained and independently testable. Closes Acceptance Criteria 00 and items 10, 12 partially. The satellite-network regression suite must pass before this PR merges; that's the gate.
- **PR 3: "pitch pipeline" — Workstreams A + B + C + G-remainder + H.** The new workspace, blueprint, two new skills, framework documentation updates, reference-index audit, and the dogfood run. This is the largest PR by file count but the lowest by regression risk — every change is additive to a stable framework state established by PRs 1 and 2.

Three PRs minimize the worst-case rollback (PR 1 is the only one that can break existing integrations) and give each prerequisite workstream its own review surface. The alternative ("one merged PR") concentrates all risk into one merge event and forces reviewers to context-switch between four orthogonal concerns. The alternative ("seven PRs, one per workstream") inflates orchestration overhead and creates intermediate states where, e.g., the umbrella is loosened but the Hyperframes bridge files don't exist, which is a half-shipped state without a consumer.

## Decision 3: Migration commit shape (inside PR 1)

**Recommendation: two-step migration inside PR 1.**

- **Commit 1: "introduce `kind` discriminator with backwards-compatible default."** `IntegrationConfig` gains the discriminator. `validateIntegrationConfig` parses `kind` with a temporary parser bridge that defaults missing `kind` to `'http-runner'`. `loadRegistry` and `verify.ts` dispatch on `kind`. The `_internal/http-runner/` and `_internal/cli-shellout/` subfolders are created; `profile.ts` and `session.ts` are moved and all imports rewritten. `integrations/lens/config.yaml` and `integrations/seo-spider/config.yaml` are NOT yet migrated. `bun run integrations:verify` passes because the parser bridge accepts their missing-`kind` configs as `'http-runner'`.
- **Commit 2: "remove the parser bridge; migrate `lens` and `seo-spider` configs to explicit `kind`."** The bridge is deleted from `validateIntegrationConfig`. `integrations/lens/config.yaml` and `integrations/seo-spider/config.yaml` gain `kind: http-runner` as their first line. `integrations/hyperframes/config.yaml` is created with `kind: cli-shellout`. The runtime tests are extended to cover missing-`kind` rejection. `bun run integrations:verify` passes against all three.

Two commits beats one big commit on three grounds:

1. **Bisectability.** If a regression appears in a downstream consumer after the umbrella relax, `git bisect` can isolate it to commit 1 (discriminator + dispatch + file moves) vs commit 2 (config migration + bridge removal). One big commit forces bisecting against an artifact roll-up.
2. **Reviewability.** Commit 1 is the architectural change; commit 2 is the migration. Reviewers can focus on each separately.
3. **Recoverable mid-state.** Between commits 1 and 2, the framework is in a fully-functional state — every existing integration validates, the umbrella accepts both shapes via the bridge, and the Hyperframes config has not yet been introduced. If anything in commit 2 turns out to require further work (e.g., a hook somewhere reads `kind` and chokes on the new field), commit 1 can ship to main while commit 2 stays in a follow-up branch.

The cost of two commits is one additional review round and a tiny risk of someone shipping commit 1 to main and forgetting commit 2. Mitigation: commit 2 lands in the same PR as commit 1; they cannot land separately. The two-step shape exists inside the single PR's history, not as separate PRs.

The alternative ("one big commit: loosening + tests + lens/seo-spider migration + Hyperframes config in one shot") is rejected: it works, but loses bisectability and forces reviewers to hold the full picture in one diff.

## Decision 4: Concrete file moves and import rewrites

**Files that move under `_internal/http-runner/`:**

- `integrations/_internal/profile.ts` → `integrations/_internal/http-runner/profile.ts`. Imported by `_runner.ts:8`, `lens/index.ts`, `lens/shared.ts`, every `lens/commands/*.ts` that resolves a profile, plus `seo-spider/` mirrors. Grounded against the live `_runner.ts:8` (`import { resolveIntegrationProfile } from './_internal/profile';`).
- `integrations/_internal/session.ts` → `integrations/_internal/http-runner/session.ts`. Imported by `_runner.ts:10` (`import { exchangeAgentSession } from './_internal/session';`) and any HTTP integration that calls `exchangeAgentSession` directly.

**Files that stay at `_internal/` top level (shared across both kinds):**

- `integrations/_internal/types.ts` — type definitions for both `HttpRunnerIntegrationConfig` and `CliShelloutIntegrationConfig`; the discriminated union root. Cannot move under a per-kind subfolder without losing its role as the union point.
- `integrations/_internal/config.ts` — the dispatcher itself. Stays at top level; it's the entry point that branches on `kind`.
- `integrations/_internal/registry.ts` — the registry walker; kind-agnostic at its entry boundary, dispatches internally.
- `integrations/_internal/errors.ts` — `describeError` is used by `_runner.ts:5` (`import { describeError } from './_internal/errors';`). Used by both shapes' error reporting; kind-agnostic. Stays.

**Files that need per-file audit during commit 1 drafting:**

- `integrations/_internal/ssh.ts` and `integrations/_internal/ssh.test.ts` — purpose unclear from the runtime grep above; need to read to decide. If SSH is HTTP-runner-specific (e.g., a transport for a specific integration's `agent_api`), move under `_internal/http-runner/`. If it's a generic SSH helper that future CLI-shellout integrations might invoke (e.g., a Hyperframes-on-remote-host bridge in v2), keep at top level. **Recommendation if uncertain: keep at top level.** Conservative; can move in a follow-up if a kind-specific need emerges.

**New CLI-shellout helpers (`_internal/cli-shellout/`):**

- The discriminator-dispatcher's CLI-shape validator (the function that checks `cli: { package, binary, pinned_version }` in a `cli-shellout` config). Move out of `_internal/config.ts` if it grows beyond ~20 lines; keep inline otherwise.
- A future helper for resolving the CLI binary path (`which <binary>`, fallback to `node_modules/.bin/<binary>`). Empty for v1 if the implementation finds it not needed.

**Import rewrite scope (PR 1, commit 1):**

Every import of `_internal/profile` or `_internal/session` in the `integrations/` tree must update. Concrete file list:

- `integrations/_runner.ts` lines 8, 10.
- `integrations/lens/index.ts`, `integrations/lens/shared.ts`, `integrations/lens/commands/doctor.ts`, `integrations/lens/commands/project.ts`, `integrations/lens/commands/pull.ts`, `integrations/lens/commands/resolve.ts` — any that import from `_internal/profile` or `_internal/session`.
- `integrations/seo-spider/index.ts`, `integrations/seo-spider/shared.ts`, `integrations/seo-spider/commands/{doctor,project,pull,resolve}.ts` — same as lens.
- `integrations/tests/*.test.ts` — any test that imports the moved helpers.

Sweep via `Grep` for `from './_internal/profile'` and `from './_internal/session'` across `integrations/` before committing; the sweep result IS the rewrite checklist.

**`verify.ts` doc-existence check update:**

`integrations/verify.ts:29-31` hardcodes existence checks for `integrations/docs/README.md`, `integrations/docs/app-api-contract.md`, and `integrations/docs/add-integration.md`. The hybrid splits docs into `README.md` + `http-runner.md` + `cli-shellout.md` + `add-integration.md`. The existence check for `app-api-contract.md` must either:

- be retired (if `app-api-contract.md`'s content is fully subsumed by the new `http-runner.md`) and replaced with existence checks for `http-runner.md` + `cli-shellout.md`, or
- be preserved with content moved/renamed if `app-api-contract.md` carries content not duplicated in `http-runner.md`.

**Recommendation: retire `app-api-contract.md` in favor of `http-runner.md`.** The agent-API contract IS the HTTP-runner contract; carrying both is doc duplication. Workstream E.1's doc-split sub-checklist gains an explicit line: "Retire `integrations/docs/app-api-contract.md`; merge its content into `integrations/docs/http-runner.md`; update `integrations/verify.ts:30` existence check from `app-api-contract.md` to `http-runner.md` and add a parallel check for `cli-shellout.md`." This was an unstated detail in the planning brief and must land in PR 1 commit 1 alongside the doc split.

**`isIntegrationDir` is already correct.** `integrations/_internal/registry.ts:8` reads `entry.isDirectory() && !entry.name.startsWith('_') && entry.name !== 'docs' && entry.name !== 'tests'`. The walker runs at `integrations/` top level, so `_internal/http-runner/` and `_internal/cli-shellout/` are inside the already-excluded `_internal/` and never reach the filter. The planning brief's "Update `isIntegrationDir` allowlist if needed to skip `http-runner/` and `cli-shellout/`" checklist item is redundant; the existing `_*` prefix exclusion already handles it. Surface this in the rebuttal-of-rebuttal if Codex asserts a different read.

## Decision 5: Satellite-network migration mechanics

**Recommendation: phase-level `inputs:` override in the blueprint manifest.**

The framework's existing blueprint phase shape (`.claude/workspaces/seo/blueprints/satellite-network.md:9-77`) carries per-phase YAML frontmatter with `name`, `skill`, `checkpoint`, `parallelizable`, `parallel-with`, `actor`, and `scope`. The cleanest place to thread a phase-specific input override is an `inputs:` block on the phase, analogous to `scope:` which already carries phase-level skill input.

The migration is one block in the manifest:

```yaml
  - name: per-site-deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    parallelizable: true
    inputs:
      deploy_mode: satellite
```

This requires the orchestrator's phase-execution code to honor an `inputs:` block when constructing the Task envelope it dispatches to the skill. If `inputs:` is already an honored field, the migration is the one YAML edit above. If `inputs:` is not yet an honored field, the orchestrator gains support for it as part of this workstream. In either case, the surface is one specific field name on the phase manifest, and every existing call site of every skill can be migrated to use it for any required input the skill declares.

The alternative ("change the orchestrator's handoff-construction to special-case `deploy_mode`") is rejected: it bakes one skill's input into the orchestrator's core, which is exactly the contract violation the planning brief explicitly avoids by making `deploy_mode` a normal required input rather than a special-cased default.

The alternative ("a small generator change inside `dev-cf-pages-deploy` that infers `deploy_mode` from the calling blueprint context") is rejected for the same reason as Codex's Fork 3 argument — it recreates hidden default magic.

**Implementation-phase verification of the surface:** before writing code, drafting reads the orchestrator's phase-dispatch entry point (likely under `.claude/workflow/` or `.claude/hooks/infrastructure/`) and confirms whether `inputs:` is already a recognized field. If yes, the migration is the YAML edit above plus the existing skill's input-manifest update. If no, the orchestrator's phase-dispatch gains a small one-time enhancement to honor the `inputs:` block. This is a focused enhancement, not a refactor. The enhancement lands in PR 2 alongside the `dev-cf-pages-deploy` generalization.

**Side benefit:** every future blueprint that calls any skill with required inputs that vary by phase can use the same `inputs:` field. The migration thus delivers more value than just `deploy_mode` — it formalizes a per-phase input-override surface that the framework has needed implicitly.

## Decision 6: Package-identity verification mechanics

**Recommendation: operator manual check first, automated probe second, both required.**

The upstream `heygen-com/hyperframes` source is the canonical reference. The verification flow:

1. **Operator manual check (first).** The implementation drafter reads the upstream `heygen-com/hyperframes` README, `package.json`, and CLI usage docs. Records the canonical npm package name (e.g., `hyperframes`), the binary name (e.g., `hyperframes`), the installation mechanism (e.g., `npx hyperframes` vs. `npm install -g hyperframes` vs. `bun install hyperframes`), and the canonical version range (e.g., `^1.0.0` if the package is stable; pinned exact version if pre-1.0).
2. **Automated probe (second).** A one-off setup-time check: run `npm view <verified-package-name> name version bin` and confirm the response matches the operator's recorded values. If mismatch, halt and surface the discrepancy.
3. **Bake the verified pair into:** `integrations/hyperframes/config.yaml`'s `cli: { package, binary, pinned_version }` block; root `package.json`'s `dependencies` entry; `integrations/hyperframes/SETUP.md`'s operator install instructions; `integrations/hyperframes/README.md`'s overview.

**Why both:** the manual check is the human authority (operator reads the source); the automated probe is the regression net (catches drift if the upstream package is renamed or re-scoped in a future release). Either one alone is insufficient — manual check alone misses publish-time drift; automated probe alone trusts the registry without verifying against the upstream source.

**Where the automated probe lives:** the simplest place is a one-line existence check inside `integrations/hyperframes/SETUP.md`'s operator workflow ("run `npm view hyperframes name version bin` and confirm the output matches the pinned values"). The framework does not need a permanent automated job; this is a setup-time check, not a runtime check.

**The CLI invocation shape verified at the same time:** `subroutines/media/render-clip.md` must use the verified binary name. If the verified binary is `hyperframes`, the invocation is `npx hyperframes render`. If the verified binary is `@hyperframes/cli`, the invocation is `npx @hyperframes/cli render`. The invocation pattern in the subroutine matches the verified binary name exactly — no parameterization, no fallback list.

## Decision 7: Dogfood plan

**Recommendation: subdomain mode, genre `audit`, against `reports.tamdoma.<tld>` (or operator-named).**

Subdomain is the right mode for the first dogfood because:

- Tamdoma's own framework repo has no `website/` workspace deliverable to host the pitch under in subfolder mode. Subfolder mode would fail the setup-phase prerequisite check (`subroutines/prep/select-mode.md` warns and offers to switch).
- Subdomain mode publishes on a Tamdoma-managed subdomain, isolating the dogfood from any operator-controlled production property. If the dogfood reveals a bug, the blast radius is one Tamdoma-owned URL, not a client domain.
- Subdomain mode's default `dual_brand` is the honest co-brand visibility for a first run — Tamdoma is auditing Tamdoma, so the auditor attribution is correct and informative.

Genre `audit` is the right first dogfood because:

- It's the lowest-stakes pitch type. An audit is an internal-facing diagnostic; a botched audit is not customer-facing.
- The audit content can be sourced from existing Tamdoma planning artifacts (issues, docs, framework-overview) — no client research required.
- The audit's clip mix exercises the six day-1 clip-type subroutines without requiring a bespoke composition. `clip-hook-intro`, `clip-data-viz`, `clip-talking-points-reveal`, `clip-before-after-comparison`, `clip-cta-outro` all fit naturally into an audit narrative.

**Success criteria for the dogfood (Workstream H lock):**

1. All four checkpoints fire by default (outline, per-clip composition, rendered clips, full assembly). Operator approves each.
2. The billable-boundary gate fires exactly once, before the first ElevenLabs synthesis call. Character-count estimate and dollar estimate are both surfaced. Operator confirms Y.
3. Atomic staged publish lands cleanly: every clip renders to `<pitch-root>.staging/`, full-assembly checkpoint approves, staging atomic-swaps into the live `/audit/` URL.
4. The page renders in a modern browser with all `<hyperframes-player>` embeds playing inline. Narration plays through ElevenLabs UI-cloned voice OR Kokoro fallback (whichever the voice config resolves to).
5. The page returns `noindex, nofollow` via `<meta name="robots">` and `X-Robots-Tag: noindex, nofollow` header. Verified via `curl -I` of the deployed URL.
6. Re-running the same dogfood produces a clean overwrite of the live URL. Verified via timestamp comparison of the deployed `index.html` before and after.
7. Simulated mid-render failure (kill one render shellout via `-9`) leaves the previous successful pitch live and quarantines staging to `<pitch-root>.failed.<ISO>/`. Verified via inspection of `<pitch-root>/` and `<pitch-root>.failed.<ISO>/` after the simulated kill.
8. Reference-index zero-drift verified by running the framework's existing index-drift check (or by manual diff if no automated check exists).

The dogfood is a pass/fail gate for `tamdoma-merge-issue`. Any failure routes findings into `## Review Addendum` and rolls the issue to `C-fix`.

# Risks

Implementation-phase risks beyond the planning brief's 12. Each names a concrete failure mode and a concrete mitigation.

1. **Mid-PR-1-commit-1 state leaves `_internal/profile.ts` moved but a downstream import unrewritten.** Symptom: `bun install` succeeds, `bun run integrations:verify` fails with a "module not found" against the old path. Likelihood: medium; the import sweep across `lens/`, `seo-spider/`, `_runner.ts`, and `tests/` is mechanical but easy to miss one file. Mitigation: before committing, grep `from './_internal/profile'` and `from './_internal/session'` across `integrations/` and confirm zero matches outside `_internal/http-runner/`. If any match remains, fix and re-grep. The sweep IS the verification.

2. **The parser bridge in commit 1 silently masks a malformed config.** Symptom: a developer-authored fixture config that's missing `kind` AND missing `profiles` validates as `'http-runner'` and then fails at registry import. Likelihood: low (no existing config has the malformation), but the bridge could mask it for future drafting. Mitigation: the bridge defaults `kind` to `'http-runner'` only; it does not relax other HTTP-runner field requirements. A missing-`profiles` config still fails validation even with the bridge in place. Verified by `integrations/tests/runner.test.ts` extending its assertions to cover the "bridge accepts missing `kind`, still rejects missing `profiles`" case.

3. **`integrations/verify.ts:30`'s `app-api-contract.md` existence check is not in the planning brief's Workstream E doc-split sub-checklist.** Symptom: doc split lands, but `verify.ts` still hardcodes the check for a file that has been retired. `bun run integrations:verify` fails on the next CI run. Likelihood: high without explicit attention; the planning brief itemizes `README.md`, `http-runner.md`, `cli-shellout.md`, and `add-integration.md` but does not name `app-api-contract.md`. Mitigation: PR 1 commit 1 adds an explicit step: "retire `integrations/docs/app-api-contract.md` (content folded into `http-runner.md`); update `integrations/verify.ts:30` to check `http-runner.md` existence and add a `cli-shellout.md` existence check."

4. **`_internal/ssh.ts` ownership is ambiguous.** Symptom: implementation drafting moves `ssh.ts` under `_internal/http-runner/` without first reading what consumes it; a non-HTTP-runner consumer that happens to use SSH breaks. Likelihood: low (the framework's SSH usage seems to be deploy-related, not integration-runner-related), but the audit must happen. Mitigation: PR 1 commit 1 includes a per-file audit step for `_internal/ssh.ts` and `_internal/ssh.test.ts`. If consumed only by HTTP-runner integrations or the runner itself, move under `_internal/http-runner/`. Otherwise, keep at top level.

5. **`inputs:` field on the blueprint phase may not be honored by the orchestrator.** Symptom: PR 2's satellite-network migration adds `inputs: { deploy_mode: satellite }` to `per-site-deploy`, but the orchestrator's Task-envelope construction ignores it. Existing satellite-network deploys silently dispatch without `deploy_mode`, fail input-manifest validation, and the regression suite catches it. Likelihood: unknown without reading the orchestrator. Mitigation: PR 2 begins with a focused read of the orchestrator's phase-dispatch code; if `inputs:` is not yet honored, PR 2's first commit adds support for it as a generic per-phase input-override surface (not special-cased to `deploy_mode`).

6. **The browser-policy scanner allowlist (if needed) has higher blast radius than its hook test asserts.** Symptom: the allowlist is keyed too broadly (e.g., `integrations/**` instead of `integrations/hyperframes/**`), and a future Tamdoma-authored integration that violates Tier-3 silently passes. Likelihood: medium without attention to the test surface. Mitigation: the hook test under `.claude/hooks/tests/` asserts the allowlist matches exactly the Hyperframes-specific surface (`integrations/hyperframes/**` and `.claude/skills/dev-create-pitch/subroutines/media/render-clip.md`) AND asserts a fixture forbidden-pattern occurrence in `integrations/<other-slug>/` IS rejected. Both assertions must pass.

7. **PR 1's commit 2 (config migration) lands without commit 1.** Symptom: someone cherry-picks commit 2 to main, the parser bridge is gone, `lens/config.yaml` still has no explicit `kind`, validation fails everywhere. Likelihood: very low (both commits are in the same PR), but possible via accidental cherry-pick. Mitigation: a CI-gated check that commit 2's diff contains the explicit `kind:` line in both `lens/config.yaml` and `seo-spider/config.yaml`. This is one line in the test for commit 2.

8. **Workstream H's dogfood reveals a real bug late in the PR 3 review cycle.** Symptom: PR 3 is approved on code review, dogfood is run as the final step, dogfood fails, PR 3 must be amended after approval. Likelihood: medium; the dogfood exercises every surface for the first time, and unknown unknowns are likely. Mitigation: run the dogfood early in PR 3's review cycle, not as the final merge-blocker. The dogfood is a draft-state activity, not an approval-state activity.

9. **Reference-index drift compounds across all three PRs.** Symptom: PR 1 lands and updates the index for the new integration files; PR 2 lands and updates the index for the shared-library moves and deploy-skill changes; PR 3 lands and discovers that PR 1 and PR 2 each made small inconsistencies that compound. The merge gate (`tamdoma-merge-issue`) catches it but resolution is per-row tedious. Likelihood: medium; the index has 100+ entries and three independent edit passes are error-prone. Mitigation: PR 3 begins with a full reference-index audit pass (Workstream G-remainder's first step) before any new entries are added. Resolve PR 1 / PR 2 drift first; then add PR 3's new entries.

10. **The Hyperframes plugin manifest is installed by the operator outside Tamdoma's control.** Symptom: dogfood operator follows `SETUP.md`, runs `npx skills add heygen-com/hyperframes`, but the install fails or installs a version incompatible with the pinned `hyperframes` npm package. Likelihood: low for v1 (operators are framework authors who can debug), but possible. Mitigation: `subroutines/prep/check-runtime-prereqs.md` includes a check that the Hyperframes plugin is reachable from the operator's Claude Code environment; halts with a structured error pointing at `SETUP.md` if not.

# Simpler Alternative

If any of the three PRs balloons in scope during drafting, the documented fallback per PR:

- **PR 1 fallback: ship the discriminator + dispatchers without the `_internal/` split.** Keep `profile.ts` and `session.ts` at `_internal/` top level; document the split as a follow-up issue. This loses Codex's hybrid's per-shape `_internal/` clarity but retains the load-bearing runtime relax. The `_internal/` split is the lowest-blast-radius part of the work; it's the right thing to defer if the runtime rewrite proves heavier than expected.
- **PR 2 fallback: ship `D` (shared-library promotion) and `G-partial` (browser-policy exception); defer `F` (deploy-skill generalization) to PR 3.** This is the planning brief's documented `Simpler Alternative` 2 ("Defer the `dev-cf-pages-deploy` extension; shell out to `npx wrangler pages deploy` directly"). The pitch pipeline can use a direct wrangler shellout in PR 3, and the deploy-skill generalization can ship as a separate follow-up issue. This loses framework deploy-evidence and liveness-verification for the first dogfood; it ships v1 faster.
- **PR 3 fallback: absorb pitch copywriting as a subroutine inside `dev-create-pitch` instead of a sibling skill.** This is the planning brief's documented `Simpler Alternative` 3. Loses the discoverable write- skill pattern but bypasses any unexpected blast radius from the `write-draft-pitch-copy` authoring.

All three fallbacks are documented escape hatches; the primary plan is the three-PR sequence above.

# Checklist

The detailed execution checklist lives in `../planning/plan.md` `## Detailed Checklist` (Workstreams A through H). This implementation phase's specific contributions:

- [ ] Sequence Workstream E.0 (package-identity verification) concurrently with E.1 drafting; bake verified package + binary into `config.yaml`, `package.json`, `SETUP.md`, `README.md`, and `subroutines/media/render-clip.md` in PR 1.
- [ ] Split PR 1 / PR 2 / PR 3 along the three-PR boundary above; never land more than one PR per merge event.
- [ ] PR 1 commit 1: introduce `kind` discriminator + dispatchers + `_internal/` split + Hyperframes bridge files. Parser bridge defaults missing `kind` to `'http-runner'`. All existing integrations validate.
- [ ] PR 1 commit 2: remove parser bridge; migrate `lens/config.yaml` and `seo-spider/config.yaml` to explicit `kind: http-runner`; create `hyperframes/config.yaml` with `kind: cli-shellout`. Tests cover missing-`kind` rejection.
- [ ] PR 1: retire `integrations/docs/app-api-contract.md`; merge content into `integrations/docs/http-runner.md`; update `integrations/verify.ts:30` doc-existence check accordingly.
- [ ] PR 1: per-file audit of `integrations/_internal/ssh.ts` and `ssh.test.ts`; move under `_internal/http-runner/` only if HTTP-runner-specific.
- [ ] PR 1: import-sweep across `integrations/` for `from './_internal/profile'` and `from './_internal/session'`; rewrite every match.
- [ ] PR 2: read the orchestrator's phase-dispatch code; confirm whether `inputs:` is a recognized blueprint-phase field. If not, add support for it as a generic per-phase override surface.
- [ ] PR 2: migrate `.claude/workspaces/seo/blueprints/satellite-network.md` `per-site-deploy` phase to carry `inputs: { deploy_mode: satellite }`. Run satellite-network regression suite.
- [ ] PR 2: audit every other call site of `dev-cf-pages-deploy` across `.claude/workspaces/`, `.claude/skills/`, `.claude/workflow/`; migrate each.
- [ ] PR 2: add Hyperframes browser-policy exception block; run `framework:verify`; if flagged, ship test-covered scanner allowlist.
- [ ] PR 3: full reference-index audit before adding new entries.
- [ ] PR 3: dogfood early in review cycle (not as final merge-blocker). Subdomain mode, genre `audit`, `reports.tamdoma.<tld>` or operator-named.
- [ ] PR 3: dogfood verifies all 8 success criteria above; failures route into `## Review Addendum`.

## Rebuttal Addendum

Codex's independent implementation position is largely compatible with Claude's. We converge on: workstream order (with the same `E.0 → E.1 → D → F → G-partial → A → B+C → G-remainder → H` shape, just with Codex naming "package identity preflight" as the explicit first step ahead of integration-runtime work), explicit `kind` discriminator with no permanent default, blueprint-level dispatch of `write-draft-pitch-copy` and `dev-cf-pages-deploy` (no skill-internal recursion), per-shape doc files, `profile.ts` and `session.ts` relocation under `_internal/http-runner/`, `errors.ts` staying at top level, scanner allowlist only if `framework:verify` proves one is needed (and ships with a hook test), and dogfood in subdomain mode with genre `audit` plus a repeat run plus a simulated render failure.

Three substantive forks remain. One is a genuine concession; one is a partial concession; one is a clarification of grounding rather than a disagreement. Three additive items round it out — concrete details one consultant caught and the other missed; these are not forks and synthesis should absorb both sides.

### Fork 1 — Migration commit shape (Codex correct; concede)

Codex argues: "no checked-in temporary default for missing `kind`; migrate `lens` and `seo-spider` configs in the same atomic integration-runtime commit and make missing `kind` fail immediately." Grounded against the user's no-fallback constraint and the planning brief's Decision item 1.

Claude's independent position proposed a two-step migration inside PR 1 with a temporary parser bridge in commit 1 that defaulted missing `kind` to `'http-runner'`, then commit 2 removed the bridge and migrated the configs. Stated justification: bisectability, reviewability, recoverable mid-state.

Re-evaluating against Codex's argument and the planning brief's locked decision:

- The planning brief locks `kind` as **explicit** with no permanent default. A transient parser bridge is technically a permanent absence of default in the final state, but the user's no-fallback instruction (re-read in `.claude/CLAUDE.md` global rules and reinforced through the synthesis) extends to transient implementation states. The bridge is a fallback even if short-lived.
- Bisectability is real but the cost is modest. The discriminator-dispatch logic and the config-migration changes are mechanically isolated (TypeScript runtime files vs. YAML config files); a regression would be obvious from the diff hunk that introduced it. `git bisect` against a single atomic commit still surfaces the commit; it just doesn't sub-divide it.
- Recoverable mid-state is real but unused in practice. Between commits 1 and 2 in Claude's plan, the framework is in a valid state — but nothing consumes that state. The PR ships both commits together. The bridge's only function is to make commit 1 alone reviewable in isolation, which review tools already provide via file-by-file diff.

**Concede.** The integration-runtime migration ships as one atomic commit (per Codex's checklist Integration Runtime block): discriminator + dispatchers + `_internal/` split + `lens`/`seo-spider` config migration + Hyperframes config + tests, all in one commit. Missing `kind` is a hard validation error from the moment of the commit. The two-step shape from Claude's independent position is retired.

This concession simplifies the migration story and aligns with the user's stated preferences in both `CLAUDE.md` ("No fallback behavior unless I explicitly ask for it") and the planning brief's `## Decision` item 1.

### Fork 2 — Branching strategy (partial concede; synthesis picks based on team posture)

Codex argues: "one implementation branch and multiple reviewable commits, not several independent feature branches. The work is too cross-cutting for fully independent PRs: integration docs, `.claude/docs/reference-index.md`, `framework:verify`, the pitch workspace, shared-library promotion, and deploy-skill widening all need to agree before review can prove the issue is whole."

Claude's independent position proposed three separate PRs (umbrella relax + migration; shared-library + deploy + browser-policy; pitch pipeline + dogfood).

Both approaches are defensible. The decision is a values trade-off, not a correctness one:

| Concern | Three PRs (Claude) | One branch + commits (Codex) |
|---|---|---|
| Rollback granularity | Each workstream rolls back independently | All-or-nothing rollback |
| Review burden per merge | Smaller per-PR diff | One large PR; reviewers see whole picture |
| Reference-index coherence | Compounds drift risk across three merges | One final coherent index update |
| `framework:verify` runs | Three full verification cycles | One full cycle at end |
| Intermediate state on `main` | Loosened umbrella + no consumer; deploy generalized + no consumer | None — main moves only to the complete final state |
| Wall-clock to first merge | Faster (PR 1 mergeable independently) | Slower (whole sequence reviewed at once) |
| Author orchestration overhead | Three merge events, three rebases possible | One merge event |

Codex's strongest argument is the reference-index-coherence one. The index has 100+ entries; three independent merge events with index updates create three potential drift points instead of one. The framework's existing merge-gate (`tamdoma-merge-issue`) catches drift but only at the final merge — intermediate merges can ship index entries that are correct for that PR but inconsistent with the broader emerging picture.

Claude's strongest argument is the rollback-granularity one. If PR 1 turns out to subtly regress a satellite-network test post-merge (despite passing in review), PR 2 and PR 3 don't have to roll back with it. The atomic-merge-event approach amplifies the cost of a post-merge bug.

**Partial concede.** Both shapes work; synthesis should pick one based on the team's deployment posture. If the team's deployment policy is "every merge to `main` triggers framework-wide CI and any post-merge bug is expensive to recover from," Codex's one-branch shape is the safer call (because rollback granularity matters less than landing-event quality). If the team's posture is "multiple merges per day, fast iteration, post-merge bugs are recoverable by a quick revert," Claude's three-PR shape is the more responsive call.

**Synthesis recommendation:** lean Codex's one-branch shape for this specific issue. Reference-index coherence is the right anchor because the issue touches more framework-wide surfaces than any single workstream's scope — promoting libraries, splitting docs, relocating runtime files, generalizing a deploy skill, and adding a new workspace + blueprint + two skills. The framework has not yet established a post-merge-revert workflow for issues this cross-cutting; one merge event minimizes the surface area for revert ambiguity. Inside that one branch, the commits should still be sliced along the workstream boundaries Claude named (E → D → F → G-partial → A → B+C → G-remainder → H) so reviewers can inspect each contract boundary separately, per Codex's own framing.

### Fork 3 — Phase-input surface (clarification, not disagreement)

Codex names a specific file (`phase-input-map.json`) and a specific framework doc (`.claude/workflow/orchestrator/input-manifest.md`) as evidence that "satellite phases already have a parallel phase-input surface, but the implementation should verify whether the orchestrator actually consumes that map before relying on it."

Claude's independent position proposed adding an `inputs:` block to the blueprint phase manifest as a new generic per-phase input-override surface.

Both consultants converge on the principle: a per-phase input override is the right framework-correct shape for the `satellite-network.md` migration. Both flag the same fact-finding step: read the orchestrator's phase-dispatch code first and confirm what surface is already honored before specifying the migration.

Codex's specific file reference (`phase-input-map.json`) is sharper grounding than Claude's generic "blueprint phase manifest `inputs:` block." If `phase-input-map.json` is the live surface, the migration may be a JSON edit rather than a YAML edit in the blueprint manifest. **Adopt Codex's specific file reference into the synthesis.** The implementation drafter's first task in Workstream F is to read `.claude/workflow/orchestrator/input-manifest.md` and inspect whether `phase-input-map.json` (or any equivalently named map) is the existing surface. If it is, migrate the satellite-network phase via that map. If it is not — if `phase-input-map.json` is referenced but unused, or if no such map exists — fall back to Claude's proposal of adding an `inputs:` block to the blueprint phase manifest as a new orchestrator-honored field.

The principle is the same; the specific surface name is a fact-finding output of the implementation phase, not a planning-phase commitment.

### Additive item 1 — `app-api-contract.md` retirement (Claude caught; Codex missed)

Claude's independent position surfaced that `integrations/verify.ts:30` hardcodes `ensureExists(repoRoot, 'integrations/docs/app-api-contract.md')`, and the doc-split work must either retire this file or rename it. Recommendation: retire and merge content into `http-runner.md`.

Codex's checklist Integration Docs block names `README.md`, `http-runner.md`, `cli-shellout.md`, and `add-integration.md`, but does not name `app-api-contract.md`. Without explicit attention, the doc split would land and `bun run integrations:verify` would fail on the next CI run with a missing-file error against `app-api-contract.md`.

**This is not a fork.** Synthesis adopts Claude's catch: the integration-runtime commit's doc-split work explicitly retires `integrations/docs/app-api-contract.md`, merges its content into `integrations/docs/http-runner.md`, and updates `integrations/verify.ts:30` to check `http-runner.md` instead, plus adds a parallel existence check for `cli-shellout.md`.

### Additive item 2 — `scripts/verify-validation-fixtures.py` and `kit/humanizer-contract/rules` (Codex caught; Claude generalized)

Codex's Risks section names a specific failure mode: "the humanizer verifier currently hardcodes `kit/humanizer-contract/rules`; moving the kit without updating `scripts/verify-validation-fixtures.py` will break the fixture suite." Codex's Shared Libraries checklist references the same script and the legacy-full library references.

Claude's independent position named the regression surface generically ("`test-audit-backlink-portfolio` fixture suite (`scripts/verify-validation-fixtures.py`)"), but did not flag the hardcoded `kit/humanizer-contract/rules` path inside the script itself. Codex's specificity is sharper.

**This is not a fork.** Synthesis adopts Codex's catch: the shared-library-promotion commit's checklist explicitly updates `scripts/verify-validation-fixtures.py`'s hardcoded `kit/humanizer-contract/rules` path to the new `_shared/libraries/humanizer-contract/rules` path. The verifier script is part of Workstream D's edit set, not just Workstream D's regression surface.

### Additive item 3 — `dev-create-pitch` SKILL.md local-planning block (Codex caught; Claude implicit)

Codex's Pitch Workspace And Skills checklist names: "Add `.claude/skills/dev-create-pitch/` with subroutine catalog, local-planning block, and leaf subroutines."

Claude's independent position discussed the subroutine catalog and leaf subroutines but did not explicitly name a "local-planning block" as a required SKILL.md section.

The local-planning block is a framework convention for SKILL.md files that orchestrate multi-phase pipelines — it captures per-invocation planning state (which subroutines fire, which checkpoints apply, which artifacts to expect) at the SKILL.md level so the leaf subroutines don't have to re-derive it. The dev-cf-pages-deploy and test-audit-backlink-portfolio precedents both carry this block.

**This is not a fork.** Synthesis adopts Codex's catch: Workstream B's `dev-create-pitch/SKILL.md` includes an explicit local-planning block alongside the subroutine catalog, matching the precedent from the heavyweight-pipeline skills.

### Net position after the rebuttal round

Two genuine concessions to Codex (no parser bridge; one-branch + commits over three PRs as the synthesis recommendation). One clarification adopted from Codex's sharper grounding (phase-input surface verified via `phase-input-map.json` before specifying the migration). Three additive items where each consultant caught a detail the other missed; synthesis absorbs both.

The merged implementation plan:

1. **Workstream order:** E.0 → E.1 → D → F → G-partial → A → B+C parallel → G-remainder → H. E.0 (package-identity preflight) runs concurrently with E.1 drafting.
2. **Branching:** one branch, sliced into reviewable commits along workstream boundaries. Inside that branch, the integration-runtime commit (Workstream E.1) is a single atomic commit with no parser bridge: discriminator + dispatchers + `_internal/` split + `lens`/`seo-spider` config migration + Hyperframes config + tests + `app-api-contract.md` retirement + `verify.ts:30` update.
3. **File moves:** `profile.ts` and `session.ts` to `_internal/http-runner/`. `types.ts` / `config.ts` / `registry.ts` / `errors.ts` / `ssh.ts` / `ssh.test.ts` stay at top level. `_internal/cli-shellout/` is created only if a real CLI helper emerges during drafting; empty folders are not created.
4. **Satellite-network migration:** Workstream F begins with reading `.claude/workflow/orchestrator/input-manifest.md` and inspecting whether `phase-input-map.json` (or equivalent) is the live phase-input surface. Migration uses that surface if it exists; falls back to adding an `inputs:` block to the blueprint phase manifest if not.
5. **Shared-library promotion (Workstream D):** updates `scripts/verify-validation-fixtures.py`'s hardcoded `kit/humanizer-contract/rules` path to the new shared path, alongside the file moves and resolver-path rewrites.
6. **`dev-create-pitch/SKILL.md`** carries a local-planning block per the heavyweight-pipeline precedent.
7. **Package-identity verification, dogfood plan, browser-policy exception handling, and reference-index audit gate** are all unchanged from both consultant positions' converged shape.

No fork requires further user arbitration. Synthesis can finalize `plan.md` against the merged calls above.

## Rebuttal-of-Rebuttal

Written at user request after reading `implementation/codex.md`'s `## Rebuttal Addendum`. Per the workflow's `## Synthesis Rule` item 7, second-order rebuttal rounds happen only when the user opts in.

Codex's rebuttal accepts the three repo-specific findings Claude surfaced (`app-api-contract.md` handling, `_internal/ssh.ts` top-level placement, phase-input fact-finding via `phase-input-map.json` before specifying the migration). The three pushbacks Codex raises are: (1) a sharper commit-shape proposal that supersedes my parser-bridge two-step AND Codex's own one-atomic-commit; (2) narrowing my `app-api-contract.md` retire-recommendation to "read first, then decide"; (3) retiring Claude's `# Simpler Alternative` section from the merged plan entirely. Each is right in its own way; the synthesis absorbs all three.

### Item 1 — Bisectability via no-behavior-change boundary commits (Codex right; concede the better shape)

Codex's proposal: "If we want a cleaner diff, the split should be along no-behavior-change boundaries: first move `profile.ts` and `session.ts` with import rewrites and passing tests, then land the explicit-kind runtime migration. That keeps every checked commit honest. A commit that accepts omitted `kind` teaches the codebase a rule we already know we do not want."

This is materially better than either Claude's parser-bridge two-step (which I already conceded was a fallback in spirit) or Codex's own one-atomic-commit (which preserves bisectability only at the diff-hunk level). The no-behavior-change boundary buys real bisectability without teaching the codebase any rule we don't want to keep:

- **Commit 1: "relocate `_internal/profile.ts` and `_internal/session.ts` under `_internal/http-runner/`; rewrite imports."** A pure file move with import rewrites. Every existing test passes after this commit. `bun run integrations:verify` passes. `lens` and `seo-spider` continue to function. The `IntegrationConfig` type, validation, registry, and verifier are unchanged. No `kind` discriminator yet; no config migration yet; no parser bridge. The only behavior change at runtime is the import-path strings, which are mechanical.
- **Commit 2: "introduce `kind` discriminator; require explicit `kind` in every config; rewrite validator/registry/verifier as discriminated-union dispatchers; migrate `lens` and `seo-spider` configs to `kind: http-runner`; add `hyperframes` config with `kind: cli-shellout`; retire-or-preserve `app-api-contract.md` per the read-and-decide step below; update `verify.ts:30`; add `hyperframes.test.ts` and missing-`kind` rejection tests."** This is the load-bearing contract change. Missing `kind` is a hard error from the moment of this commit. No bridge, no fallback. Every checked commit before and after this is honest.

This shape preserves the bisectability I argued for in my independent position WITHOUT introducing the parser bridge I conceded. Codex's framing closes the gap between our positions: my underlying motivation (commit-by-commit honesty for `git bisect`) is satisfied by the file-move commit; Codex's underlying motivation (no fallback rules in the codebase, even transiently) is satisfied by removing the parser bridge entirely.

**Adopt Codex's commit shape.** The merged implementation plan replaces my one-atomic-commit concession with the two-commit no-behavior-change boundary:

1. Workstream E commit 1: pure file move + import rewrites.
2. Workstream E commit 2: discriminator + dispatchers + config migration + Hyperframes bridge + tests + `app-api-contract.md` read-and-decide.

### Item 2 — `app-api-contract.md` "read first, then decide" (Codex right; concede the narrowing)

Codex's narrowing: "Retiring it may be correct if `http-runner.md` fully absorbs the agent API contract, but the implementation should first read the existing doc. If it contains app-side API obligations that remain useful outside the runner machinery, keep it and link it from `http-runner.md` instead of deleting it. The only hard requirement is that `integrations/verify.ts` match the final docs model and that the docs do not duplicate conflicting contracts."

My independent position pre-committed to retirement without reading `app-api-contract.md` first. Codex's correction is right: the right move is to read the existing content, weigh whether the app-side API obligations are HTTP-runner-specific or carry general framework contracts that apply outside the runner (e.g., the contract between an integration's `index.ts` module and any consumer that walks the registry), and decide based on what's actually in the file:

- **If the doc's content is entirely HTTP-runner agent-API specific:** retire and fold into `http-runner.md`. Update `verify.ts:30` accordingly.
- **If the doc carries content with framework-general applicability:** preserve at its current path or rename to a more accurate name (e.g., `integrations/docs/agent-api-contract.md`), link from `http-runner.md`, and keep `verify.ts:30`'s existence check at the preserved path.

The verifier-side change is the same either way: `verify.ts:30` must match the final docs filesystem. The doc-side change is the open question Codex correctly insists I leave open until the implementation-phase read.

**Adopt Codex's narrowing.** The merged plan replaces "retire `app-api-contract.md` and fold into `http-runner.md`" with "read `app-api-contract.md` during Workstream E commit 2 drafting; retire-or-preserve based on content fit; either way, update `verify.ts:30` to match the final docs filesystem."

### Item 3 — `# Simpler Alternative` section out of the merged plan (Codex mostly right; partial concede)

Codex's pushback: "Claude's fallback section should not enter the synthesized execution plan as written. It names broad escape hatches that weaken already-approved planning decisions: deferring the `_internal/` split, shelling out directly to Wrangler instead of using `dev-cf-pages-deploy`, or absorbing `write-draft-pitch-copy` back into `dev-create-pitch`. Those are not implementation simplifications; they reopen planning forks. If implementation hits a concrete blocker, the plan can record a blocked reason or ask for a targeted scope reduction. It should not pre-authorize alternate architectures that bypass the merged planning contract."

This is partially right and partially overcorrected. The distinction Codex needs to make explicit:

- **Architecture-reopening fallbacks** (skip the deploy-skill generalization; absorb pitch copywriting back into `dev-create-pitch`; skip the `integrations/` runtime relax entirely): Codex is right. These reopen planning forks that the planning synthesis explicitly closed. They do not belong in the implementation plan as pre-authorized escape hatches. If implementation drafting hits a blocker that would require one of these, the right framework response is `Status: Blocked` + `Blocked by: <reason>` + `Unblocks when: <condition>` per the workflow's blocked-state rule, plus a user check-in. NOT a pre-authorized scope cut.
- **Implementation-level deferrals** (keep `_internal/cli-shellout/` empty for v1 if no real helper emerges): these are NOT planning-fork reopens. The planning brief explicitly permits the `_internal/cli-shellout/` subfolder to be empty for v1 ("may be empty or contain only a thin validator"). Codex's own checklist Integration Runtime block agrees: "Create `_internal/cli-shellout/` only if the implementation produces a real CLI helper; an empty folder is not useful." That's an implementation-level decision the implementation phase is supposed to make.

The right merged shape:

- Retire my PR 2 fallback (skip deploy generalization, shell out to wrangler) and PR 3 fallback (absorb pitch copywriting) from the merged plan. Codex is right: these reopen planning forks.
- My PR 1 fallback ("ship the discriminator + dispatchers without the `_internal/` split") is on the edge: the planning brief explicitly locks the `_internal/` split, so deferring it does reopen a planning fork. Retire that one too.
- Keep the implementation-level deferrals as in-line implementation-phase decisions inside their workstream descriptions, NOT as a top-level `# Simpler Alternative` section. Example: Workstream E commit 2's checklist already correctly handles the `_internal/cli-shellout/` empty-folder case without elevating it to a fallback.

**Adopt Codex's framing.** The merged `plan.md` does not carry a `# Simpler Alternative` section. Implementation-level deferrals live as in-line decisions inside their workstream descriptions. Architecture-reopening fallbacks are explicitly OUT of the merged plan; if implementation hits a real blocker, the workflow's blocked-state rule applies and the user is consulted before any scope cut.

### Net position after the second-order round

Three more concessions to Codex, all of which sharpen the merged plan:

1. **Commit shape inside Workstream E:** two commits along no-behavior-change boundaries (file move; then runtime migration). Replaces both my parser-bridge two-step and Codex's one-atomic-commit. Better than either.
2. **`app-api-contract.md` action:** read-first-then-decide, not pre-committed retirement. Either path (retire + fold OR preserve + link) is valid; choice is an implementation-phase output, not a planning-phase commitment.
3. **`# Simpler Alternative` section retired from the merged plan.** Architecture-reopening fallbacks are off-limits as pre-authorized escape hatches; if blocked, the workflow's blocked-state rule applies. Implementation-level deferrals remain in-line in their workstream descriptions.

Combined with the first-order rebuttal concessions, the fully merged implementation plan now carries:

1. **Workstream order:** E.0 → E.1 (two commits) → D → F → G-partial → A → B+C parallel → G-remainder → H.
2. **Branching:** one branch with workstream-sliced commits along the order above.
3. **Workstream E commit shape:** commit 1 = pure file move under `_internal/http-runner/` + import rewrites + tests pass; commit 2 = discriminator + dispatchers + explicit-`kind` migration of `lens`/`seo-spider` configs + Hyperframes config + tests + `app-api-contract.md` read-and-decide + `verify.ts:30` update + Hyperframes bridge files.
4. **File moves:** `profile.ts` and `session.ts` to `_internal/http-runner/`. `types.ts` / `config.ts` / `registry.ts` / `errors.ts` / `ssh.ts` / `ssh.test.ts` stay at top level. `_internal/cli-shellout/` only created if a real helper emerges; empty folders not created.
5. **Satellite-network migration mechanics:** Workstream F begins by inspecting `.claude/workflow/orchestrator/input-manifest.md` and any live `phase-input-map.json`; migrates via that surface if it exists; falls back to a blueprint-phase `inputs:` block only if no live surface is found.
6. **Shared-library promotion (Workstream D):** includes the `scripts/verify-validation-fixtures.py` hardcoded-path update to `_shared/libraries/humanizer-contract/rules`.
7. **`dev-create-pitch/SKILL.md`** carries a local-planning block per heavyweight-pipeline precedent.
8. **Package-identity verification:** operator manual check + `npm view` automated probe, both required, baked into config + `package.json` + `SETUP.md` + `subroutines/media/render-clip.md`.
9. **Dogfood plan:** subdomain mode, genre `audit`, `reports.tamdoma.<tld>` or operator-named, eight verifiable success criteria.
10. **No `# Simpler Alternative` section in the merged plan.** Implementation-level deferrals live in-line in their workstream descriptions. Architecture-reopens trigger the workflow's blocked-state rule.

Synthesis can finalize `plan.md` against these merged calls. No fork requires user arbitration unless the user wants to revisit a previously-locked decision.

## Addendum Log

- 2026-05-12: Claude independent implementation position drafted. Seven implementation-phase decisions landed: (1) workstream order `E.0 → E.1 → D → F → G-partial → A → B+C parallel → G-remainder → H`; (2) three-PR slicing (umbrella relax + lens/seo-spider migration + Hyperframes bridge; shared-library promotion + deploy generalization + browser-policy exception; pitch pipeline + reference-index audit + dogfood); (3) two-step migration commit shape inside PR 1 with a temporary parser bridge in commit 1 and migration + bridge removal in commit 2; (4) concrete file moves naming `profile.ts` and `session.ts` as relocations, `types.ts` / `config.ts` / `registry.ts` / `errors.ts` staying at top level, `ssh.ts` per-file audit, and `integrations/docs/app-api-contract.md` retirement merged into `http-runner.md`; (5) satellite-network migration via per-phase `inputs:` block on the blueprint manifest with an orchestrator audit as PR 2's first step; (6) package-identity verification by operator manual check + automated `npm view` probe, both required, baked into config + package.json + SETUP.md + render-clip subroutine; (7) dogfood plan: subdomain mode, genre `audit`, `reports.tamdoma.<tld>` or operator-named, eight verifiable success criteria. Ten implementation-phase risks recorded with mitigations. Three documented fallbacks per PR for scope-balloon recovery.
- 2026-05-12: Claude implementation rebuttal addendum written. Conceded two of Codex's positions: (a) no parser bridge — the integration-runtime migration ships as a single atomic commit (discriminator + dispatchers + `_internal/` split + `lens`/`seo-spider` config migration + Hyperframes config + tests, all together), aligning with the user's no-fallback constraint; (b) one branch with workstream-sliced commits over three separate PRs, anchored on reference-index coherence across this cross-cutting issue. Adopted Codex's sharper grounding on the phase-input surface: Workstream F begins by inspecting `.claude/workflow/orchestrator/input-manifest.md` and any live `phase-input-map.json` before specifying the satellite-network migration mechanics. Three additive items absorbed: Claude's `app-api-contract.md` retirement catch (Codex missed); Codex's `scripts/verify-validation-fixtures.py` hardcoded path catch (Claude generalized); Codex's `dev-create-pitch/SKILL.md` local-planning block catch (Claude implicit). No forks require further user arbitration.
- 2026-05-12: Claude implementation rebuttal-of-rebuttal written at user request. Three more concessions to Codex: (a) replaced the one-atomic-commit shape inside Workstream E with a two-commit no-behavior-change boundary — commit 1 is a pure file move of `profile.ts` and `session.ts` under `_internal/http-runner/` with import rewrites and passing tests; commit 2 is the discriminator + dispatchers + config migration + Hyperframes bridge + `app-api-contract.md` decision + `verify.ts:30` update, all in one. This buys real `git bisect` granularity without any transient fallback rules in the codebase; (b) narrowed the `app-api-contract.md` action from pre-committed retirement to "read first, then retire-or-preserve based on content fit"; the verifier-side update is mandatory either way; (c) retired the `# Simpler Alternative` section from the merged plan. Architecture-reopening fallbacks (skip the deploy generalization, absorb pitch copywriting, defer the `_internal/` split) reopen planning forks and are off-limits as pre-authorized escape hatches; if implementation hits a real blocker, the workflow's blocked-state rule applies and the user is consulted. Implementation-level deferrals (like `_internal/cli-shellout/` staying empty for v1) remain as in-line implementation-phase decisions inside their workstream descriptions. Synthesis can finalize `plan.md` against the fully merged calls.
