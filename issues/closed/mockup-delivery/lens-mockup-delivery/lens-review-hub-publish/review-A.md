# Review A — lens-review-hub-publish

Base: e077b26b850e1f83bc53cf3be1a7e827193283c1. Diff reviewed: 11 files, +319/-106 across 5 commits.
Checks run during review: `bun run hooks:typecheck` clean; `contracts:verify`, `hooks:parity`, `hooks:selftest`, and targeted test files were green at implementation time and unchanged since.

## Verdicts

### Criterion 1 — AMBIGUOUS broadcast backlink naming publish.json — Pass
Covered by `landing-audit.test.ts` 'AMBIGUOUS report includes a ready-to-send ... publish.json' (selection-active-set, still passing). No new work needed; consistent with plan.

### Criterion 2 — publish.json names all published paths with byte counts — Pass
Covered by `lens.test.ts` 'review metadata enumerates every published HTML path with byte counts'. Verified at implementation; unchanged.

### Criterion 3 — interrupted upload leaves unresolved mirror — Pass
`connectors/publish.md` Step 3 now states writes-before-deletes ordering and the unresolved-mirror outcome; `lens.test.ts` 'prune never runs after a failed upload' is the functional proof. Prose contract + code-backed test matches the fix-bar.

### Criterion 4 — publish.json drives relayed-pick resolution — Pass (prose contract)
All four blueprints' checkpoint contracts require resolving the relayed pick against `_lens-review/round-NNN/publish.json` and refusing anything outside it. `selection-active-set.test.ts` 'unknown path halts on pick outside the declared set' backs the writer. Prose-only enforcement is the accepted plan decision (D8-style); noted as known limitation.

### Criterion 5 — orchestrator rechecks selection before refine dispatch — Partial → see Fix 1
The blueprint prose exists (all four checkpoint contracts and `chosen_variant_path` field renames), but the mechanical half is missing on the surface that matters. See Fix 1.

### Criterion 6 — caller-supplied differing path refused with chosen_variant_path_conflicts_with_selection — Fail → Fix 1
Reason code exists but never fires on the dispatch the criterion names. See Fix 1.

### Criterion 7 — route default + conformance check — Pass
All four blueprints carry `route: default` on `lens-client-review`. `checkPhaseRoutes` resolves the route's entry list and fires `phase-mockup-route-missing-publish` when `connectors/publish` is absent; `default` is asserted, `site-review`/`pull` fire, and blueprint-vs-extension.yaml paths are both covered (T61–T66, all passing). Handoff `route: pull|resolve` overrides stay legal as designed. `dev-lens-connector` declares `default` with `connectors/doctor`, `connectors/provision`, `connectors/publish` — entry-list assertion holds on real data.

## Fixes

### Fix 1 — conflict refusal never reaches the mockups-refine dispatch (criteria 5 and 6)

**Concrete defect.** `resolveChosenVariant` and the new conflict refusal run only inside `applyPageAssemblyFidelityDerivation`, which early-returns unless `input.scope === 'page-assembly'` (handoff-resolver.ts:449). `mockups-refine` phases declare no scope, so every refine dispatch drafts through the generic path (`resolveImmediateEntry` → overlay value → `resolveDependencyEntry` glob) which never calls `recordedSelectedArtifactPath()`. The selection record is consulted on no surface except `dev-build-astro` page-assembly.

**Reproduction** (run at base+diff, real `draft()` call): workspace `state.md` records `selected_artifact_path: .temp/repro-refine/variant-02-bold.html`; a `design-create-mockup` / `mockups-refine` draft with overlay `inputs.chosen_variant_path: .temp/repro-refine/variant-01-clean.html` produces `draft_handoff.inputs.chosen_variant_path = variant-01-clean.html` with `ambiguous_fields: []`. The differing value is adopted silently. With no overlay, two on-disk variants yield AMBIGUOUS on glob candidates — the recorded selection is never read.

**Why it fails the criteria.** Criterion 6 requires refusal with `chosen_variant_path_conflicts_with_selection` when a caller-supplied path differs; on the refine dispatch the reason never fires and the conflicting value ships in the draft. The updated checkpoint contract promises the orchestrator "re-reads the selection record and derives `chosen_variant_path` from it" — the drafting tool itself neither derives it nor refuses a contradiction, and `skill-dependencies.yaml`'s `chosen_variant_path` note ("the workspace selection record is consulted before the glob candidates and overrides them when present") is untrue for every skill whose phase carries no `scope`. Result: the pick the tool produces can silently disagree with the pick the client made.

**Suggested direction** (B's judgment): hoist the selection-read plus conflict branch so it guards `CHOSEN_VARIANT_KEY` resolution generally — e.g. a selection-aware step ahead of `resolveImmediateEntry`'s overlay leg in `resolveRequiredEntries`, or a `resolveChosenVariant` invocation for `entry.key === CHOSEN_VARIANT_KEY` inside `resolveDependencyEntry` when no overlay/existing value is present. Must preserve: supplied==recorded resolves; supplied!=recorded reports `chosen_variant_path_conflicts_with_selection` naming both paths; no selection → unchanged behavior; page-assembly surface unchanged. Add a test on the non-scoped path (skill `design-create-mockup`, no `scope`, recorded selection + differing overlay → AMBIGUOUS, draft does not adopt the differing value). If B decides the refine-path contract is intentionally prose-only, that decision contradicts criterion 6's "refused, never adopted" wording and should go back to A, not be silent.

## Nits (non-blocking)

- `checksums.json` regenerated entries reorder some fields (e.g. `strings`/`rounds` on invariant extractor entries) — generated-file noise, harmless.
- `.temp/repro-refine` and `.spec` fixture writes from the reproduction were confined to the worktree; no leaf artifacts touched.
