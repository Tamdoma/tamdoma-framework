# Implementation Brief

Imported seed: `issues/P-draft-skill-path-resolution.md`
Issue root: `issues/D-merge-skill-path-resolution/`
Inherited decision context: `planning/plan.md`

## Inherited Intent Snapshot

**Requested change**
Route skill-owned worker scripts' handoff/repo-relative path-field resolution through the framework's single normalization surface so the canonical leading-slash form (`/.spec/...`, `/.claude/...`) resolves on-disk, instead of per-script raw `existsSync`/`join`/`resolve`.

**Execution outcome sought**
`content-quality-core.ts` and every audited offender resolve canonical leading-slash paths correctly on POSIX and Windows; one shared resolver owns the normalization; focused fixtures prove canonical handoff fields are consumable; all existing fixtures still pass.

**Why this implementation matters now**
A real verification phase aborted with `MISSING_INPUT` against a correctly-formed handoff because the skill worker never stripped the leading slash. The next sibling worker handed a canonical path will fail identically until the discipline gap is closed.

**Constraints and exclusions**
- Path-resolution correction only — preserve all other behavior.
- Synthetic canonical artifacts only; no consumer-project specifics.
- Do not fold in content-rule calibration defects (separate seed).
- Do not adopt the consumer-side local patch as the framework fix.
- Do not introduce a second copy of the normalization logic.

**Complexity posture**
Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger**
Begins after implementation synthesis is approved. The four planning forks are already settled and inherited (`planning/plan.md` `## Decision`): A3 (extend `paths.ts`), genuine-absolute-first marker-gated Fork B, predicate-bound two-ring Fork C, extend `run-fixtures.ts` for Fork D.

## Implementation Scope

- One shared, canonical-form-aware repo-relative resolver exported from `.claude/hooks/infrastructure/paths.ts`, with branch-order unit coverage in `.claude/hooks/tests/test-workspace-paths.ts`.
- `content-quality-core.ts`: all three handoff path fields (`content_root` funnel, `proper_noun_evidence_path`, `unit_specs_path`) routed through the shared surface.
- `validate-handoff-schema.ts`: three post-gate strip-and-re-root sites converted **conditionally** on a demonstrated parity case, gates unchanged ahead of the helper.
- Cross-skill audit artifact (predicate-bound, interface-bound) plus conversion of any confirmed offenders.
- End-to-end canonical-handoff fixture in `test/run-fixtures.ts`, driven via `Bun.spawnSync` against a sandboxed repo root, plus focused canonical path-field fixtures for converted sibling workers.

## Non-Goals

- Refactoring filesystem calls that operate on an already-resolved root (`join(resolvedRoot, ...)`).
- Changing the documented leading-slash convention.
- Content-rule calibration; consumer-side remediation.
- Turning the resolver into a security gate — `validatePathSecurity`/`validateOutputPathPolicy` keep that role.

## Deliverables

1. `resolveRepoPathField(inputPath: string): string` in `.claude/hooks/infrastructure/paths.ts` — contract "handoff path field (genuine absolute | canonical leading-slash repo-relative | bare repo-relative) in → absolute on-disk path out," composing the existing `repoRelativePath` strip with `resolveInRepo`. Plus a single module-level `REPO_ROOT_MARKERS` constant.
2. Branch-order unit cases in `.claude/hooks/tests/test-workspace-paths.ts`.
3. `content-quality-core.ts` converted at all three fields.
4. Conditional `validate-handoff-schema.ts` conversion (or documented deferral).
5. Cross-skill audit artifact under the issue's `implementation/` folder.
6. End-to-end sandboxed canonical-handoff fixture in `test/run-fixtures.ts`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The whole change is one new exported function plus call-site routing; the strip primitive (`repoRelativePath`) and the string-comparison helper (`normalizeRepoRelativePath`) are reused, not duplicated.

## Risks

