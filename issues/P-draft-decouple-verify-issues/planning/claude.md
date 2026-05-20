# Position

The defect described in `planning/plan.md` is real, reproducible, and entirely framework-owned. I confirmed the live evidence independently:

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:250-254` is the single point of coupling between `framework:verify` and `issues/`.
- `issues/satellite-network/` is currently absent on disk, which means `framework:verify` is broken on `main` right now (the script throws `Coordination Ask Registry issue root missing for satellite-network-blueprint-orc` before any of its row probes run).
- The architecture doc (`.claude/docs/architecture.md` lines 7-34) names exactly three runtime zones — `.claude/`, `.spec/`, root output folders — and excludes `issues/`. The framework-overview doc reinforces the same three-zone model.
- The neighboring `validateNoParallelArtifacts()` guard already proves the framework intends one canonical home for this registry; the JSON twin path it guards literally sits inside one of the candidate new homes (`.claude/workspaces/seo/satellite-network/`).

The plan's three forks are the right ones to resolve. My positions on each follow. I do not believe a meaningful fourth fork exists; sequencing, recovery, and rollout are implementation details that belong in `implementation/plan.md`, not in this planning decision.

# Recommended Direction

## Fork 1 — New home: `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`

Pick Option C (the existing tracked fixture root that the consumer script already imports from). Reasoning:

- **Same script, same fixture root, same naming convention.** Lines 16-20 of `test-satellite-network-blueprint.ts` already import five stubs and two `network-config.*.json` files from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`. The directory name *literally* describes its role: "blueprint integration fixture." Adding the registry markdown here continues the existing pattern instead of inventing a new one.
- **Zero new framework folder patterns.** Options A and B in the seed each introduce a new `fixtures/` subfolder where none exists today. Option A creates `.claude/workflow/scripts/fixtures/` (no other framework script has a fixtures sibling there). Option B creates `.claude/workspaces/seo/satellite-network/fixtures/` (the workspace package today contains `examples/`, `lib/`, `schemas/`, `scripts/`, `per-site-template/`, `README.md`, `runbook.md`, and `phase-input-map.json` — no `fixtures/`). Both options install a parallel naming convention alongside the already-tracked `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`.
- **`.spec/` is a documented framework runtime zone.** Despite the root `.gitignore` line `.spec/`, `git ls-files .spec/` confirms specific `.spec/` paths are un-ignored and tracked. The architecture doc (line 16-21) explicitly names `.spec/` as one of three runtime zones. The seed's worry about `.spec/` being gitignored is mooted by the un-ignore pattern that already promotes the blueprint-integration-fixture tree into tracked status.
- **Co-locates test data with its only consumer.** The 9-row registry is read by exactly one test (`validateCoordinationRegistry()` in `test-satellite-network-blueprint.ts`). Storing it next to the other fixtures that same test imports keeps the test's full input set discoverable in one place.

## Fork 2 — Guard shape: content-shape scan over `issues/`

Pick a guard that scans `.md` files under `issues/` (recursively) and asserts none contains the canonical registry header row `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |`. Pair this with a positive existence check on the new canonical path.

Concretely:

```ts
function validateNoParallelArtifacts(): Result {
  const hasCommands = existsSync(join('.claude', 'commands'));
  const hasRegistryJson = existsSync(join('.claude', 'workspaces', 'seo', 'satellite-network', 'coordination-ask-registry.json'));
  const hasCanonicalRegistry = existsSync(REGISTRY_FIXTURE_PATH);
  const issuesRegistryShadows = findIssueRegistryShadows();
  const pass = !hasCommands && !hasRegistryJson && hasCanonicalRegistry && issuesRegistryShadows.length === 0;
  return assertResult(
    'no-parallel-command-or-registry',
    pass,
    `commands=${hasCommands} registry_json=${hasRegistryJson} canonical=${hasCanonicalRegistry} issues_shadows=${issuesRegistryShadows.join(',')}`
  );
}
```

