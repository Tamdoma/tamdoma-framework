# Position

The planning brief is execution-ready and every fork is settled. The remaining job is purely mechanical: recover the canonical 9-row registry markdown from git history, write it to the chosen `.spec/` fixture path, repoint `parseRegistryRows()` at the new path, extend `validateNoParallelArtifacts()` with a header-plus-separator scan under `issues/`, mirror one data-provenance sentence into `architecture.md` § Verification and `framework-overview.md` § Verification, refine `reference-index.md` so the new fixture is discoverable, and commit the `issues/satellite-network/` deletion in the same change. The whole change ships in one commit so `framework:verify` is never observed broken between intermediate states (`.claude/docs/architecture.md`).

The decisive implementation detail that drives the rest is that the canonical content is recoverable byte-for-byte from `git show 76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md` — that parent tree contains the exact registry-header line `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` and exactly nine numbered rows, matching what `validateCoordinationRegistry()` consumes in `rows.length >= 9` and the row-1-through-row-9 switch arms at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:331-348`. The recovery source is unambiguous; no row-content re-derivation is needed (`.claude/docs/reference-index.md`).

# Recommended Direction

## Step 1 — Recover the canonical registry markdown

Run, from the active worktree root:

```
git show "76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md" > .temp/recovered-plan.md
```

Extract only the registry table block — the line containing the exact header `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |`, the matching `| --- | --- | --- | --- | --- | --- |` separator row, and the nine numbered data rows that follow. Drop the planning narrative around the table; the new file is a fixture, not a planning document.

Write the extracted block to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, prefixed with a single H1 line `# Coordination Ask Registry — satellite-network blueprint` and one blank line so the file self-describes. The H1 prefix does not interfere with the script's exact-equality header scan at line 256 of the script.

Verify byte-equivalence of the table region against the recovery source before committing — line-ending normalization on Windows can introduce CRLF drift. The script splits on `/\r?\n/` so the parser tolerates both, but downstream consumers of `git diff` reviews are easier when the new fixture matches the rest of the `.spec/` fixture directory's LF convention. Delete `.temp/recovered-plan.md` before the commit.

## Step 2 — Patch `parseRegistryRows()`

In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, replace lines 250-254 (the `readdirSync(...).find(...)` discovery and the `if (!issueRoot) throw` branch) with a single direct read:

```ts
function parseRegistryRows(): RegistryRow[] {
  const registryPath = join('.spec', 'workspaces', 'seo', 'fixtures', 'satellite-network', 'blueprint-integration-fixture', 'coordination-ask-registry.md');
  const lines = readText(registryPath).split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.trim() === '| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |');
  if (headerIndex < 0) throw new Error(`Coordination Ask Registry header missing: ${registryPath}`);
  ...
}
```

Lines 256-275 stay byte-identical — the header-row equality check, the malformed-row regex `/^\| \d+ \| .+ \| .+ \| .+ \| .+ \| .+ \|$/`, the `split('|').slice(1, -1)` cell extraction, and all five `RegistryRow` field assignments are preserved exactly. The error message on header miss already names `registryPath`, which now points at the new home — no message-format change needed beyond the path substitution that happens automatically.