- **Windows misclassification via `path.isAbsolute` (high, correctness-fatal).** `path.isAbsolute('/.spec/...')` returns `true` on Windows, so using it to split "genuine absolute vs leading-slash repo-relative" would pass the canonical form through unchanged and the seed's crash persists on exactly the named platform. Mitigation: classify on `normalizePath()` output with explicit drive (`/^[A-Za-z]:\//`) and UNC (`//`) tests — never `path.isAbsolute`; unit-test the canonical leading-slash form on a `\`-separator input and assert it re-roots.
- **Foreign-absolute corruption from out-of-order branches (high).** `repoRelativePath` strips a detected repo-root prefix *and* all leading slashes (`/^\/+/`), so composing it onto `/etc/passwd` yields `<repo>/etc/passwd` — silent corruption, not a crash. Mitigation: genuine-absolute branch first; unit case for `/etc/...` asserting it is **not** re-rooted under the repo.
- **Fixture writing into / reading from the real repo `.spec` (medium).** `run-fixtures.ts` `Bun.spawnSync` calls pass no `env` (`:119`/`:136`/`:298`), so a `/.spec/...` `content_root` re-roots under the **real** repo root — either failing `MISSING_INPUT` (synthetic content lives under `tempRoot`, harness convention `:84`) or polluting live framework runtime state that escapes the `rmSync(tempRoot)` wipe (`:321`). Mitigation: inject `CLAUDE_PROJECT_DIR=<sandbox under tempRoot>` so the canonical form re-roots into the sandbox (`detectRepoRoot` honors it first, `paths.ts:45`).
- **Validator parity assumed not proven (medium).** The validator strips one slash (`/^\//`); `repoRelativePath` strips all (`/^\/+/`) plus a repo-root prefix. Routing the three sites without proof risks a behavior change behind a security boundary. Mitigation: parity unit case is blocking; documented deferral path.
- **`unit_specs_path` double-normalization / `validateContentDepth` evidence drift (low).** Normalizing at both read sites independently could diverge or alter advisory evidence text. Mitigation: normalize once into a local, reuse at both sites; confirm content-depth evidence assertions stay green.
- **Audit balloon (low, bounded by plan).** Mitigation: predicate header written first; interface-bound enumeration; cleared list recorded.

## Ordered Execution Structure

1. **Workstream 1 — resolver + unit tests.** Add `resolveRepoPathField` and `REPO_ROOT_MARKERS` to `paths.ts`; add branch-order cases to `test-workspace-paths.ts`. (No dependencies.)
2. **Workstream 2 — convert `content-quality-core.ts`.** Route all three handoff fields through the helper. (Depends on Workstream 1.)
3. **Re-run existing fixtures.** `bun run test:content-quality` — all current bare-relative cases stay green. (Depends on Workstream 2.)
4. **Workstream 4 — sandboxed canonical CLI fixture.** Add the `/.spec/...` + `CLAUDE_PROJECT_DIR` fixture to `run-fixtures.ts`; confirm it fails pre-fix. (Depends on Workstream 2.)
5. **Workstream 3 — cross-skill audit.** Write the predicate header; enumerate interface-bound; convert confirmed offenders; record cleared scripts. (Depends on Workstream 1; inner ring overlaps Workstream 2.)
6. **Workstream 1b — validator parity, then convert or defer.** Parity unit case first; route the three sites if it holds, else document the deferral. (Depends on Workstream 1 + the parity case.)
7. **Verification.** `hooks:typecheck`, `hooks:verify`, `test:content-quality`, and `framework:verify` (superset, time-permitting).

### Workstream 1 — Shared resolver (Fork A + B)

- [x] Add `resolveRepoPathField` to `paths.ts` beside `repoRelativePath`/`resolveInRepo`, JSDoc in file style. Name is contract-named (legal inputs are broader than "repo-relative"; gives the audit one symbol to grep).
- [x] Add `REPO_ROOT_MARKERS = new Set(['.spec', '.claude', '.temp'])` as one module-level constant beside `CONTENT_PATHS` (`paths.ts:296`); no scattered literals.
- [x] Classify on `normalizePath()` output with explicit drive (`/^[A-Za-z]:\//`) and UNC (`//`) tests — **never** `path.isAbsolute`.
- [x] Branch order: (1a) Windows drive / UNC → `path.resolve` pass-through; (1b) POSIX leading-slash → marker-gated: first segment in `REPO_ROOT_MARKERS` → `resolveInRepo(repoRelativePath(normalized))`, else `path.resolve` pass-through; (2) bare relative → `resolveInRepo(repoRelativePath(normalized))` unconditionally.
- [x] Verify the resolver is pure path math — no transitive `activeWorkspace()`/`state.md` read enters worker runtime.
- [x] Bound the hook→skill coupling by reusing the `admin-pbn-approve/SKILL.md` `## Must Not` named-helper allowlist template: the worker imports the one named, pure resolver and its contract forbids reaching past it into state-reading exports.

### Workstream 1 — Resolver unit tests (in `test-workspace-paths.ts`)