Where `findIssueRegistryShadows()` walks `issues/` (if it exists), reads each `.md`, and returns paths that contain the header row.

Reasoning:

- **Catches the actual failure mode.** The resurrection happens because a markdown file under `issues/` is treated as canonical. Detecting the header row is the precise content-shape signal.
- **Slug-agnostic.** A future operator could re-host the registry under any issue slug (not just `satellite-network`). Scanning by content protects against that.
- **Asymmetric pair with the existing JSON-twin check.** The JSON twin guard is a path-existence check at a *specific* path because the JSON form has a known canonical destination. The markdown form has no canonical destination *under `issues/`* — the canonical home is now in `.spec/`. A content-shape scan is the right complement.
- **Adds a positive check.** Without `hasCanonicalRegistry`, a silent deletion of the new fixture path would let `framework:verify` keep passing only because nothing exercises `parseRegistryRows()` yet during the guard step. The positive check fails fast if the canonical fixture disappears.

Reject the simpler "no `issues/satellite-network/` directory" check: it pins one slug and silently allows the same content under any other slug. Reject the broadest "no markdown anywhere under `issues/` that contains the header" only if it produces measurable false positives — in practice this header is sufficiently distinctive that false positives are vanishingly unlikely.

## Fork 3 — Doc rule scope: narrow rule in `architecture.md` § Verification only

Add one short paragraph to `.claude/docs/architecture.md` § Verification (between the entry-point list at lines 132-138 and the existing closing prose). Suggested wording:

> Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` (framework software) or under tracked `.spec/` fixture paths (workspace runtime fixtures, e.g. `.spec/workspaces/<name>/fixtures/`). The `issues/` tree is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill family and is licensed for those skills to mutate and delete; verification must not depend on its contents.

Reject Option B (broad principle in a separate verification-script principles doc) and Option C (both). Reasoning:

- **The rule is one observable invariant, not a methodology.** It does not need a principles doc; it needs to live next to the verification entry point it constrains.
- **Discoverability follows readers.** Anyone wiring a new script into `framework:verify` will look at the Verification section in the architecture doc. They will not stumble across a principles doc unless told to.
- **Avoid doc proliferation.** The reference index already has ten doc surfaces; adding another for a single rule trades one resurrection problem for one doc-drift problem.
- **`reference-index.md` registration covers the fixture path.** The new fixture file needs an entry in `reference-index.md` regardless (per the `tamdoma-implement-issue` contract); that entry plus the architecture-doc paragraph gives complete coverage.

If a single-paragraph addition feels too thin to a reviewer, the next-best escalation is to mirror it as a one-line bullet in `.claude/docs/framework-overview.md` quick-reference table — *not* to spawn a new docs surface.

## Whole-fix shape

1. Recover the byte-identical 9-row registry markdown from git history (most likely from the resurrected `planning/plan.md` last committed in `56a16ee2` or `76db95e4` — implementation step).
2. Write it verbatim to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`.
3. Rewrite `parseRegistryRows()` to `readText(REGISTRY_FIXTURE_PATH)` where `REGISTRY_FIXTURE_PATH` is a single `join(...)` expression at the top of the file. Preserve the header-row detection (line 256) and the malformed-row regex (lines 262-264) — they remain valuable for catching corruption at the new path.
4. Extend `validateNoParallelArtifacts()` per Fork 2 above.
5. Update `.claude/docs/architecture.md` § Verification per Fork 3 above.
6. Register the new fixture path under `## Shared` (or a new workspace-specific row) in `.claude/docs/reference-index.md`.
7. Delete `issues/satellite-network/` in the same commit (no-op if already absent — current state confirms it is).

# Risks