Do NOT remove the `readdirSync` import at line 3. `validateFixture()` at line 356 calls `readdirSync(join(root, 'stubs'))` against the same `.spec/` fixture root, so the import remains live. Grep for `readdirSync` inside the file after the patch and confirm exactly one remaining call site at line 356 (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`).

## Step 3 — Extend `validateNoParallelArtifacts()`

Replace lines 244-248 with a three-check guard that keeps the existing two checks and adds a header-plus-separator scan under `issues/`:

```ts
const REGISTRY_HEADER_LINE = '| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |';
const REGISTRY_SEPARATOR_PATTERN = /^\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|$/;

function findRegistryHeaderInIssues(): string | null {
  if (!existsSync('issues')) return null;
  const entries = readdirSync('issues', { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = join(entry.parentPath ?? entry.path, entry.name);
    const lines = readText(filePath).split(/\r?\n/);
    for (let index = 0; index < lines.length - 1; index += 1) {
      if (lines[index].trim() !== REGISTRY_HEADER_LINE) continue;
      if (REGISTRY_SEPARATOR_PATTERN.test(lines[index + 1].trim())) return filePath;
    }
  }
  return null;
}

function validateNoParallelArtifacts(): Result {
  const hasCommands = existsSync(join('.claude', 'commands'));
  const hasRegistryJson = existsSync(join('.claude', 'workspaces', 'seo', 'satellite-network', 'coordination-ask-registry.json'));
  const registryInIssues = findRegistryHeaderInIssues();
  const pass = !hasCommands && !hasRegistryJson && registryInIssues === null;
  return assertResult('no-parallel-command-or-registry', pass, `commands=${hasCommands} registry_json=${hasRegistryJson} registry_md_in_issues=${registryInIssues ?? 'none'}`);
}
```

The helper stays local to this file — no shared registry-loader abstraction, no cross-script utility. The `readdirSync(path, { recursive: true, withFileTypes: true })` form is supported by Bun (the runtime that `framework:verify` chains run under) and matches the script's existing `readdirSync` usage shape at line 356. The `existsSync('issues')` early-return keeps the guard a no-op for repos that have already deleted the issues working surface — important once `issues/satellite-network/` is gone from this branch and may be gone from future branches too. The detail string includes the discovered path so failures point an operator directly at the offending file.

The separator regex tolerates surrounding whitespace inside cells (`| --- |` and `|---|` both match), which matches the markdown rendering tolerance the rest of the parsing already has.

## Step 4 — Update `architecture.md` § Verification

After line 138 of `.claude/docs/architecture.md` (the line beginning `The browser lane is separate because...`), add one new paragraph:

```
Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths; `issues/` is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill lifecycle and is licensed to mutate or delete its own folders.
```

No other edits to that file. Keep the `## Next Steps` block at line 140 unchanged.

## Step 5 — Mirror the sentence into `framework-overview.md` § Verification

After line 498 of `.claude/docs/framework-overview.md` (the existing one-sentence `Blueprints also carry...` paragraph under `## Verification`), add the same paragraph as Step 4, verbatim. Keep the `## One-Liner Summary` block at line 502 unchanged.

## Step 6 — Update `reference-index.md`

Add one new row to the `## Workflow` table in `.claude/docs/reference-index.md`, inserted immediately after the existing `contracts-verify.ts` row at line 168, following the same three-column shape:

```
| `.claude/workflow/scripts/test-satellite-network-blueprint.ts` | Verifies the satellite-network blueprint phase manifest, handoff lock, PBN skills and aliases, parallel-artifact absence, Coordination Ask Registry probes, fixture shape, fixture behavior walk, debounce, and canonical-hash semantics for `framework:verify`. | `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`; `.claude/docs/architecture.md`; `.claude/workflow/orchestrator/verification.md` |
```

This adds the script's own row (which the index does not yet have) and references the new fixture under `Related Docs`, matching how the index already documents fixture relationships elsewhere. Do NOT introduce a separate top-level `.spec/` fixtures table — the planning synthesis explicitly rejected a new primary-row convention for `.spec/` fixtures (`.claude/docs/reference-index.md`).

## Step 7 — Delete `issues/satellite-network/` and stage the commit

Run `git rm -rf issues/satellite-network/` if any files remain tracked; current `git ls-files` and `ls` confirm the folder is already absent so this step is a working-tree no-op. Stage the entire change with `git add -A`, then verify the staged state shows: one added `.spec/.../coordination-ask-registry.md`, one modified `test-satellite-network-blueprint.ts`, one modified `architecture.md`, one modified `framework-overview.md`, one modified `reference-index.md`, and no staged paths under `issues/satellite-network/`.

Commit with a single conventional-commit message naming the relocation and the guard extension. The commit message should explicitly name `issues/satellite-network/` so the resurrection chain (`140524d7`, `24dc23d3`, `6785248b`, `56a16ee2`, `76db95e4`) is grep-discoverable in `git log` going forward.

## Step 8 — Verify

Run `bun run framework:verify` end-to-end and confirm every result line is `PASS`. The five relevant lines are:

- `PASS no-parallel-command-or-registry` with detail `commands=false registry_json=false registry_md_in_issues=none`.
- `PASS coordination-registry-probes` with detail `9 rows; unhonored=`.
- `PASS fixture-shape` (unchanged behavior, sanity check that the new fixture file did not break the fixture-stubs assertion).
- `PASS blueprint-frontmatter` and `PASS handoff-phase-lock` (regression sanity).

Run `bun run test:satellite-network-blueprint` standalone to confirm the script passes outside the `framework:verify` chain.

Run `bun run hooks:typecheck` to confirm the script edits compile under the TypeScript strict bar.

Run three guard-firing probes in sequence to confirm both the existing and the new guard fire correctly:

1. Touch `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` with `{}`. Run the script. Expect `FAIL no-parallel-command-or-registry` with `registry_json=true`. Delete the file.
2. Write `issues/probe/with-table.md` containing the header line followed immediately by the matching separator row. Run the script. Expect `FAIL no-parallel-command-or-registry` with `registry_md_in_issues=issues/probe/with-table.md`. Delete the file.
3. Write `issues/probe/header-only.md` containing the header line followed by prose (no separator row). Run the script. Expect `PASS no-parallel-command-or-registry`. Delete the file.

The third probe is the false-positive regression test that pins Fork 2's resolution — header-only provenance documentation (most immediately the imported seed report at `issues/P-draft-test-script-issue-coupling.md`) must not trigger the guard.

# Risks

- **Recovery-source drift.** The canonical commit chosen for recovery is `76db95e4^` (the parent of the most recent deletion). Earlier resurrection commits (`56a16ee2`, `6785248b`, `e29819af`, `febfa694`, `520713ff`) may carry slightly different row narratives if any rebuttal-driven edit landed between revivals. Mitigation: diff the row text in `76db95e4^` against `56a16ee2:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md` before extracting, and if they diverge in row data choose the later commit's content; the script's row-by-row probes test field semantics, not row prose, so the choice is verifiable against `validateCoordinationRegistry()` after the relocation.

- **`readdirSync` `withFileTypes: true` `parentPath` portability.** Node added the `parentPath` property to `Dirent` in version 20.12; earlier versions exposed it as `path`. The guard uses `entry.parentPath ?? entry.path` to bridge both. If Bun's `node:fs` shim exposes only one of the two names, the fallback covers both. Mitigation: probe with `bun --version` to confirm runtime, and if either property is undefined fall back to a six-line manual recursive walker (read directory entries, recurse on `isDirectory()`, accumulate file paths).

- **Recursive scan performance.** `readdirSync('issues', { recursive: true })` walks every file under `issues/` on every `framework:verify` run. Currently `issues/` holds a handful of issue roots and the cost is negligible. If `issues/` grew to thousands of files the linear scan would dominate. Mitigation: out of scope for this change; the same O(N) cost is already accepted elsewhere in `framework:verify` chains (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`). Revisit only if `issues/` measurably slows the verification lane.

- **Commit-shape risk.** Splitting the change across multiple commits leaves `framework:verify` red between commits. Mitigation: a single `git add -A` plus one commit captures the relocation, the script patch, the doc updates, the reference-index row, and the (already-applied) deletion together. The commit body should explicitly state that this is a single-commit landing of an atomic change.

- **Path-string concentration risk.** The script will hold the fixed registry path as a long `join(...)` literal at two sites — once inline in `parseRegistryRows()` and once in the new guard helper if needed. If a future relocation moves the fixture again, two sites need updating. Mitigation: extract a single `const REGISTRY_FIXTURE_PATH = join('.spec', ...)` at module scope only if the second call site materializes; the guard helper as drafted does not need the registry path, only the header and separator literals.

- **Doc-paragraph mirror drift.** The same data-provenance sentence lands in two doc surfaces. Future edits to one surface may not propagate to the other. Mitigation: keep the sentence short and identical; if a future edit refactors one, a quick `grep "must not source canonical data from"` across `.claude/docs/` surfaces the mirror sites (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`).

- **Reference-index ordering convention.** The Workflow table at `.claude/docs/reference-index.md:160-168` is alphabetically ordered within subgroups. Inserting the `test-satellite-network-blueprint.ts` row after `contracts-verify.ts` keeps `c-` before `t-` alphabetical order; confirm during the edit that no other workflow-scripts row already exists between them.

# Simpler Alternative

A truly minimal alternative is to skip Step 3 entirely — relocate the registry, repoint the script, update the docs, delete `issues/satellite-network/`, and trust the docs-only rule to prevent recurrence. This is rejected: every resurrection cycle in the recorded history (`140524d7`, `24dc23d3`, `6785248b`, `56a16ee2`, `76db95e4`) happened against a codebase whose docs implicitly forbade the pattern. The architectural rule already existed in spirit at `.claude/docs/architecture.md` (the three-zone model) and was repeatedly violated by automation. The guard is the deterministic backstop that converts the rule from an honor-system convention to a `framework:verify` fail-closed contract (`.claude/docs/reference-index.md`).

A second simpler alternative is to make the guard look only at `issues/satellite-network/` rather than walking all of `issues/`. This is rejected: the resurrection pattern is sluggable — a future variant under `issues/<some-other-slug>/06-integration/...` would slip past a slug-pinned guard. The header-plus-separator content-shape scan is slug-free and catches the pattern wherever it appears.

# Checklist

## Workstream 1 — Recover and place the registry fixture

- [ ] Run `git show "76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md" > .temp/recovered-plan.md` from the active worktree root.
- [ ] Confirm the recovered file contains the exact header line `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` and exactly nine numbered rows (`grep -cE '^\| [0-9] \|' .temp/recovered-plan.md` returns `9`).
- [ ] Optionally diff `76db95e4^:.../plan.md` against `56a16ee2:.../plan.md` to confirm row content has not drifted between resurrections; if it has, use the later commit's content.
- [ ] Extract the table block (header, separator, nine data rows) to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, prefixed with a single H1 line `# Coordination Ask Registry — satellite-network blueprint` and one blank line.
- [ ] Confirm line endings in the new file match LF (matches the existing `.spec/` fixture convention; the script tolerates both via `/\r?\n/` but consistent LF improves `git diff` reviews).
- [ ] Delete `.temp/recovered-plan.md`.
- [ ] Verify the new file is tracked: `git ls-files .spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` returns the path.

## Workstream 2 — Patch the verification script

- [ ] In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, replace lines 250-254 of `parseRegistryRows()` with a direct `readText(join('.spec', 'workspaces', 'seo', 'fixtures', 'satellite-network', 'blueprint-integration-fixture', 'coordination-ask-registry.md'))`.
- [ ] Confirm lines 256-275 are byte-identical to pre-patch — same header-equality check, same malformed-row regex, same `split('|').slice(1, -1)` cell extraction, same five `RegistryRow` field assignments.
- [ ] Run `grep -n readdirSync .claude/workflow/scripts/test-satellite-network-blueprint.ts` and confirm exactly one remaining call site at line 356 (`validateFixture()`'s `stubs` directory walk).
- [ ] Confirm the `readdirSync` import at line 3 is unchanged.
- [ ] Replace `validateNoParallelArtifacts()` at lines 244-248 with the three-check version: existing `.claude/commands` check, existing JSON-twin check, new `findRegistryHeaderInIssues()` helper returning the offending path or `null`.
- [ ] Add the module-scope constants `REGISTRY_HEADER_LINE` and `REGISTRY_SEPARATOR_PATTERN`.
- [ ] Confirm the new `findRegistryHeaderInIssues()` helper is local to this file — no export, no shared registry-loader abstraction, no cross-script utility.
- [ ] Confirm the new helper early-returns when `existsSync('issues')` is false.
- [ ] Confirm the new guard reports the discovered path in the `assertResult` detail string for operator diagnostics.

## Workstream 3 — Mirror the data-provenance rule into the two doc surfaces

- [ ] Add one new paragraph to `.claude/docs/architecture.md` § Verification after line 138, with the exact text: `Scripts wired into bun run framework:verify must not source canonical data from issues/. Verification fixtures live under .claude/ or under tracked .spec/ fixture paths; issues/ is the working surface of the consult-issue / implement-issue / check-issue / merge-issue skill lifecycle and is licensed to mutate or delete its own folders.`
- [ ] Add the same paragraph verbatim to `.claude/docs/framework-overview.md` § Verification after line 498.
- [ ] Confirm `## Next Steps` (architecture.md line 140) and `## One-Liner Summary` (framework-overview.md line 502) are unchanged.

## Workstream 4 — Refine the reference index

- [ ] In `.claude/docs/reference-index.md` § Workflow, immediately after the `contracts-verify.ts` row at line 168, insert one new row for `test-satellite-network-blueprint.ts` with the new fixture in its `Related Docs` column.
- [ ] Confirm no separate top-level `.spec/` fixtures table is introduced.
- [ ] Confirm alphabetical ordering within the workflow-scripts subgroup is preserved.

## Workstream 5 — Terminate the resurrection cycle and stage the commit

- [ ] Run `git rm -rf issues/satellite-network/` (no-op on this working tree; already absent).
- [ ] Run `git add -A` to stage every change atomically.
- [ ] Run `git status --short` and confirm: one `A` for the new fixture file, four `M` lines for the script and three doc files, no entries under `issues/satellite-network/`, no untracked debris.
- [ ] Commit with a single conventional-commit message naming `framework:verify` decoupling from `issues/` and the resurrection chain termination.

## Workstream 6 — Verify and regression-probe

- [ ] Run `bun run framework:verify` and confirm every result line is `PASS`. Expected detail strings: `no-parallel-command-or-registry: commands=false registry_json=false registry_md_in_issues=none`; `coordination-registry-probes: 9 rows; unhonored=`.
- [ ] Run `bun run test:satellite-network-blueprint` standalone and confirm it passes.
- [ ] Run `bun run hooks:typecheck` and confirm clean.
- [ ] Probe-fire JSON-twin guard: write `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` with `{}`. Run the script. Expect `FAIL no-parallel-command-or-registry` with `registry_json=true`. Delete the file.
- [ ] Probe-fire new content-shape guard: write `issues/probe/with-table.md` with the header line followed immediately by the matching separator row. Run the script. Expect `FAIL no-parallel-command-or-registry` with `registry_md_in_issues=issues/probe/with-table.md` (or platform path equivalent). Delete the file.
- [ ] Probe-confirm no false-positive: write `issues/probe/header-only.md` containing only the header line followed by prose (no separator row). Run the script. Expect `PASS no-parallel-command-or-registry`. Delete the file.
- [ ] Run `grep -n "issues/" .claude/workflow/scripts/test-satellite-network-blueprint.ts` and confirm no match — `parseRegistryRows()` no longer references `issues/` in any code path. The new guard helper does reference the literal string `'issues'` as a path argument, which is correct: the grep target is the old discovery code path, not the guard.
- [ ] Confirm Phase Contracts row literals are present in `implementation/plan.md`: `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, framework-wide lane `framework:verify satellite-network blueprint fixture lane`, meta-skill upkeep gate `meta-update-skill-subroutines`.

## Rebuttal Addendum

Codex's independent implementation position is largely compatible with Claude's — both consultants converge on the registry home, the script-edit shape, the guard-helper locality, the docs-mirror pattern, the `readdirSync`-import preservation, and the single-commit landing. The rebuttal is targeted refinement on four points and one substantive divergence.

**Substantive divergence — recovery commit source (Codex picks `56a16ee2`, Claude picks `76db95e4^`).** Codex recommends recovering the canonical registry table from `56a16ee2:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md`. Claude's position points at `76db95e4^:.../plan.md`. The live evidence settles this: `git log --oneline --all -- "issues/satellite-network/06-integration/"` shows `76db95e4` as the most recent commit touching that path, `git show 76db95e4 --name-status` confirms `D issues/satellite-network/06-integration/.../planning/plan.md` (deletion), and therefore `76db95e4^` is the *latest* tree state holding the canonical content. `56a16ee2` is an earlier point in the same resurrection chain. If any of the intermediate resurrection commits (`6785248b`, `e29819af`, `febfa694`, `520713ff`) edited row text between `56a16ee2` and `76db95e4^`, recovering from the older commit re-introduces stale content. Both `grep -c "^| [0-9] |"` counts return 9 so row *count* is a weak equivalence test. **Resolution:** primary recovery from `76db95e4^`; diff the table region against `56a16ee2:.../plan.md` as a belt-and-suspenders byte-equivalence check; if they diverge in row text, prefer `76db95e4^`. Implementation synthesis should pin the primary source as `76db95e4^` and note the diff-check (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`).

**Concede — implementation-synthesis must collapse scaffold placeholders before execution.** Codex's `# Position` and checklist item #1 correctly call out that `implementation/plan.md` still carries "Inherits from `planning/plan.md`" placeholders in `## Inherited Intent Snapshot.Requested change`, `## Implementation Scope`, `## Non-Goals`, `## Deliverables`, `## Done Means`, and `## Doc/Code Tensions`. Claude's `# Position` and `# Recommended Direction` skipped this artifact-cleanup step. The implementation synthesis pass must rewrite those sections to concrete inherited content from `planning/plan.md` before the operator triggers execution; otherwise the brief is non-substantive at the surfaces an executor reads first. Concede — implementation synthesis should pull the user-intent, scope, deliverables, non-goals, done-means, and doc/code-tensions language from `planning/plan.md` § User Intent Snapshot, § Scope, § Deliverables, § Non-Goals, § Done Means, and § Doc/Code Tensions and integrate it into `implementation/plan.md` per `## Plan Editing Rule` (`.claude/workflow/orchestrator.md`).

**Concede — phrasing refinement on "no `issues/` references in the script."** Codex flags that Claude's checklist item `grep -n "issues/" .claude/workflow/scripts/test-satellite-network-blueprint.ts` returns no match conflicts with the new guard helper, which legitimately references the literal `'issues'` path. Claude's checklist already includes a parenthetical that the guard reference is correct, but Codex's phrasing — "no production registry read path references `issues/`" — is the cleaner contract. **Resolution:** implementation synthesis should restate the regression check as "the `parseRegistryRows()` read path no longer references `issues/`," scoped to the production read path rather than the file-wide grep. The guard helper's `existsSync('issues')` and `readdirSync('issues', ...)` calls are expected and correct.

**Concede — `contracts:verify` ordering must stay green throughout.** Codex's `# Recommended Direction` paragraph 4 notes that `framework:verify` includes `contracts:verify` before the satellite-network verifier, so the Phase Contracts row at `.claude/workspaces/seo/blueprints/satellite-network.md` must already name `enforced_by: framework-verify` and `blocks_at_kind: framework-verify-script` (constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`) before the test-satellite-network-blueprint script even runs (`.claude/docs/framework-overview.md`). Claude's checklist verifies the Phase Contracts row literals at the end of Workstream 6 but does not name the `contracts:verify` ordering dependency. **Resolution:** implementation synthesis should add one verification line: confirm `bun run contracts:verify` passes against the blueprint before declaring `framework:verify` green, since a Phase Contracts row drift would surface there first rather than inside the satellite-network verifier.

**Refine — prefer a single small manual walker over the `parentPath ?? path` compatibility shim.** Claude's `# Recommended Direction` Step 3 proposes `readdirSync(path, { recursive: true, withFileTypes: true })` with a `entry.parentPath ?? entry.path` fallback and a separate "six-line manual walker" fallback for older Bun runtimes. Codex's risk-section guidance — "Keep it synchronous and local to this one test script, with a tiny walker only because no existing helper covers this verifier-local need" — prefers the small walker as the lead implementation. Codex is right that the bridging shim adds ceremony for an unknown-shape Dirent API across runtimes. **Resolution:** implementation synthesis should pin the helper as a single small manual recursive walker (read a directory's entries, recurse on `isDirectory()`, accumulate `.md` file paths) rather than two layered fallbacks. The recursive-API form is an optimization that can be revisited once Bun's stable `Dirent` shape is confirmed in CI.

**Convergence everywhere else.** Both consultants land on `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` as the home, the direct `readText` rewrite of `parseRegistryRows()`, the header-plus-separator content-shape guard kept local to the script, the same one-sentence data-provenance rule mirrored across `.claude/docs/architecture.md` § Verification and `.claude/docs/framework-overview.md` § Verification, the single-commit atomic landing, the JSON-twin guard preservation, the `readdirSync`-import preservation, and the three regression probes (JSON-twin still fires, new guard fires on header+separator, new guard does not fire on header-only). Neither side proposes restoring `issues/satellite-network/`, introducing a shared registry-loader abstraction, or inventing a new fixture convention. Implementation synthesis can adopt the merged execution path with the four refinements above pinned.

**Net.** Synthesis should adopt Codex's Fork 1 (implementation-brief scaffold collapse), Codex's Fork 3 (phrasing tightening on the regression grep), Codex's Fork 4 (`contracts:verify` ordering note), and Codex's small-walker preference. Synthesis should adopt Claude's `76db95e4^` recovery source with the `56a16ee2` diff check, the LF-line-ending normalization step, and the explicit detail-string expectations in the regression probes. The two positions are not in conflict on any execution decision — they differ on which commit anchors the recovery and on whether scaffold cleanup gets called out before execution. Both refinements are mechanical for the synthesis pass to land.

## Addendum Log

- 2026-05-22 — Claude implementation rebuttal addendum written against Codex's independent implementation position only. Did not read or answer Codex's `## Rebuttal Addendum` (still pending placeholder at `implementation/codex.md:61`). Grounded in `implementation/codex.md` lines 1-58, `implementation/plan.md`, inherited `planning/plan.md` § Judge Synthesis and § Decision, live `git log` evidence confirming `76db95e4` as a `D issues/satellite-network/06-integration/.../planning/plan.md` deletion, `.claude/workflow/scripts/test-satellite-network-blueprint.ts` lines 244-276 and 356, `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`, `.claude/docs/architecture.md` § Verification, `.claude/docs/framework-overview.md` § Verification, and `.claude/workflow/orchestrator.md` § Plan Editing Rule.
- 2026-05-22 — Initial independent Claude implementation position written from `implementation/plan.md` and inherited `planning/plan.md` (the synthesized planning decision). Did not read `implementation/codex.md`. Grounded in live code at `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (lines 3, 16-20, 244-276, 354-368), `.claude/docs/architecture.md` § Verification (lines 132-138), `.claude/docs/framework-overview.md` § Verification (lines 496-498), `.claude/docs/reference-index.md` § Workflow (lines 160-168), `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` tracked-files listing, and the recovered canonical 9-row registry at `git show 76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md`.
- 2026-05-20 — Placeholder file created during issue scaffolding from portable seed import.
