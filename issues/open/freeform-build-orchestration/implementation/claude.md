# Position

The planning brief is execution-ready as written, and the implementation is genuinely small: one new file plus three documentation edits, no TypeScript, no new abstraction. My independent position is about *execution sequencing and the single real empirical risk*, not about reopening any locked decision.

The only thing this issue does not yet know for certain is F7 — whether a zero-blueprint package survives the full `framework:verify` chain — because every workspace shipping today carries at least one blueprint. Everything else is settled by contract. The right execution shape therefore front-loads that one unknown: create the manifest first, run the full verify chain immediately, and only then make the documentation edits. This isolates any zero-blueprint failure to the smallest possible diff (a single 4-line file) before any doc change can muddy the signal.

A load-bearing confirmation makes that ordering safe: the in-chain reference-index drift auditor and merge classifier both run in `--self-test` mode inside `framework:verify` (`package.json`), so they do not read the live `.claude/workspaces/` tree. A manifest-only tree with no `.claude/workspaces/apps/` index row is therefore expected to pass the chain — the missing row is a merge-time drift artifact, never an in-chain gate (`issues/.scripts/audit-reference-index-drift.ts`). That is exactly why verify-after-manifest is a clean isolation point rather than a guaranteed red.

The package is recognized by its manifest alone, so no blueprint and no `blueprints/.gitkeep` should be created — the resolver keeps any `.claude/workspaces/<name>/` directory with a readable `manifest.yaml` and returns an empty blueprint list for a missing `blueprints/` directory (`.claude/hooks/infrastructure/blueprint-resolution.ts`), and the contracts verifier discovers blueprints only where they exist (`.claude/workflow/scripts/contracts-verify.ts`).

# Recommended Direction

Execute as four artifacts in this order, with two verify checkpoints:

1. **Manifest.** Create `.claude/workspaces/apps/manifest.yaml` with exactly four lines, mirroring `.claude/workspaces/website/manifest.yaml` field-for-field (trailing-slash `apps/` is mandatory because `validatePlacement()` requires `default_artifact_root` to equal `<name>/` for `scope: named`, `.claude/hooks/infrastructure/blueprint-resolution.ts`):
   - `name: apps`
   - `scope: named`
   - `default_artifact_root: apps/`
   - `default_planning_root: .spec/workspaces/apps/`
   No `blueprints/` directory.

2. **Verify checkpoint #1 (manifest only).** Run `bun run framework:verify`. This empirically closes OQ1/F7 against the smallest diff. The chain members that can actually react to a new workspace are `hooks:verify`, `bun .claude/hooks/tests/test-workspace-paths.ts`, and `contracts:verify` (`package.json`). Expected green; the `--self-test` drift/classify auditors will not complain about the missing index row. If it is red here, the failing chain member names the exact contract a zero-blueprint package violates — and only that signal justifies revisiting a `blueprints/.gitkeep`.

3. **Reference-index row.** Add one directory-level row to the workspaces table in `.claude/docs/reference-index.md`, adjacent to the existing `.claude/workspaces/pitch/` and `.claude/workspaces/strategy/` directory rows (lines 334-335), matching their `| Path | Purpose | Related Docs |` shape — for example: `` | `.claude/workspaces/apps/` | Apps workspace package: blueprint-less named workspace for custom client apps at `apps/<app-name>/`, built through the root `issues/` lifecycle; consume-only shared deliverables. | `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md` | `` (`.claude/docs/reference-index.md`).

4. **`llm-context.md` correction + mention.** In the `### Workspaces` block, soften the falsified clause at line 123 ("a `manifest.yaml` and `blueprints/` subfolder") to make `blueprints/` optional, and add one compact line: apps is a blueprint-less named workspace built through the root `issues/` lifecycle with deliverables at `apps/<app-name>/`. Consume-only is already documented at line 97 ("Any workspace can read these"), so do not restate it (`.claude/docs/llm-context.md`).

5. **`framework-overview.md` dedicated note.** Add a short `## Apps Workspace` section mirroring the brevity of the existing `## Pitch Workspace` precedent at line 397 (there is no flat workspace enumeration to append to): apps are custom client apps built through the root `issues/` lifecycle with deliverables at `apps/<app-name>/`, consuming `.spec/shared/deliverables/` and promoting nothing back (`.claude/docs/framework-overview.md`).

6. **Verify checkpoint #2 (after docs).** Run `bun run framework:verify` again. This run catches anything the doc edits could trip — the doc-structure scanners (`sections:scan`, `test:canonical-section-coherence`, `test:section-required-fields`) are the realistic failure surface for adding a new `## Apps Workspace` heading, not the manifest.

7. **No `hooks:typecheck` unless a `.ts` surface is touched** — none is expected; this is one YAML file plus markdown.