- **Recovery-commit selection.** If the implementer pulls the canonical 9-row markdown from a commit where the table was partially edited, the row data could drift. Mitigation: pick the latest commit where the file existed unedited; diff candidate commits against each other before promoting. The `parseRegistryRows()` malformed-row regex and the per-row probe assertions in `validateCoordinationRegistry()` will catch shape drift, but row-text drift could pass the regex and still mis-document the contract. Diff-checking commits is cheap and adds confidence.
- **Sequencing single-commit constraint.** If the relocation and the `issues/satellite-network/` deletion land in separate commits, an intermediate `framework:verify` run will fail (either because the script still points at `issues/` or because the path is unbacked). Mitigation: enforce single-commit atomicity in `implementation/plan.md`'s `Rollout Notes`.
- **Worktree sync.** If implementation runs in a worktree, the issue-state sync rule means the new fixture path must be present in both the worktree and `main` after merge. This is the merge-issue skill's normal contract, but worth flagging in the implementation rollout notes.
- **Guard false-positive risk.** The content-shape scan reads every `.md` under `issues/`. If `issues/` grows large or contains binary-shaped files mis-named `.md`, the scan could slow `framework:verify` measurably. Mitigation: cap the scan to text files and short-circuit on the first match. In practice the `issues/` tree is small.
- **Documentation drift downstream.** Adding the new fixture path to `reference-index.md` ties it into the merge-issue audit. If a future operator deletes the fixture without updating the index, merge-issue will halt. This is the intended guardrail, but it does mean the new fixture has a docs-cost attached.

# Simpler Alternative

If the host-codebase-fit argument for `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` is rejected (e.g., because a reviewer prefers all framework-test fixtures to live under `.claude/`), fall back to the seed's Option A: `.claude/workflow/scripts/fixtures/satellite-network-blueprint/coordination-ask-registry.md`.

Reasoning for this as the simpler alternative rather than Option B:

- Option A introduces a `fixtures/` subtree under `.claude/workflow/scripts/`, which has no current pattern there but at least co-locates the data with the only consumer.
- Option B introduces a `fixtures/` sibling inside the workspace package alongside `examples/`, `lib/`, `schemas/`, `scripts/` — a parallel naming convention that competes with `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` for ownership of "satellite-network fixtures."
- Option A is the smaller-blast-radius fallback: it touches one new framework subtree adjacent to one script.

Everything else in the fix (guard extension, doc rule, deletion, recovery) is identical regardless of which path is chosen, so the fallback is path-only.

# Checklist

- [ ] Confirm the byte-identical 9-row registry markdown is recoverable from git history.
- [ ] Confirm `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` is tracked (not gitignored) — already confirmed via `git ls-files .spec/`.
- [ ] Decide on `REGISTRY_FIXTURE_PATH` as a top-of-file constant in `test-satellite-network-blueprint.ts`.
- [ ] Patch `parseRegistryRows()` to `readText(REGISTRY_FIXTURE_PATH)`; preserve header-row and malformed-row assertions.
- [ ] Extend `validateNoParallelArtifacts()` with the content-shape `issues/` scan and the positive existence check on `REGISTRY_FIXTURE_PATH`.
- [ ] Add the data-provenance paragraph to `.claude/docs/architecture.md` § Verification.
- [ ] Register the new fixture path in `.claude/docs/reference-index.md`.
- [ ] Delete `issues/satellite-network/` in the same commit (no-op confirmed against current filesystem).
- [ ] Run `bun run framework:verify` — green.
- [ ] Run `bun run hooks:typecheck` — green.
- [ ] Regression: write the JSON twin path and confirm the guard fires; remove. Write a markdown under `issues/satellite-network/some-folder/planning/plan.md` containing the header row and confirm the extended guard fires; remove.

## Rebuttal Addendum

_Pending Claude rebuttal of Codex's independent planning position. Will respond only to the independent position, not to Codex's rebuttal addendum._

## Addendum Log

- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and live repo evidence (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`, `package.json`, `.gitignore`, `git ls-files .spec/`). Did not read `planning/codex.md`.
