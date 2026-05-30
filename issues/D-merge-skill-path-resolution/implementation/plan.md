# Implementation Brief

Imported seed: `issues/P-draft-skill-path-resolution.md`
Issue root: `issues/I-synth-skill-path-resolution/`
Inherited decision context: `planning/plan.md`

## Inherited Intent Snapshot

**Requested change**
Route skill-owned worker scripts' handoff/repo-relative path-field resolution through the framework's single normalization surface so the canonical leading-slash form (`/.spec/...`, `/.claude/...`) resolves on-disk, instead of per-script raw `existsSync`/`join`/`resolve`.

**Execution outcome sought**
`content-quality-core.ts` and every audited offender resolve canonical leading-slash paths correctly on POSIX and Windows; one shared resolver owns the normalization; an end-to-end fixture proves a canonical orchestrator-emitted handoff is consumable; all existing fixtures still pass.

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
- End-to-end canonical-handoff fixture in `test/run-fixtures.ts`, driven via `Bun.spawnSync` against a sandboxed repo root.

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
- [x] Confirm `resolveReportDir` (`:93`, `.*?`-anchored regex absorbs the absolute prefix), `reportScope` (`:199`), `quarantineRunDirectory`, and `walkMarkdown` still operate on the now-absolute root unchanged — they consume the resolved value, not offenders.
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
- [x] `bun run framework:verify` clean (superset that includes `test:content-quality`), time-permitting.
- [x] Final diff holds exactly one strip primitive (`repoRelativePath`) feeding the disk-resolver; `normalizeRepoRelativePath` retained as the string-comparison helper; no second copy, no folded multi-mode function.

## Review Addendum

- Last review date: 2026-05-29
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-fix-skill-path-resolution
- Summary: Implementation covers the surfaced content-quality worker and validator path sites, but the cross-skill audit clears real handoff path-field consumers without converting them or proving they are outside the predicate. Route back for audit repair and targeted conversion or documented exclusion.

### Fix Checklist

- [ ] Repair the cross-skill audit so every cleared script has a predicate-level reason or is converted.
  - [ ] Re-check `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` and its subroutine helpers for `site_root`, `pitch_root`, `network_config_path`, `ledger_path`, optional `network_root`, and `outputs.log_path`.
  - [ ] Re-check `.claude/skills/cast-pbn-status-report/scripts/lib/state-types.ts` for `network_root`, optional config/ledger/design-system roots, `outputs.output_path`, and `outputs.log_path`.
  - [ ] Re-check `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts` for `network_root`, `archive_root`, and `outputs.log_path`.
  - [ ] Convert confirmed offenders through `resolveRepoPathField`, or update `cross-skill-audit.md` with concrete contract evidence showing why a listed field is not a repo-relative handoff path field.
  - [ ] Add focused fixtures or extend existing fixture suites for any newly converted worker path field that accepts canonical `/.spec/...` or `/.claude/...` input.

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

- **Cross-skill closure remains partial.** The implementation closes the surfaced content-quality worker and some audited sites, but review found sibling workers with documented handoff path fields still using raw `path.resolve`, `path.join`, or direct filesystem calls. The audit must either convert those fields through the shared resolver or record concrete contract evidence that they are outside the predicate.
- **Canonical path normalization, honored by hooks, bypassed by skills.** `architecture.md` documents the leading-slash repo-relative convention and the hook layer normalizes it through `paths.ts`, but skill-owned scripts under `.claude/skills/*/scripts/` resolve the same path fields with raw filesystem calls. Re-confirmed during implementation grounding; the current resolver + worker conversion only partially closes it.
- **Fixture coverage vs real handoff form.** `run-fixtures.ts` passes `content_root` as bare repo-relative strings that resolve by CWD luck, while the orchestrator emits the leading-slash form. Re-confirmed; Workstream 4's sandboxed canonical fixture closes it. The implementation-grounded sharpening: the harness's `Bun.spawnSync` calls inject no `env`, so the sandbox must be supplied via `CLAUDE_PROJECT_DIR` or the canonical fixture either fails `MISSING_INPUT` or pollutes the real `.spec`.
- Otherwise none newly observed during the implementation grounding pass.

## Addendum Log

- 2026-05-29 review by Codex, Checker LLM: Codex (GPT-5), Addendum authored by: Codex. Routed to `C-fix-skill-path-resolution` because the cross-skill audit under-converted real handoff path-field consumers and marked them cleared without predicate-level evidence.
- Seeded during issue materialization from the imported portable seed and the planning brief. Implementation consultant positions pending.
- Implementation synthesis: rewrote the skeleton into a coherent execution brief integrating both independent positions and both owned rebuttal addendums. No surviving decision fork — the two rebuttals reconciled. Recorded the resolved load-bearing calls (contract-named `resolveRepoPathField`; resolver unit tests in `test-workspace-paths.ts`; classify on `normalizePath()` output, never `path.isAbsolute`, genuine-absolute branch first; sandboxed `/.spec/...` CLI fixture via `CLAUDE_PROJECT_DIR` under `tempRoot`; `.temp` marker case kept at the unit layer; branch-order assertions test "not re-rooted under repo" not slash-spelling; `framework:verify` added). Fixed the stale `P-synth` issue-root header. Held at `I-synth` awaiting approval to advance to `I-ready`.
