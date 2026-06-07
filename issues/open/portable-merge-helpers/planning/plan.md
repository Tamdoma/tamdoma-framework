# Planning Brief

Issue root: `issues/open/portable-merge-helpers/`
Imported seed: `issues/open/portable-merge-helpers.md`

## User Intent Snapshot

- **Requested change**: Move the genuinely generic merge-time deterministic gates out of the framework-only `.claude/workflow/scripts/` location and into the portable, init-stamped `issues/.scripts/` payload, parameterized off `issues/config.yaml` grounding.
- **Outcome sought**: Any repo that runs `init-issues` receives the same deterministic merge gates that this framework repo has — without depending on a framework checkout — exactly the way `lifecycle.ts` and `merge-branch.ts` already travel.
- **Why this matters now**: The de-framing pass bridged `merge-issue` to existence-check its helpers and fall back to LLM-native when absent. That fallback is the *only* behavior consumer repos get today, because the helpers never ship. The portability contract ("`issues/.scripts/` carries lifecycle behavior to any repo") is currently broken for `merge-issue`.
- **Constraints and exclusions**: Ship one generic, parameterized script plus config data — never generate bespoke per-repo check code. Do not couple the payload to a `.claude/*` layout. Preserve the current bridge fallback (skip to LLM-native when a helper is absent). `classify-merge-for-docs-review` genericization is optional/out of scope unless trivially generic.
- **Decision trigger**: A freshly `init-issues`'d repo with `grounding.index` configured runs the reference-index drift audit and the merged-root SWEEP classifier from `issues/.scripts/`, with no `.claude/workflow/scripts/` dependency, and `framework:verify` stays green.

## Scope

In scope:

- The two promotable helpers: `classify-merged-issue-roots.ts` (SWEEP classifier) and `audit-reference-index-drift.ts` (reference-index drift audit).
- Their relationship to the stamped payload: the `PAYLOAD_FILES` list in `refresh-init-issues-payload.ts` and the `init-issues` SKILL "Script Stamp Rules" list.
- Genericizing `audit-reference-index-drift.ts` off `issues/config.yaml` grounding (index location and indexed-path scopes), gated on both `grounding.index` and `grounding.indexed_scopes` being present.
- The regression suite `test-merge-docs-scripts.ts` (import-path updates / relocation).
- `check-merge-recipe-coverage.ts` token regexes and the reference-index rows for the promoted helpers.
- `merge-issue` SKILL prose in both global trees (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`).
- `package.json` script wiring (`docs:audit-drift`, `issues:refresh-init-payload`, `framework:verify`).

Out of scope:

- The rest of the de-framing pass (complete).
- Promoting `classify-merge-for-docs-review.ts` (fuzzy heuristic, hardcoded `.claude/*` path list + message regex) — stays framework-internal and LLM-native by default.
- Any change to `merge-branch.ts`, `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `prune-worktree.ts` behavior.

## Non-Goals

- No per-repo code generation by `init-issues`.
- No new abstraction layer for "checks"; reuse the existing payload-file mechanism.
- No DRY refactor of the duplicated `gitDiffEntries`/`normalizeRepoPath` helpers beyond what the relocation forces.

## Deliverables

- Relocated origin `issues/.scripts/classify-merged-issue-roots.ts` (path-depth fixed, imports rewritten to sibling `./lifecycle`).
- Relocated + genericized origin `issues/.scripts/audit-reference-index-drift.ts` (index path and indexed scopes sourced from config grounding; gated on both `grounding.index` and `grounding.indexed_scopes`; no `.claude/*` literal in the script).
- New `grounding.indexed_scopes` field in `issues/.scripts/lifecycle.ts` `parseGrounding` (opt-in to the deterministic audit; `indexed_scopes ⟹ index` invariant) and the framework repo's scopes declared in `issues/config.yaml`.
- Updated `.claude/workflow/scripts/refresh-init-issues-payload.ts` (`PAYLOAD_FILES` extended; promoted-helper self-tests run post-stamp).
- Updated `~/.claude/skills/init-issues/SKILL.md` and `~/.codex/skills/init-issues/SKILL.md` "Script Stamp Rules" lists.
- Relocated/updated `.claude/hooks/tests/test-merge-docs-scripts.ts` import paths.
- Updated `.claude/docs/reference-index.md` rows for the two promoted helpers.
- Updated `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` prose for the promoted helper paths and always-present semantics.
- Updated `package.json` (`docs:audit-drift` path; optional promoted self-test wiring in `framework:verify`).
- Refreshed stamped payloads in both global `init-issues/payload/issues/.scripts/` trees with byte-identity assertions.

## Inputs Reviewed

- Seed report `issues/open/portable-merge-helpers.md`.
- The three merge helpers and `check-merge-recipe-coverage.ts` at `.claude/workflow/scripts/`.
- `refresh-init-issues-payload.ts` (payload mechanism), `test-merge-docs-scripts.ts` (regression suite), `issues/.scripts/lifecycle.ts` (config parser, `createIssueState`, root resolution), `package.json` (verify wiring), `init-issues` + `merge-issue` SKILLs (stamp + consumption contracts), `.claude/docs/reference-index.md` (rows).

## Findings

1. **Payload mechanism is established and byte-identity-asserted.** `refresh-init-issues-payload.ts` copies `PAYLOAD_FILES` (currently `lifecycle.ts`, `resolve-worktree.ts`, `merge-branch.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `prune-worktree.ts`) from origin `issues/.scripts/` into both `~/.claude` and `~/.codex` `init-issues/payload/issues/.scripts/` trees, asserts SHA-256 byte identity, and runs `lifecycle.ts --self-test`. The `init-issues` SKILL "Script Stamp Rules" lists the same six files. Promotion = add the two helpers to **both** lists.

2. **"Promote verbatim" is impossible — the files are path-depth-coupled.** Both `classify-merged-issue-roots.ts` and `audit-reference-index-drift.ts` import lifecycle via `'../../../issues/.scripts/lifecycle'` and compute `defaultRoot()` as `path.resolve(__dirname, '../../..')` (three levels up from `.claude/workflow/scripts/`). At `issues/.scripts/`, the sibling import becomes `'./lifecycle'` and `defaultRoot()` becomes `path.resolve(__dirname, '../..')` (two levels up). The relocation **requires** these edits; the seed's "verbatim" wording cannot hold.

3. **`audit-reference-index-drift.ts` carries two hardcoded codebase couplings.** `REFERENCE_INDEX_PATH = '.claude/docs/reference-index.md'` and `DEFAULT_SCOPES` (a `.claude/*` directory list). Config already exposes `grounding.index` (the index path), but there is **no** config field for the indexed-path scopes. Sourcing scopes from grounding (per the seed) requires either a new config field parsed in `lifecycle.ts` or deriving scopes from the index content.

4. **`classify-merge-for-docs-review.ts` imports `type DiffEntry` from `./audit-reference-index-drift`.** When `audit` relocates but `classify-merge-for-docs-review` stays framework-internal, that relative import breaks and must be repointed (or the shared type relocated).

5. **`classify-merged-issue-roots.ts` is the clean candidate.** Pure lifecycle mechanics (branch ancestry, worktree state, series-leaf phases, physical residue). It imports only lifecycle exports — zero codebase-vocabulary coupling, no hardcoded paths beyond `defaultRoot()`. Only the path-depth fixes (Finding 2) are needed to promote it.

6. **Consumers and verify wiring fan out.** `package.json` runs `docs:audit-drift` (audit `--self-test`) and `docs:classify-merge` from `.claude/workflow/scripts/`; `test-merge-docs-scripts.ts` (in `hooks:selftest`) imports all four scripts from `../../workflow/scripts/`; `check-merge-recipe-coverage.ts` `KNOWN_COVERAGE` matches helper **filenames** (so path changes do not break token matching, but must be verified); `reference-index.md` rows 237–239 point at `.claude/workflow/scripts/` and row 237 calls the audit "for Tamdoma merge variants" (repo-specific wording contradicting genericization).

7. **`merge-issue` prose lives in two global trees and frames helpers as optional-per-repo.** Both `~/.claude` and `~/.codex` copies say "this repo ships one at `.claude/workflow/scripts/` ... another codebase may provide its own or none." After promotion the promoted helpers become **always present via payload** (the audit gated on `grounding.index`), so the semantics — not just the path string — change. `docs:check-merge-recipe-coverage` validates both copies, so both must be edited in lock-step.

## Judge Synthesis

Both consultants converged on the spine of the plan and on Forks B and C; after the rebuttal rounds the only live disagreement was the precise shape of Fork A's config field. Judged authorship-neutral against the live code and the consult-issue grounding contract:

**Fork A — scopes source.** Both rejected A2 (derive scopes from index rows): a file added in a brand-new directory with no covering row is exactly the `route-back-required` case the audit exists to catch, and A2 silently drops it (`.claude/workflow/scripts/audit-reference-index-drift.ts`). Both also rejected Claude's original A1 default (default `indexed_scopes` to `.claude/*` when absent): baking a `.claude/*` literal into the promoted script re-imports the exact framework coupling this issue removes, and a consumer with `grounding.index` but a non-`.claude` layout would silently scan directories it does not have. The remaining split was the precondition when `grounding.index` is present but `grounding.indexed_scopes` is not — Codex: hard setup error (`index ⟹ indexed_scopes`); Claude (refined): make `indexed_scopes` the explicit opt-in to the deterministic audit (`indexed_scopes ⟹ index`, index-alone valid). Claude's shape wins on evidence: `grounding.index` already has an independent role as the consult-issue grounding lookup surface (`issues/config.yaml`; the skill names it "the first lookup surface"), so coupling `index ⟹ scopes` would force every repo that uses an index for grounding to also configure a merge-time audit it may not want — a portability regression against existing behavior. Codex's anti-silent-fallback principle is honored exactly where it applies: `parseGrounding` treats `indexed_scopes` without `index` as malformed (hard error), per the existing throw-on-malformed style (`issues/.scripts/lifecycle.ts`). Codex's residual concern — an operator who declares `index` expecting the gate and forgets `scopes` quietly gets LLM-native — is mitigated by `merge-issue` prose stating the deterministic audit requires `indexed_scopes` (`~/.claude/skills/merge-issue/SKILL.md`).

**Fork B — index rows.** Unanimous B1 (repoint, not remove), consistent with line 335 already indexing `issues/.scripts/lifecycle.ts` (`.claude/docs/reference-index.md`).

**Fork C — promotion scope.** Unanimous C1 (promote both). The Decision trigger names both gates, so C2 satisfies only a subset of stated acceptance; the `lifecycle.ts` ripple that argued for deferral is bounded and SHA-256 byte-identity-asserted, not risky (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). C2 survives only as an operator-elected de-risk fallback.

**Carried-forward risk both surfaced.** Nothing machine-checks the two `init-issues` "Script Stamp Rules" lists against `PAYLOAD_FILES`: `docs:check-merge-recipe-coverage` validates only the two `merge-issue` copies (`package.json`), so a missed stamp edit — most likely the `~/.codex` copy — fails silently in-repo and only surfaces in a fresh consumer repo (`.claude/workflow/scripts/refresh-init-issues-payload.ts`). Carried into the checklist as an explicit manual verification step.

## Decision

- **Fork A → A1, opt-in shape (no default).** Add `grounding.indexed_scopes` (string array) to `lifecycle.ts` `parseGrounding`. It is the explicit opt-in to the deterministic reference-index drift audit. Parser invariant: `indexed_scopes` present ⟹ `index` present (else hard error); an empty array is malformed. The promoted `audit-reference-index-drift.ts` carries no `.claude/*` literal; it sources both the index path and the scopes from config and runs the deterministic audit only when both `grounding.index` and `grounding.indexed_scopes` are present, otherwise LLM-native. This framework repo declares its current `.claude/*` scopes in `issues/config.yaml`. The `--scope` CLI flag remains the explicit override.
- **Fork B → B1.** Repoint the reference-index rows to `issues/.scripts/...` and remove the "Tamdoma merge variants" wording.
- **Fork C → C1.** Promote both helpers this pass. C2 is retained only as an operator-elected scope reduction.
- **`DiffEntry` import.** Repoint the type-only import in `classify-merge-for-docs-review.ts` to `../../../issues/.scripts/audit-reference-index-drift`. The cross-boundary direction is type-only and the importing file never ships, so no shared-type relocation is needed.
- **Coverage gap.** Add a manual verification step that both `init-issues` stamp lists include the promoted helpers; optionally extend coverage to assert `PAYLOAD_FILES` membership against both stamp lists.

This phase is ready for approval; no fork remains for the user to decide.

## Detailed Checklist

### Workstream 1 — Promote `classify-merged-issue-roots`

- [ ] `git mv .claude/workflow/scripts/classify-merged-issue-roots.ts issues/.scripts/classify-merged-issue-roots.ts`.
- [ ] Rewrite the lifecycle import from `'../../../issues/.scripts/lifecycle'` to `'./lifecycle'`.
- [ ] Change `defaultRoot()` from `path.resolve(__dirname, '../../..')` to `path.resolve(__dirname, '../..')`.
- [ ] Confirm no other `.claude/*`-relative path or repo-specific token remains.
- [ ] Run `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`.

### Workstream 2 — Promote + genericize `audit-reference-index-drift`

- [ ] `git mv` to `issues/.scripts/audit-reference-index-drift.ts`; fix import + `defaultRoot()` depth as in WS1.
- [ ] Add `grounding.indexed_scopes` (string array) to the `IssuesGroundingPaths` type and `parseGrounding` in `lifecycle.ts`; enforce the invariant `indexed_scopes` present ⟹ `index` present (hard error otherwise) and reject an empty array, matching the existing throw-on-malformed style. Update the config template and round-trip self-test in `lifecycle.ts`.
- [ ] Declare this framework repo's current `.claude/*` scopes under `grounding.indexed_scopes` in `issues/config.yaml`.
- [ ] Source `REFERENCE_INDEX_PATH` from `config.grounding.index` and the scopes from `config.grounding.indexed_scopes`; remove `DEFAULT_SCOPES` and every `.claude/*` literal from the script. Keep the `--scope` CLI flag as the explicit override.
- [ ] Run the deterministic audit only when both `grounding.index` and `grounding.indexed_scopes` are present; otherwise skip to LLM-native (preserve the bridge fallback). `grounding: none` and index-only configs both route to LLM-native.
- [ ] Repoint the type-only `DiffEntry` import in `classify-merge-for-docs-review.ts` to `../../../issues/.scripts/audit-reference-index-drift` (no shared-type relocation).
- [ ] Run `bun issues/.scripts/audit-reference-index-drift.ts --self-test`.

### Workstream 3 — Payload + stamp lists

- [ ] Add both promoted helpers to `PAYLOAD_FILES` in `refresh-init-issues-payload.ts`.
- [ ] Run both promoted helpers' `--self-test` in the stamped location post-copy (catches relative-import breakage in the stamped tree, not just byte identity).
- [ ] Add both promoted helpers to the "Script Stamp Rules" list in `~/.claude/skills/init-issues/SKILL.md` and `~/.codex/skills/init-issues/SKILL.md`.
- [ ] Run `bun run issues:refresh-init-payload`; confirm byte identity to both trees (including the modified `lifecycle.ts`) and that self-tests pass.
- [ ] Manually verify both `init-issues` stamp lists name the promoted helpers — these lists are not machine-checked (`docs:check-merge-recipe-coverage` covers only the `merge-issue` copies). Optionally extend coverage to assert `PAYLOAD_FILES` membership against both stamp lists; the `~/.codex` copy is the easy miss.

### Workstream 4 — Verify wiring and consumers

- [ ] Update `package.json` `docs:audit-drift` path to `issues/.scripts/audit-reference-index-drift.ts` (if promoted).
- [ ] Update `test-merge-docs-scripts.ts` imports for moved files (`../../workflow/scripts/X` → `../../../issues/.scripts/X`); keep imports for `check-merge-recipe-coverage` and `classify-merge-for-docs-review` unchanged.
- [ ] Update the `verify-wired scripts` / `workflow scripts` path lists inside `test-merge-docs-scripts.ts` so the no-live-data and no-name-derivation assertions still cover the relocated files.
- [ ] Verify `check-merge-recipe-coverage.ts` `KNOWN_COVERAGE` filename regexes still match (no path edits expected); add a row only if a token starts failing.
- [ ] Update `reference-index.md` rows 237/239 per Fork B; reword "Tamdoma merge variants".

### Workstream 5 — merge-issue prose (both global trees)

- [ ] Update the promoted-helper paths in `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`.
- [ ] Reframe the promoted helpers from "this repo ships one at `.claude/workflow/scripts/`" to "shipped via the `issues/.scripts/` payload in every initialized repo" (audit gated on `grounding.index`); keep the LLM-native fallback wording for the absent case.
- [ ] Re-run `docs:check-merge-recipe-coverage` against both SKILL copies.

### Workstream 6 — Full verification

- [ ] `bun run hooks:typecheck`.
- [ ] `bun run framework:verify` green end-to-end.
- [ ] Manual portability proof: in a scratch repo, `init-issues` with a `grounding.index`, confirm the promoted helpers run from `issues/.scripts/` with no `.claude/workflow/scripts/` present; confirm a `grounding: none` repo skips the audit cleanly.

## Acceptance Criteria

- A freshly `init-issues`'d repo that declares both `grounding.index` and `grounding.indexed_scopes` runs the reference-index drift audit and the merged-root SWEEP classifier from `issues/.scripts/`, with no `.claude/workflow/scripts/` dependency.
- `merge-issue` prose (both trees) references the stamped payload paths for the promoted helpers and states that the deterministic audit requires `grounding.indexed_scopes`.
- `hooks:verify` / `framework:verify` is green; the regression suite passes; `issues:refresh-init-payload` asserts byte identity for the promoted scripts and the modified `lifecycle.ts` in both trees.
- A repo that omits `grounding.indexed_scopes` (including `grounding: none` and index-only configs) skips the deterministic audit and uses LLM-native; the SWEEP classifier still functions (it needs no index). A config declaring `indexed_scopes` without `index` is a hard setup error, not a silent skip.

## Done Means

The promoted helpers ship through the stamped payload, are genericized off config data (not per-repo generated code), pass byte-identity and self-test in both global trees, are referenced correctly by `merge-issue` and the reference index, and `framework:verify` is green — with the LLM-native fallback preserved for repos that lack a helper or `grounding.index`.

## Grounding Anchors

- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `.claude/workflow/scripts/classify-merged-issue-roots.ts`
- `.claude/workflow/scripts/audit-reference-index-drift.ts`
- `.claude/workflow/scripts/classify-merge-for-docs-review.ts`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/workflow/scripts/refresh-init-issues-payload.ts`
- `.claude/hooks/tests/test-merge-docs-scripts.ts`
- `.claude/docs/reference-index.md`
- `package.json`
- `~/.claude/skills/init-issues/SKILL.md`
- `~/.claude/skills/merge-issue/SKILL.md`

## Doc/Code Tensions

- **Seed "promote verbatim" vs. path-depth coupling (diverged).** `classify-merged-issue-roots.ts` and `audit-reference-index-drift.ts` import `'../../../issues/.scripts/lifecycle'` and use `defaultRoot()` = `'../../..'`. Relocating into `issues/.scripts/` forces `'./lifecycle'` and `'../..'`; verbatim promotion is impossible.
- **Seed "indexed-path globs sourced from grounding" vs. config shape (diverged).** `grounding.index` exists, but there is no indexed-scopes field; `DEFAULT_SCOPES` is hardcoded in the script. Sourcing scopes from grounding requires a new `lifecycle.ts`-parsed config field (byte-identity payload ripple) or deriving from index rows (semantics change). See Fork A.
- **`classify-merge-for-docs-review.ts` `DiffEntry` import (diverged).** Imports the type from `./audit-reference-index-drift`; breaks if `audit` relocates while this file stays framework-internal.
- **reference-index row 237 wording (diverged).** Describes the audit as "for Tamdoma merge variants" — repo-specific, contradicts the genericization goal.
- **merge-issue prose framing (diverged).** Frames the helpers as optional-per-repo at `.claude/workflow/scripts/`; promotion changes them to always-present-via-payload, a semantic change beyond a path swap, in two global trees gated by `docs:check-merge-recipe-coverage`.
- **reference-index already indexes `issues/.scripts/lifecycle.ts` (confirmed, line 335).** Repointing promoted-helper rows to `issues/.scripts/` (Fork B1) is consistent precedent.

## Addendum Log

- Imported from seed `issues/open/portable-merge-helpers.md`; canonical planning brief authored. Single-issue import (no `### Issue Series Breakdown`; work is acceptance-coupled around one payload-boundary change, not file-disjoint parallel leaves).
- Planning synthesis: judged both consultant positions plus both rebuttal addendums (Claude carried an operator-requested second rebuttal round). Resolved Fork A → A1 opt-in shape (`grounding.indexed_scopes` as the explicit audit opt-in, no `.claude/*` default, `indexed_scopes ⟹ index` invariant), Fork B → B1, Fork C → C1; folded the `DiffEntry` repoint and the unenforced `init-issues` stamp-list coverage gap into the checklist. No fork left for the user; phase awaits approval to begin implementation planning.