Validate activation by reading the contract only. `admin-activate-workspace apps` resolves the package by name, sets the root sentinel `workspace: apps`, creates `.spec/workspaces/apps/` runtime state, and eagerly creates/reuses the named artifact root `apps/` via `ensureSpecExists()` (`.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`). Do not run activation in this framework checkout — it would flip the framework's own root sentinel and scaffold an `apps/` folder here.

# Risks

- **F7 empirical (primary).** A zero-blueprint package is unprecedented in the live tree; some chain member could assert a blueprint exists. Mitigation is the verify-after-manifest checkpoint, which isolates the failure to a 4-line diff and names the offending contract. The `.gitkeep` escape hatch is used only if that checkpoint is red and the failing member specifically needs a present `blueprints/` directory (`.claude/workflow/scripts/contracts-verify.ts`).
- **Doc-structure scanners (secondary).** Adding the `## Apps Workspace` heading to `framework-overview.md` is the most plausible verify-run-#2 failure, because section-coherence and section-required-fields checks run in the chain (`package.json`). If they fire, the fix is matching the exact heading/structure the scanner expects, mirroring `## Pitch Workspace`. I cannot assert these checks are heading-agnostic without reading them, so this stays a flagged watch item rather than a dismissed one.
- **Markdown table integrity.** A malformed reference-index row breaks the table for any reader; the row must mirror the pitch/strategy rows column-for-column (`.claude/docs/reference-index.md`).
- **Merge-time drift (accepted, not a verify failure).** Omitting the index row would not fail `framework:verify` but would emit an avoidable `route-back-required` drift row at merge; adding it in the same branch makes the merge-time auditor a no-op for the manifest add (`issues/.scripts/audit-reference-index-drift.ts`).
- **Scope drift in prose.** The two doc edits must not imply blueprint execution, skill delegation, skill-gap recommendation, orchestration, or promotion from apps — those are locked non-goals; the wording stays "built through the root `issues/` lifecycle, consume-only."

# Simpler Alternative

Collapse the two verify checkpoints into one final run. This is the genuinely smaller-effort path and is defensible because all four edits are independent and additive. I recommend against it: the entire empirical uncertainty in this issue is F7, and a single end-of-run verify mixes a possible zero-blueprint failure with possible doc-scanner failures, costing a bisect that the manifest-first checkpoint avoids for the price of one extra command. The four artifacts themselves are already the minimal correct set — there is nothing smaller to cut, because the `llm-context.md` correction is mandatory (line 123 is factually falsified by a blueprint-less package) and dropping the index row only defers a guaranteed merge-time route-back.

# Checklist

### Workstream A — Manifest

- [ ] Create `.claude/workspaces/apps/manifest.yaml` with the exact four fields; diff against `.claude/workspaces/website/manifest.yaml` to confirm only the `apps`/`apps/`/`.spec/workspaces/apps/` substitutions differ (no trailing-slash drift, `scope: named`).
- [ ] Do not create `blueprints/` or a `.gitkeep`.

### Workstream B — Verify checkpoint #1

- [ ] Run `bun run framework:verify` with only the manifest added; confirm green.
- [ ] If red, record the failing chain member and the exact contract it asserts; evaluate `blueprints/.gitkeep` only if that member requires a present `blueprints/` directory.

### Workstream C — Registration & documentation

- [ ] Add the `.claude/workspaces/apps/` directory row to the workspaces table in `.claude/docs/reference-index.md`, mirroring the pitch/strategy rows.
- [ ] Soften `.claude/docs/llm-context.md` line 123 to make `blueprints/` optional and add one compact apps line in `### Workspaces`; do not restate consume-only (already line 97).
- [ ] Add a short `## Apps Workspace` section to `.claude/docs/framework-overview.md` mirroring `## Pitch Workspace`.
- [ ] Re-read all three edits to confirm no prose implies orchestration, blueprint execution, skill delegation/recommendation, or promotion from apps.

### Workstream D — Verify checkpoint #2 & regression

- [ ] Run `bun run framework:verify` after the doc edits; confirm green (watch the doc-structure scanners).
- [ ] Confirm existing workspaces (`website`, `strategy`, `global`, `pitch`, `seo`, `landing-pages`) still resolve and that `apps` adds no duplicate-slug or cross-package blueprint conflict.
- [ ] Confirm no change to `dev-build-astro`, the `website` gates, the mini-blueprint walk, or the issues lifecycle scripts.
- [ ] Run `bun run hooks:typecheck` only if a `.ts` surface was touched (expected: none).

## Rebuttal Addendum

