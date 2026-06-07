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
- Genericizing `audit-reference-index-drift.ts` off `issues/config.yaml` grounding (index location and indexed-path scopes), gated on `grounding.index` being present.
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
- Relocated + genericized origin `issues/.scripts/audit-reference-index-drift.ts` (index path and indexed scopes sourced from config grounding; gated on `grounding.index`).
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

## Decision Framing

### Fork A: How does the genericized audit get its indexed-path scopes?

- **Option A1 — new config field** (e.g. `grounding.indexed_scopes`), parsed in `lifecycle.ts` `parseGrounding`, defaulting to the current `.claude/*` set when absent. Faithful to the seed ("indexed-path globs sourced from grounding") and preserves exact drift-detection semantics (new files in new in-scope dirs still flagged). Cost: touches `lifecycle.ts` — itself a byte-identity payload file — so the payload must be refreshed to both trees.
- **Option A2 — derive scopes from the reference index's own rows** (directory prefixes that appear in `grounding.index`). No config/lifecycle change. Cost: changes detection semantics — an added file in a brand-new directory with no sibling/covering row would be filtered out of scope and never flagged, which is exactly the `route-back-required` case the audit exists to catch. A regression in coverage fidelity.

### Fork B: reference-index row handling for the relocated helpers

- **Option B1 — repoint** rows 237/239 to `issues/.scripts/...` and reword the "Tamdoma merge variants" phrasing. Consistent with line 335, which already indexes `issues/.scripts/lifecycle.ts`.
- **Option B2 — remove** the rows (the files leave the `.claude/*` tree the index is "about"). Risks losing explain-time discoverability and diverges from the lifecycle.ts precedent.

### Fork C: scope of promotion in this pass

- **Option C1 — promote both** `classify-merged-issue-roots` and `audit-reference-index-drift` now (full seed intent).
- **Option C2 — promote only `classify-merged-issue-roots`** now (the seed's "strongest candidate", zero coupling, path-depth fixes only); defer the audit genericization (Fork A's lifecycle/config ripple) to a follow-up. Lower blast radius, still a real portability win.

## Detailed Checklist

### Workstream 1 — Promote `classify-merged-issue-roots`

- [ ] `git mv .claude/workflow/scripts/classify-merged-issue-roots.ts issues/.scripts/classify-merged-issue-roots.ts`.
- [ ] Rewrite the lifecycle import from `'../../../issues/.scripts/lifecycle'` to `'./lifecycle'`.
- [ ] Change `defaultRoot()` from `path.resolve(__dirname, '../../..')` to `path.resolve(__dirname, '../..')`.
- [ ] Confirm no other `.claude/*`-relative path or repo-specific token remains.
- [ ] Run `bun issues/.scripts/classify-merged-issue-roots.ts --self-test`.

### Workstream 2 — Promote + genericize `audit-reference-index-drift` (Fork C1 only)

- [ ] `git mv` to `issues/.scripts/audit-reference-index-drift.ts`; fix import + `defaultRoot()` depth as in WS1.
- [ ] Source `REFERENCE_INDEX_PATH` from `config.grounding.index`.
- [ ] Source indexed scopes per Fork A decision (A1: new config field + `lifecycle.ts` parse; A2: derive from index rows).
- [ ] Gate the deterministic audit on `grounding.index` present; when absent or `grounding: none`, skip (preserve LLM-native fallback).
- [ ] Resolve the `DiffEntry` import in `classify-merge-for-docs-review.ts` (Fork: repoint to `../../../issues/.scripts/audit-reference-index-drift` vs relocate the shared type).
- [ ] Run `bun issues/.scripts/audit-reference-index-drift.ts --self-test`.

### Workstream 3 — Payload + stamp lists

- [ ] Add the promoted helper(s) to `PAYLOAD_FILES` in `refresh-init-issues-payload.ts`.
- [ ] Run the promoted helpers' `--self-test` in the stamped location post-copy (catches relative-import breakage in the stamped tree, not just byte identity).
- [ ] Add the promoted helper(s) to the "Script Stamp Rules" list in `~/.claude/skills/init-issues/SKILL.md` and `~/.codex/skills/init-issues/SKILL.md`.
- [ ] Run `bun run issues:refresh-init-payload`; confirm byte identity to both trees and self-tests pass.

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

- A freshly `init-issues`'d repo with `grounding.index` configured runs the reference-index drift audit and the merged-root SWEEP classifier from `issues/.scripts/`, with no `.claude/workflow/scripts/` dependency.
- `merge-issue` prose (both trees) references the stamped payload paths for the promoted helpers.
- `hooks:verify` / `framework:verify` is green; the regression suite passes; `issues:refresh-init-payload` asserts byte identity for the promoted scripts in both trees.
- A repo without `grounding.index` still works: the audit is skipped or runs LLM-native, and the SWEEP classifier still functions (it needs no index).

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