- [x] Land branch-order cases in `.claude/hooks/tests/test-workspace-paths.ts` (already stubs `CLAUDE_PROJECT_DIR` at `:40-44`, restored `:230-232`; already exercises `paths.ts` helpers) — reuse the existing harness, no parallel test file.
- [x] Cover every input form on both `/` and `\` separators: canonical `/.spec/...` / `\.spec\...`, bare `.claude/...`, bare `.temp/...` (the marker case stays here for branch coverage), genuine `/etc/...`, `C:\Windows\...`, UNC, absolute-under-repo-root.
- [x] Assert the **behavioral contract**, not literal slash-spelling: marker leading-slash and bare inputs resolve **under `repoRoot()`**; foreign absolutes are **not re-rooted under `repoRoot()`** (they resolve via `path.resolve`). This keeps the cases faithful across Windows and POSIX rather than brittle on slash text.

### Workstream 2 — Convert the surfaced worker (Fork C inner ring)

- [x] Import `../../../hooks/infrastructure/paths` in `content-quality-core.ts` (mirrors the existing `../../_shared/libraries/...` import at `:3`; no skill-shape contract forbids it).
- [x] `resolveContentRoot` (`:51-56`): keep the four-source funnel and the empty-funnel `INVALID_HANDOFF` throw, then resolve via the helper, then `existsSync`/`statSync` → `MISSING_INPUT`. Halt ordering unchanged (empty → `INVALID_HANDOFF`; resolved-but-absent → `MISSING_INPUT`).
- [x] Normalize `proper_noun_evidence_path` inside `resolveProperNounEvidencePath` (`:99-102`) before `buildProperNounAllowlist` (`:66`).
- [x] Normalize `unit_specs_path` **once** into a local in `runContentQuality`; reuse it at `buildSpecIndex` (`:67`) and `validateContentDepth` (`:72`).
- [x] Confirm `resolveReportDir` (`:93`, `.*?`-anchored regex absorbs the absolute prefix), `reportScope` (`:199`), `quarantineRunDirectory`, and `walkMarkdown` still operate on the now-absolute root; `report_dir` and `log_path` are genuine handoff output fields and are recorded as converted in `cross-skill-audit.md`.
- [x] `bun run test:content-quality` — all existing fixtures green (esp. `report-location`, content-depth evidence assertions, CLI exit cases).

### Workstream 1b — Validator parity (Fork A guardrail, conditional)

- [x] Parity unit case: `resolveRepoPathField(v) === resolveInRepo(v.replace(/^\//, ''))` over representative post-gate inputs; demonstrate the one-slash vs all-slash divergence is benign for real handoff values.
- [x] If parity holds: route `validate-handoff-schema.ts:514`, `:549`, `:1005`, leaving `validatePathSecurity`/`validateOutputPathPolicy` ahead of the helper at each site unchanged.
- [x] If parity cannot be shown cleanly: not applicable; parity held, so no deferral was needed.

### Workstream 3 — Cross-skill audit (Fork C outer ring)

- [x] Write the offender predicate as the artifact header before scanning: "a script that takes a repo-relative path *field* from a handoff (or equivalent boundary input) and feeds it to the filesystem without normalization."
- [x] Enumerate `.claude/skills/*/scripts/**/*.ts`; for each candidate, read its parsed handoff/boundary interface and flag only fields that exist on that shape fed raw to the filesystem — never guessed names (e.g. not `phase_handoff_path`).
- [x] Convert each confirmed offender; record converted offenders **and** inspected-and-cleared scripts in the artifact under the issue's `implementation/` folder.

### Workstream 4 — End-to-end canonical-handoff fixture (Fork D)

- [x] Add one case to `run-fixtures.ts` that spawns `run-test-content-quality.ts` via `Bun.spawnSync(..., { env: { ...process.env, CLAUDE_PROJECT_DIR: <sandbox> } })`, where `<sandbox>` lives under `tempRoot`.
- [x] Pre-create `<sandbox>/.spec/workspaces/website/deliverables/writing/pages/<project>/home.md` with clean content (no in-scope proper nouns, so no evidence is required).
- [x] Write a handoff whose `content_root` is the faithful canonical leading-slash form `/.spec/workspaces/website/deliverables/writing/pages/<project>`; assert exit 0 / `DONE pass`.
- [x] Confirm it fails pre-fix (`existsSync('/.spec/...')` → drive/filesystem root → `MISSING_INPUT`), proving it would have caught the original crash.
- [x] No consumer-project specifics — synthetic names only.

### Verification & preservation

- [x] `bun run hooks:typecheck` clean.
- [x] `bun run hooks:verify` clean.
- [x] `bun run test:content-quality` clean; existing fixtures unchanged in behavior.
- [x] `bun run test:audit-pbn-network` clean; the modified audit skill is verified directly because `framework:verify` does not include it.
- [x] `bun run framework:verify` clean (superset that includes `test:content-quality`), time-permitting.
- [x] Final diff holds exactly one strip primitive (`repoRelativePath`) feeding the disk-resolver; `normalizeRepoRelativePath` retained as the string-comparison helper; no second copy, no folded multi-mode function.

## Review Addendum

- Last review date: 2026-05-30
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-skill-path-resolution
- Summary: No blocking findings. The implementation satisfies the path-field resolver contract, the predicate-bound cross-skill audit is coherent, focused canonical fixtures cover each converted worker, and review-grade verification is green.
- Claude re-check (2026-05-30): independent re-check confirms the clean D-merge verdict against the actual diffs (not the checked boxes). The four sibling offenders (`dev-anonymize-dom`, `arch-randomize-pbn-anatomy`, `arch-define-entity`, `write-pbn-content`) route their handoff path fields through `resolveRepoPathField` with path-resolution-only diffs; `deploy-core.ts` scope creep is reverted (two-statement `checkPitchLiveness`, inline `deploy_mode` checks, pure resolve helpers only); the audit sweep finds no remaining raw handoff path-field consumer (only excluded `join(resolvedRoot, …)` cases and test fixtures). Green: `hooks:typecheck` exit 0, `hooks:verify` (incl. resolver units), `test:audit-pbn-network`, offender suites + `deploy-core` 36/36. No competing checklist created.

### Fix Checklist

- [x] No required fixes found in this review pass.
- [x] Verification completed: resolver unit test, `hooks:typecheck`, `hooks:verify`, converted worker fixture suites, `diff --check`, `hooks:verify-mojibake`, and `framework:verify`.

## Prior Review Addendum

- Last review date: 2026-05-30
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready-skill-path-resolution
- Summary: Core resolver and repaired converted workers now satisfy the active review addendum; the cross-skill audit predicate is coherent with the converted worker set and focused canonical path-field fixtures are present.
- Claude re-check (2026-05-30): independent re-check converges with this verdict. Verified green — typecheck exit 0; resolver units 17/17; `test:content-quality` (incl. `canonical-content-root-cli-pass`); `test:audit-pbn-network`; `test:cast-pbn-status-report` (incl. `CANONICAL_HANDOFF_PATH_FIELDS`); `test:pbn-network-teardown` (incl. byte-identity-across-normalized-roots); `dev-cf-pages-deploy` 36/36. Confirmed `audit-core.ts` sort-key removed (sort back to `sha256(file_path)`); teardown/cast conversions clean. Adds one finding not in the Codex pass: `deploy-core.ts` bundled changes beyond path resolution (item below).

### Fix Checklist

- [x] **Finish the cross-skill audit predicate repair (high).** The active predicate includes handoff/equivalent boundary path fields fed to the filesystem, including output path fields already converted elsewhere. Re-check every remaining "Inspected And Cleared" row and either convert the field through `resolveRepoPathField` or replace the row with a true predicate-level reason.
  - [x] `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`: `inputs.network_config_path` is passed to `parseNetworkConfig`, `inputs.dist_path` is passed through raw `path.resolve`, and `outputs.log_path` is forwarded to `writeLog`. On Windows, `path.resolve('/.temp/example')` resolves to the drive root, while `resolveRepoPathField('/.temp/example')` resolves under the repo root.
  - [x] `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts`: `inputs.persona_path` is read via `loadPersona`, and `outputs.sitemap_path` is written directly.
  - [x] `.claude/skills/arch-define-entity/scripts/generate-persona.ts`: `outputs.persona_path` and `outputs.log_path` are written directly.
  - [x] `.claude/skills/write-pbn-content/scripts/per-site-dispatch.ts`: `output_dir` drives `mkdirSync` and multiple `writeFileSync` calls directly.
  - [x] Add or extend focused canonical path-field fixtures for every newly converted worker.
  - [x] Update `implementation/cross-skill-audit.md` so the Converted/Cleared sections match the final predicate.

- [x] **Remove changes beyond path resolution from `deploy-core.ts` (medium, Claude re-check).** The conversion diff bundles two unrequested edits unrelated to path fields, violating Regression Checklist "No behavioral change beyond path resolution in any converted script" (same class as the removed `audit-core.ts` sort-key). They appear behavior-preserving (deploy tests 36/36) but are scope creep on a converted file:
  - [x] `checkPitchLiveness` (`:~294`): revert the `const title = titleFromHtml(...); if (title === null) halt(...)` → `const title = titleFromHtml(...) ?? halt(...)` control-flow rewrite on the HTTP liveness gate to the main two-statement form.
  - [x] Revert the new `isSatelliteHandoff`/`isPitchHandoff` type-guard extraction back to the inline `deploy_mode` checks unless a path-resolution reason requires the guards.

- [x] **Make the cross-skill audit predicate boundary coherent (high).** It cannot both convert `audit-core.ts` site/output roots and clear the same field class elsewhere. Pick one boundary and apply it uniformly.
  - [x] **Over-conversion side (Claude):** in `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts`, drop the net-new `lighthouseSampleSortKey` helper and its use in `lighthouseSampleFiles` — it rewrites the deterministic lighthouse sample sort key from `sha256(file_path)` to `sha256(repo-relative-path)`, a selection-behavior change that is not path-field resolution and exists only to absorb the `resolve()`→`resolveRepoPathField()` base swap. Violates Regression Checklist "No behavioral change beyond path resolution in any converted script."
  - [x] Either revert `audit-core.ts` and record it under `cross-skill-audit.md` "Inspected And Cleared / deferred" with the same boundary reasoning, OR keep it but narrow the `resolve()`→`resolveRepoPathField()` swaps to genuine canonical-leading-slash-capable fields only and document the CWD→repoRoot resolution-base change for bare-relative inputs.
  - [x] **Under-conversion side (Codex):** every "Inspected And Cleared" script must carry a *predicate-level* reason (field is not a repo-relative handoff path field fed raw to the filesystem), not a scope reason ("would broaden the issue"). Re-check and convert-or-justify:
    - [x] `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — `site_root`, `pitch_root`, `network_config_path`, `ledger_path`, optional `network_root`, `outputs.log_path`.
    - [x] `.claude/skills/cast-pbn-status-report/scripts/lib/state-types.ts` — `network_root`, optional config/ledger/design-system roots, `outputs.output_path`, `outputs.log_path`.
    - [x] `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts` — `network_root`, `archive_root`, `outputs.log_path` (cleared for using `path.resolve`, the same insufficient normalization `audit-core.ts` was converted away from — inconsistent).
  - [x] Add focused fixtures (or extend existing suites) for any newly converted worker path field that accepts canonical `/.spec/...` or `/.claude/...` input.
    - [x] `dev-cf-pages-deploy` covers canonical satellite and pitch handoff path fields.
    - [x] `cast-pbn-status-report` covers canonical network/config/ledger/design-system/output/log path fields.
    - [x] `admin-pbn-network-teardown` covers canonical network/archive/log path fields.
    - [x] `test-audit-pbn-network` covers canonical per-site and network handoff path fields after keeping the original lighthouse sample sort key.
- [x] **Add `bun run test:audit-pbn-network` to the Verification list (high).** `framework:verify` does NOT include it, so the `audit-core.ts` change shipped unverified by the plan's stated commands (passes 40/40 when run directly, confirmed this pass). Whichever boundary decision lands, its skill must be in the verification set.
- [x] **Reconcile plan ↔ implementation on the content-quality output fields (low).** The Workstream 2 checklist claims `resolveReportDir` / `quarantineRunDirectory` are "unchanged … not offenders," but `report_dir` (both sites) and `log_path` were converted. The conversions are defensible (same skill, genuine handoff fields → filesystem) and are logged in `cross-skill-audit.md`, but the "confirm unchanged" item is now false — update it / the deliverable field list.
- [x] **Drop the stray no-op edit to `.claude/hooks/tests/context-loading-coverage.md` (low).** Flagged modified with an empty content diff (line-ending churn), outside the plan; `git checkout --` it to keep the diff minimal.

### Prior Synthesis Notes

Synthesis resolved every implementation-level choice; no decision fork remains for the user. The load-bearing calls both consultants converged on, recorded so execution does not re-litigate:

- **Helper name `resolveRepoPathField`** (Codex's contract-named form; Claude conceded — the legal-input set is broader than "repo-relative," and the contract name gives the audit a cleaner grep symbol).
- **Resolver unit-test home `test-workspace-paths.ts`** (Codex named it; Claude conceded — it already stubs `CLAUDE_PROJECT_DIR` and exercises `paths.ts`, so reuse beats a parallel test file).
- **Classifier on `normalizePath()` output, never `path.isAbsolute`; genuine-absolute branch first** (Claude's two landmines; Codex adopted both).
- **Canonical CLI fixture uses `/.spec/...` plus a `CLAUDE_PROJECT_DIR` sandbox under `tempRoot`** (Claude corrected the gap in Codex's step-6 fixture, which omitted the sandbox the live harness requires; Codex independently adopted the sandbox).
- **`.temp` marker case stays at the unit-test layer** for branch coverage (both agree); the end-to-end CLI fixture carries the real-crash `/.spec/...` shape. Complementary, not competing.
- **Branch-order unit assertions test the behavioral contract** ("not re-rooted under repo" for foreign absolutes), not literal slash-spelling, so they stay faithful across Windows and POSIX (Codex's refinement; merged).
- **`framework:verify` added** to verification behind `hooks:typecheck`/`hooks:verify`/`test:content-quality`, time-permitting (Codex; adopted).

## Regression Checklist

- [x] All existing `test-content-quality` fixtures pass unchanged.
- [x] No behavioral change beyond path resolution in any converted script.
- [x] No second copy of the normalization logic; `normalizeRepoRelativePath` retained.
- [x] `validatePathSecurity`/`validateOutputPathPolicy` remain ahead of the helper at all three validator sites (if converted).
- [x] `bun run hooks:typecheck` clean.
- [x] `bun run hooks:verify` clean.
- [x] `bun run test:content-quality` clean.
- [x] `bun run test:audit-pbn-network` clean.

## Rollout Notes

Low external-surface risk; internal path-resolution correction. The only behavior-bearing surface that touches a security boundary is the validator conversion, which is gated behind a blocking parity case and defers cleanly if parity cannot be shown. The end-to-end fixture is sandboxed under `tempRoot` and never writes into the live repo `.spec`.

## Done Means

The canonical leading-slash handoff form resolves through one shared `paths.ts` surface (`resolveRepoPathField`) in `content-quality-core.ts` (all three fields) and every audited offender; the resolver branches genuine-absolute-first with marker-gated leading-slash and unconditional bare re-root, classifying on `normalizePath()` output without `path.isAbsolute`; the validator is either converted behind its existing gates or its deferral is documented; a scoped, interface-bound audit artifact records the sweep; a sandboxed end-to-end `Bun.spawnSync` fixture proves the original crash is now caught and would have failed pre-fix; existing fixtures still pass; typecheck/verify/test (and `framework:verify` when run) are clean — with no behavioral change beyond path resolution and no duplicated normalization logic.

## Framework Anchors

### Skills

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — the surfaced offender; `resolveContentRoot` four-source funnel plus `proper_noun_evidence_path`/`unit_specs_path` raw resolution.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — Fork D fixture home; `Bun.spawnSync` CLI harness, `tempRoot` wipe (`:321`), spawns pass no `env` (`:119`/`:136`/`:298`).
- `.claude/skills/admin-pbn-approve/SKILL.md` — `## Must Not` named-helper import allowlist template, reused to bound the new hook→skill coupling.

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` - review-surfaced audit candidate; documented handoff path fields are consumed by filesystem and connector helpers.
- `.claude/skills/cast-pbn-status-report/scripts/lib/state-types.ts` - review-surfaced audit candidate; `resolvePaths` derives filesystem paths from handoff roots and outputs.
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts` - review-surfaced audit candidate; parsed handoff roots are passed through `path.resolve` before filesystem reads and writes.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup surface (activation check this turn).
- `.claude/docs/architecture.md` — leading-slash repo-relative convention; `/.spec/` runtime-state/deliverable plane vs `/.claude/` software plane.
- `.claude/docs/validation.md` — `validatePathSecurity`/`validateOutputPathPolicy` reject genuine absolutes at the boundary; basis for the validator parity guardrail.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — SKILL.md as the skill's local entrypoint; no contract forbids script-level shared imports.
- `.claude/workflow/orchestrator.md` — activation marker; emits the canonical leading-slash handoff form the fixture reproduces.

### Principles

- None consulted for this issue.

### Root Artifacts

- `.claude/hooks/infrastructure/paths.ts` — resolver home; `resolveInRepo` (join-only), `repoRelativePath`/`matchesContentPath` (all-slash strip), `detectRepoRoot` (`:45`, honors `CLAUDE_PROJECT_DIR` first), `CONTENT_PATHS` (`:296`).
- `.claude/hooks/infrastructure/path-security.ts` — `normalizeRepoRelativePath` (string return, retained), boundary gates.
- `.claude/hooks/validation/validate-handoff-schema.ts` — three `resolveInRepo(value.replace(/^\//, ''))` sites (`:514`/`:549`/`:1005`), conditional conversion target.
- `.claude/hooks/tests/test-workspace-paths.ts` — resolver unit-test home; stubs `CLAUDE_PROJECT_DIR` (`:40-44`, restored `:230-232`).

## Doc/Code Tensions

- **Cross-skill closure repaired after review.** The implementation closes the surfaced content-quality worker and the review-confirmed sibling handoff/equivalent boundary path fields through `resolveRepoPathField`; remaining cleared rows carry predicate-level reasons.
- **Canonical path normalization, honored by hooks, bypassed by skills.** `architecture.md` documents the leading-slash repo-relative convention and the hook layer normalizes it through `paths.ts`, but this issue found skill-owned scripts under `.claude/skills/*/scripts/` resolving the same path fields with raw filesystem calls. The current resolver plus worker conversions close the audited predicate-bound set.
- **Fixture coverage vs real handoff form.** `run-fixtures.ts` passes `content_root` as bare repo-relative strings that resolve by CWD luck, while the orchestrator emits the leading-slash form. Re-confirmed; Workstream 4's sandboxed canonical fixture closes it. The implementation-grounded sharpening: the harness's `Bun.spawnSync` calls inject no `env`, so the sandbox must be supplied via `CLAUDE_PROJECT_DIR` or the canonical fixture either fails `MISSING_INPUT` or pollutes the real `.spec`.
- Otherwise none newly observed during the implementation grounding pass.

## Addendum Log

- 2026-05-30 independent re-check by Claude confirming the D-merge verdict. Re-verified against the actual code, not the checklist: the four sibling offenders now route handoff path fields through `resolveRepoPathField` (path-resolution-only, resolve-once-and-reuse); `deploy-core.ts` reverted its prior scope creep — `checkPitchLiveness` is back to the two-statement `if (title === null) halt(...)` form, the `isSatelliteHandoff`/`isPitchHandoff` extraction is gone, and the conversion is now the pure `resolveSatelliteHandoffPaths`/`resolvePitchHandoffPaths` helpers plus inline `deploy_mode` checks. Predicate sweep finds no remaining raw handoff path-field consumer — only the excluded `join(resolvedRoot, …)` cases (`deploy-core.ts:142/158`, after `resolveSatelliteHandoffPaths`) and test fixtures. Green: `hooks:typecheck` exit 0; `hooks:verify` (incl. resolver units) clean; `test:audit-pbn-network` pass; `dev-anonymize-dom` 3/3, `arch-define-entity` 15/15, `arch-randomize` acceptance, `write-pbn-content`, `dev-cf-pages-deploy` 36/36. No findings; converges with the concurrent Codex D-merge pass and adds no competing checklist. Reconciled the main checkout, whose filesystem was moved to `D-merge-skill-path-resolution` outside Git (untracked) while the index still staged `C-fix`: `git add -A` staged the rename so main's index now agrees with its filesystem at one `D-merge` root; the worktree was already at one committed `D-merge` root.
- 2026-05-30 review by Codex, Checker LLM: Codex (GPT-5), Addendum authored by: Codex. Clean contract review. Verified the active diff against the implementation plan, framework anchors, cross-skill audit predicate, and live worker fixtures. No remaining Review Addendum findings; issue advanced to `D-merge-skill-path-resolution`. Verification run this pass: `bun test ./.claude/hooks/tests/test-workspace-paths.ts`, `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run test:content-quality`, `bun run test:audit-pbn-network`, `bun run test:cast-pbn-status-report`, `bun run test:pbn-network-teardown`, `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `bun test ./.claude/skills/dev-anonymize-dom/test/manifest-schema.test.ts`, `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts`, `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`, `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `git --no-pager diff --check`, `bun run hooks:verify-mojibake`, and `bun run framework:verify`.
- 2026-05-30 QA reviewer pass by Codex. Reviewed the current working tree against the active Review Addendum. Verified the four remaining sibling worker offenders now route their named handoff/boundary path fields through `resolveRepoPathField`; their focused canonical fixtures are present and passing. Verified `deploy-core.ts` no longer contains the `checkPitchLiveness` `?? halt()` rewrite or the `isSatelliteHandoff`/`isPitchHandoff` extraction; remaining changes are path-field resolution helpers and call-site routing. Verified `cross-skill-audit.md` now lists the repaired workers under Converted and leaves only predicate-level cleared rows. Re-ran targeted verification: `bun test ./.claude/skills/dev-anonymize-dom/test/manifest-schema.test.ts`, `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts`, `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`, `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `bun run hooks:typecheck`, `bun run test:audit-pbn-network`, `bun run test:cast-pbn-status-report`, `bun run test:pbn-network-teardown`, and `git --no-pager diff --check` all passed; diff-check reported only existing LF/CRLF warnings.
- 2026-05-30 implementation closeout by Codex. QA found no remaining blocking Review Addendum issues, so the active issue root was advanced from `C-fix-skill-path-resolution` to `C-ready-skill-path-resolution` in the worktree and main checkout for independent review.
- 2026-05-30 re-check by Claude (independent re-check of the Codex repair). Verified green: typecheck exit 0; resolver units 17/17; `test:content-quality` (incl. `canonical-content-root-cli-pass`); `test:audit-pbn-network`; `test:cast-pbn-status-report` (incl. `CANONICAL_HANDOFF_PATH_FIELDS`); `test:pbn-network-teardown` (incl. byte-identity-across-normalized-roots); `dev-cf-pages-deploy` 36/36. Confirmed from the diffs: the `audit-core.ts` `lighthouseSampleSortKey` helper is removed (sort back to `sha256(file_path)`) and its remaining swaps are path-resolution-only; `teardown-core.ts` and cast `state-types.ts`/`run-per-network.ts` are clean path-resolution conversions; `test:audit-pbn-network` is in the verification list; the content-quality output-field line is reconciled; the stray `context-loading-coverage.md` edit is dropped. Converges with the concurrent Codex check pass on the lead finding: the audit predicate boundary is still incoherent — `dev-anonymize-dom/run-pipeline.ts` is cleared because `dist_path` is "normalized with `path.resolve`," the exact insufficiency (`path.resolve('/.spec/...')` → drive root on Windows) that reclassified `teardown-core.ts` as an offender (and `network_config_path` at `:180` is consumed raw). Added one finding the Codex pass did not flag: `deploy-core.ts` bundled two changes beyond path resolution into its conversion — the `checkPitchLiveness` `?? halt()` control-flow rewrite and the `isSatelliteHandoff`/`isPitchHandoff` type-guard extraction — violating the Regression Checklist's "no behavioral change beyond path resolution in a converted script." Integrated into the single active Review Addendum (added the deploy-core item; did not create a competing checklist). Both checkouts already at one `C-fix-skill-path-resolution` root (filesystem + staged index agree); no rename or drift-reconcile needed this pass.
- 2026-05-30 review by Codex, Checker LLM: Codex (GPT-5), Addendum authored by: Codex. Routed to `C-fix-skill-path-resolution` because the repaired cross-skill audit still clears live handoff path-field consumers for scope-style reasons. Evidence: raw `path.resolve('/.temp/example')` resolves to the drive root on Windows while `resolveRepoPathField('/.temp/example')` resolves under the repo root; affected cleared rows include `dev-anonymize-dom`, `arch-randomize-pbn-anatomy`, `arch-define-entity`, and `write-pbn-content`.

- 2026-05-30 repair implementation by Codex. Fixed both Claude and Codex review-addendum findings: removed the unrelated `audit-core.ts` lighthouse sample sort-key helper, converted the review-surfaced deploy/status/teardown handoff path fields through `resolveRepoPathField`, added focused canonical path-field fixtures for all converted workers including audit per-site/network handoffs, reconciled the content-quality output-field checklist, dropped the stray `context-loading-coverage.md` line-ending edit, reran targeted and framework verification, and completed the Fermat QA reviewer pass. Fermat found one remaining audit fixture coverage gap; the canonical audit fixture now closes it and `bun run test:audit-pbn-network` passes with that case included.

- 2026-05-30 review by Claude (independent check pass). Confirmed the core deliverable is solid and verified: `hooks:typecheck` clean, `test-workspace-paths` 17/17 (incl. the validator-parity case), `test:content-quality` green incl. the new `canonical-content-root-cli-pass`, and `test:audit-pbn-network` 40/40 when run directly. Converges with the Codex pass on one root cause from the opposite side: the cross-skill audit's predicate boundary is incoherent — it over-converts `audit-core.ts` (net-new `lighthouseSampleSortKey` sort-key change + `resolve()`→`resolveRepoPathField()` CWD→repoRoot base swap, a behavioral change beyond path resolution) while clearing structurally-identical consumers on scope grounds. Also: `framework:verify` omits `test:audit-pbn-network` so the audit-core change shipped unverified by the plan's stated commands; the Workstream 2 "confirm `resolveReportDir`/`quarantineRunDirectory` unchanged" item is now false (`report_dir`/`log_path` were converted); and a stray no-op edit to `context-loading-coverage.md` should be dropped. Integrated these into the single Review Addendum (kept Codex's items as the under-conversion side). Stayed `C-fix` (re-check still requires work); synced the main checkout `I-ready`→`C-fix` to clear the drift left by the prior pass.
- 2026-05-29 review by Codex, Checker LLM: Codex (GPT-5), Addendum authored by: Codex. Routed to `C-fix-skill-path-resolution` because the cross-skill audit under-converted real handoff path-field consumers and marked them cleared without predicate-level evidence.
- Seeded during issue materialization from the imported portable seed and the planning brief. Implementation consultant positions pending.
- Implementation synthesis: rewrote the skeleton into a coherent execution brief integrating both independent positions and both owned rebuttal addendums. No surviving decision fork — the two rebuttals reconciled. Recorded the resolved load-bearing calls (contract-named `resolveRepoPathField`; resolver unit tests in `test-workspace-paths.ts`; classify on `normalizePath()` output, never `path.isAbsolute`, genuine-absolute branch first; sandboxed `/.spec/...` CLI fixture via `CLAUDE_PROJECT_DIR` under `tempRoot`; `.temp` marker case kept at the unit layer; branch-order assertions test "not re-rooted under repo" not slash-spelling; `framework:verify` added). Fixed the stale `P-synth` issue-root header. Held at `I-synth` awaiting approval to advance to `I-ready`.