Codex and I land on the same execution shape: a four-line manifest-only `apps` package mirroring `.claude/workspaces/website/manifest.yaml`, no `blueprints/` directory and no speculative `.gitkeep`, the same three doc edits (a `.claude/workspaces/apps/` directory row, a `blueprints/`-optional softening plus compact apps mention in `llm-context.md`, a short dedicated apps note in `framework-overview.md`), activation validated by reading the contract rather than running `admin-activate-workspace apps` in this checkout, and `bun run framework:verify` as the empirical closure with no `hooks:typecheck` unless a `.ts` surface changes. I will not re-argue those. Three deltas are worth resolving; on two I move toward Codex, on one I hold and defend my position.

**Adopt — Codex's pre-verify code-read of the resolver, named at function granularity.** Codex confirms by reading code that `listWorkspacePackages()` enumerates `apps` from its manifest and that `listBlueprintFiles('apps')` returns `[]` when `blueprints/` is absent (`.claude/hooks/infrastructure/blueprint-resolution.ts`). My independent position asserted the same resolver tolerance but only gestured at the file; Codex's framing is sharper because it converts F7's "contract says green" into a static, checkable claim against two named functions *before* any command runs. I adopt it: read those two functions first, which makes the verify-after-manifest run a confirmation rather than a probe. This strengthens, not replaces, the empirical run — the resolver returning `[]` in source does not prove the *whole* `framework:verify` chain tolerates a zero-blueprint package, which is exactly why the run still matters (`package.json`).

**Affirm — Codex is right that the stale implementation seed is the biggest process risk, and it belongs to synthesis.** Codex's first risk is that `implementation/plan.md` still reads "Pending planning approval" and must be rewritten into a current execution contract before `implement-issue` runs from it. That is correct and concrete: the seed's Scope, Deliverables, Ordered Execution, and Risks are all literally "Pending planning approval" placeholder text (`issues/open/freeform-build-orchestration/implementation/plan.md`). My independent position implicitly assumed a finalized brief and did not foreground this. I affirm it — but it is an implementation-*synthesis* action, not an execution step: synthesis must rewrite `implementation/plan.md` from the synthesized planning decision (`issues/open/freeform-build-orchestration/planning/plan.md`) so neither consultant executes against the seed. This belongs in the synthesis step, not as a code edit either of us proposes now.

**Hold — two verify checkpoints, not one.** Codex's checklist runs `bun run framework:verify` once, "after the manifest/docs edits." My recommended direction runs it twice: once with only the manifest present (to isolate F7), then again after the three doc edits. I hold the two-checkpoint shape, and the reason is grounded in a risk Codex's own risk list omits. F7 is not the only thing that can turn the chain red: adding a new `## Apps Workspace` H2 to `framework-overview.md` is the more plausible failure, because the chain runs doc-structure scanners (`sections:scan`, `test:canonical-section-coherence`, `test:section-required-fields` — `package.json`) that can react to a new heading. A single end-of-run verify therefore mixes two independent failure modes — a first-of-its-kind blueprint-less package and a doc-scanner reaction — into one red signal, costing a bisect. The manifest-only checkpoint buys that bisect for the price of one extra command, and the `--self-test` drift/classify auditors mean the manifest-only tree is expected green even without the index row (`issues/.scripts/audit-reference-index-drift.ts`). This is the same trade I rejected in my own `# Simpler Alternative`; Codex's single-run checklist is that simpler path, and the doc-scanner risk is precisely why I do not take it.

Net: I adopt Codex's function-level resolver read and its "rewrite the seed at synthesis" guard, and I hold the two-checkpoint verify ordering on the strength of the doc-scanner risk. No residual disagreement requires an operator decision; both positions converge on the same four artifacts and the same no-activation-in-this-repo discipline, and synthesis can fold in the two adopted refinements.

## Addendum Log

- 2026-06-22 — Placeholder created during seed import.
- 2026-06-22 — Claude independent implementation position written from `implementation/plan.md` plus inherited `planning/plan.md`, grounded against live verify-chain composition (`package.json`), the resolver/verifier blueprint tolerance, and the exact doc edit sites (`reference-index.md:334-335`, `llm-context.md:123`, `framework-overview.md:397`), without reading `implementation/codex.md`.
- 2026-06-22 — Claude implementation rebuttal addendum written against Codex's independent implementation position (not its pending rebuttal). Adopted Codex's function-level pre-verify resolver read (`listWorkspacePackages()` / `listBlueprintFiles('apps')`) and its "rewrite the stale `implementation/plan.md` seed at synthesis" process guard; held the two-checkpoint verify ordering (manifest-only isolation, then post-docs run) against Codex's single end-of-run verify, grounded in the doc-structure scanner risk (`sections:scan`, `test:canonical-section-coherence`, `test:section-required-fields`) that Codex's risk list omits. No operator fork remains.
