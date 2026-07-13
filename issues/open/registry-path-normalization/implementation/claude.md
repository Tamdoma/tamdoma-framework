# Position

The approved planning brief (`planning/plan.md`, Workstreams A–E) is directly executable as written; no planning decision needs reopening. This position converts it into a concrete edit sequence with exact function shapes, call-site mechanics, and a verification gate after each workstream. Three implementation-level choices need to be fixed now because they are invisible at planning altitude but change the diff:

1. **Where the strict-conversion failure short-circuits in `parseSkillFile`.** `normalizeRegistryPath` is currently invoked inside two object literals (fallback entry at line 135, main entry at line 156), and the whole function body sits inside a broad `try { ... } catch { return null; }` (`.claude/hooks/infrastructure/skill-registry.ts:119-161`). If the strict helper's failure were signaled by throwing, that catch would swallow it silently — the exact quiet-corruption mode the issue exists to kill. The conversion must therefore be hoisted to one explicit statement before either return site: convert once, on failure `emit('WARN', ...)` and `return null`, on success feed the proven relative string into both literals. No throw crosses the broad catch.

2. **How `isFile()` is asked without re-introducing exception flow.** Bare `fs.statSync(candidate)` throws on a missing path, which would force a try/catch into `resolveSkillPath` (`.claude/hooks/infrastructure/enforcement/normalize.ts:33-53`). Use `fs.statSync(candidate, { throwIfNoEntry: false })?.isFile() === true` on both branches — one call, no exception path, missing-file and directory both fall through to the next branch or `null`. If Bun's `statSync` option support fails verification in step 3's gate, fall back to `fs.existsSync(candidate) && fs.statSync(candidate).isFile()`; decide by running it, not by assumption.

3. **Where the not-found/unreadable split is decided.** Today `validateParallelExecution` decides it after the fact with `fs.existsSync(fullSkillPath)` inside the fail-closed branch (`.claude/hooks/validation/validate-parallel-execution.ts:421-435`). The internal discriminated reader should own that classification: on `readFileSync` throw, check existence once and return `{ kind: 'not-found' }` or `{ kind: 'unreadable' }`. The validator then becomes a pure mapping from reader states to `code` values with no filesystem calls of its own, which is what makes the four codes testable at the engine level.

Everything else in the brief translates one-to-one. The `ParallelValidationResult` interface already carries an optional `code` field (`.claude/hooks/validation/validate-parallel-execution.ts:50-57`), and the rule already prefers a supplied code (`parallelCheck.code ?? 'parallel-required'` in `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — `runParallelCheck`), so Workstream C is additive data threading, not a contract change.

# Recommended Direction

Execute in this order, with a gate after each step. Order rationale: the helper is the dependency root; the resolver and diagnostics are independent of each other once the helper lands; the platform test only proves the fix if the production edits precede it.

**Step 1 — Strict helper + portable proof (Workstream A part 1, D part 1).**
Add to `paths.ts`, beside `repoRelativePath` (`.claude/hooks/infrastructure/paths.ts:362-377`):

```ts
export type StrictRepoRelativeResult =
  | { ok: true; relativePath: string }
  | { ok: false; normalizedInput: string; normalizedRoot: string };

export function strictRepoRelativePath(inputPath: string): StrictRepoRelativeResult
```

Body: normalize both operands with the existing `normalizePath` (`.claude/hooks/infrastructure/paths.ts:90-95`); reject when the input equals the root exactly (case-insensitive); accept only `normalizedInput.toLowerCase().startsWith(normalizedRoot.toLowerCase() + '/')` (segment boundary via the appended `/`); on acceptance return `{ ok: true, relativePath: repoRelativePath(inputPath) }`. The startsWith-plus-slash check decides containment on the normalized absolute operands *before* any prefix strip, which is what catches UNC (`//server/share/...`), POSIX-absolute, other-drive, and sibling-prefix (`C:/repo` vs `C:/repository`) inputs that the permissive `repoRelativePath` leading-slash strip would launder (`.claude/hooks/infrastructure/paths.ts:376`). No existing caller changes; `repoRelativePath` is untouched.

In the same step, create `.claude/hooks/tests/test-registry-path-normalization.ts` with the portable proof section only: synthetic Windows, POSIX, UNC, drive-letter-case, sibling-prefix, and exact-root strings against `strictRepoRelativePath`, all platforms, no filesystem. Gate: `bun run hooks:typecheck` plus running the new test directly.

**Step 2 — Registry consumption (Workstream A part 2).**
`skill-registry.ts`: replace `normalizeRegistryPath` (lines 163-166) with a call through the strict helper; in `parseSkillFile`, hoist one conversion before the two entry-building return sites; on failure `emit('WARN', 'registry-path-outside-root', <message>, { path, repo_root, computed })` and `return null` (explicit branch above the broad catch at line 158, never a throw). Import `emit` from `hook-logger.ts` — verified cycle-safe: its only import is an erased `import type` (`.claude/hooks/infrastructure/hook-logger.ts:13`).
`pack-registry.ts`: in `listPackDirectories` (`.claude/hooks/infrastructure/pack-registry.ts:142-166`), convert `directoryPath` once via the strict helper; on failure warn once and `continue`; derive `manifestPath`/`docPath` as `${relDir}/pack.yaml` and `${relDir}/pack.md` string suffixes, deleting the local `normalizeRegistryPath` (lines 132-135) entirely. The `fs.existsSync` presence probes keep using the absolute `path.join` values, not the relative strings. Gate: typecheck + `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` spot-check shows a repo-relative `path`.

**Step 3 — Resolver file-shape (Workstream B).**
Rewrite `resolveSkillPath` (`.claude/hooks/infrastructure/enforcement/normalize.ts:33-53`): registry branch becomes `resolveInRepo(registrySkill.path)` directly (deleting the prefix-`/`-then-`slice(1)` dance at lines 37-40); flat fallback becomes `resolveInRepo('.claude', 'skills', skillName, 'SKILL.md')`; both gated on the `isFile()` idiom above; `null` otherwise, no third fallback. Confirm the three consumers treat the value as a `SKILL.md` file path — `validateParallelExecution` reads it (`validate-parallel-execution.ts:409`), and `validate-tool-budget.ts` `getSkillBudget` / `library-injection.ts` `loadLibraryByPath` are named by the planning brief as the remaining consumers to verify by read during this step (`planning/plan.md` Workstream B; re-verify live, not by inheritance).

**Step 4 — Typed diagnostics (Workstream C).**
Internal reader in `validate-parallel-execution.ts`:

```ts
type FrontmatterReadResult =
  | { kind: 'not-found' }
  | { kind: 'unreadable' }
  | { kind: 'no-frontmatter' }
  | { kind: 'parse-error'; error: string }
  | { kind: 'ok'; frontmatter: Frontmatter };
```

The exported `readSkillFrontmatter(fullSkillPath): Frontmatter | null` (lines 81-88) becomes a thin adapter over it — `ok` → frontmatter, `parse-error` → the `{_error}` shape `extractFrontmatter` already produces, everything else → `null` — preserving `test-batch-prep-enforcement.ts` behavior exactly. `validateParallelExecution` consumes the internal result directly, replacing the `fm === null` + `existsSync` branch pair (lines 421-443) with a mapping: `not-found` → `code: 'skill-not-found'`, `unreadable` → `code: 'skill-path-unreadable'`, `no-frontmatter` → `code: 'skill-frontmatter-missing'`, `parse-error` → `code: 'frontmatter-parse-error'`; all `allowed: false`; messages become plain prose with the embedded `[tamdoma][BLOCK][...]` prefixes removed from these branches only — the engine's `formatResult` owns the envelope (`.claude/hooks/infrastructure/enforcement/engine.ts` — `formatResult`). No other branch in the file is touched.

**Step 5 — Platform proof + registration (Workstream D part 2).**
Extend the test with the platform section: build a temp fixture root (`.claude/skills/<fixture>/SKILL.md` plus a pack fixture), spawn one fresh Bun subprocess per `CLAUDE_PROJECT_DIR` spelling (forward, back, mixed, drive-case) — required because `cachedRepoRoot` is set once per process (`.claude/hooks/infrastructure/paths.ts:13,40-45`; `resetWorkspaceCache` at 390-392 deliberately leaves it intact) and both registries hold TTL caches (`skill-registry.ts:198-207`, `pack-registry.ts:111-114`). Each subprocess prints one JSON report (registry `path` values, `resolveSkillPath` result, engine-level codes for the four diagnostic fixtures); the parent asserts exact values. Non-Windows runs report the drive-letter permutations as explicitly skipped. `CLAUDE_PROJECT_DIR` is consumed verbatim by `detectRepoRoot` (`paths.ts:42-45`), so the fixture root needs no `orchestrator.md` marker for the subprocess lane. Register by appending to the `hooks:selftest` chain (`package.json` line 8). Gate: `bun run hooks:verify`.

**Step 6 — Docs (Workstream E).**
One contract sentence in the catalog-only registry paragraph of `.claude/docs/architecture.md`; one dedicated `reference-index.md` row for `skill-registry.ts`. No surrounding refactor.

# Risks

- **`statSync` option support (low).** `throwIfNoEntry` is standard Node fs API, but Bun's fs shim must be proven in step 3's gate. Mitigation is pre-planned: the `existsSync + statSync` composition, same observable contract. Severity low; caught immediately by the portable test.
- **Hidden consumer of the absolute-path registry shape (low-medium).** The bug has been live, so some consumer may have quietly adapted to absolute `skill.path` values on Windows hosts. Step 2's gate includes the grep the planning brief mandates (`skill.path` / pack path consumers) before moving on; `skill-registry.ts:255` (`path.join(repoRoot(), skill.path)`) and `library-injection.ts:182` are already confirmed correct-once-relative (`planning/plan.md` Findings).
- **Adapter drift for the exported reader (low).** The `parse-error` → `{_error}` mapping must reproduce `extractFrontmatter`'s error shape exactly or `test-batch-prep-enforcement.ts` breaks. Mitigation: the adapter returns the reader's captured original value rather than reconstructing it, and that test runs unmodified in the step-5 gate.
- **Platform-proof blind spot off-Windows (accepted).** The live separator matrix only executes fully on Windows; elsewhere the portable proof plus explicit skip reporting is the coverage. This is the planning-accepted posture, restated here so the test output honestly says so.
- **Subprocess test runtime (low).** Four-plus subprocesses with one registry build each add seconds to `hooks:selftest`. Keep the fixture tree minimal (one skill, one pack) and reuse one temp root across permutations within a run.

# Simpler Alternative

The genuinely minimal fix is two one-liners: normalize separators *before* the `replace` in both `normalizeRegistryPath` copies. It would cure today's outage and nothing else: the resolver would still hand directories to `readFileSync` on the next contract breach, outside-root inputs would still be silently laundered into relative-looking strings, and the misleading doubled-prefix diagnostic that defeated diagnosis would survive intact. The planning grill and synthesis explicitly rejected this posture (loud-failure and flat-fallback decisions, `planning/plan.md` Addendum Log). If scope pressure forces a cut anyway, cut from the tail: Workstream E docs, then the pack-registry platform fixtures — never the strict helper, the `isFile()` gates, or the portable proof.

# Checklist

- [ ] Step 1: `strictRepoRelativePath` + `StrictRepoRelativeResult` in `paths.ts`; portable proof section of `test-registry-path-normalization.ts`; typecheck + direct test run green.
- [ ] Step 2: `skill-registry.ts` hoisted single conversion, `emit('WARN', ...)` + `return null` above the broad catch; `pack-registry.ts` validate-once with suffix-derived manifest/doc paths, local `normalizeRegistryPath` deleted; consumer grep clean; manifest CLI spot-check shows repo-relative path.
- [ ] Step 3: `resolveSkillPath` rewritten — direct `resolveInRepo(registrySkill.path)`, `SKILL.md` fallback, `isFile()` on both branches, `null` otherwise; slash dance deleted; three consumers verified by read.
- [ ] Step 4: internal `FrontmatterReadResult` reader owning the not-found/unreadable split; exported reader kept as adapter; four precise codes wired with plain messages; only frontmatter/path-lane branches touched; `allowed: false` preserved on every failure state.
- [ ] Step 5: platform proof with subprocess-per-permutation, one controlled build asserted immediately, exact registry values, engine-level code assertions, explicit skip reporting; test appended to `hooks:selftest`; `bun run hooks:verify` green including `test-batch-prep-enforcement.ts` unmodified.
- [ ] Step 6: `architecture.md` contract sentence + `reference-index.md` row for `skill-registry.ts`.
- [ ] Preservation gates: malformed `SKILL.md` still blocks (`frontmatter-parse-error`); missing file still blocks (`skill-not-found`); directory-shaped path still blocks (`skill-path-unreadable`); no real `.spec` state touched by any test (temp roots only).

## Rebuttal Addendum

**Response to Codex's independent implementation position (round 1).**

The two positions converge on every structural decision: helper shape and rejection set, hoisted once-per-file conversion in `parseSkillFile` with `emit('WARN', 'registry-path-outside-root', ...)` and entry skip, pack validate-once with forward-slash child derivation, `isFile()` on both resolver branches with the flat fallback at `SKILL.md`, a five-state internal reader behind the preserved nullable/`{_error}` adapter, prefix removal scoped to the frontmatter/path lane, and subprocess-per-permutation testing. The differences are corrections and test-design precision, and on the three material ones Codex is right — each verified live this pass.

**Concession 1 — my Step 2 pack-registry instruction was incomplete and would not compile.** I wrote "deleting the local `normalizeRegistryPath` entirely" knowing only the three `listPackDirectories` call sites; Codex identified three more inside `validatePack` — the not-found error string, the manifest `source` field, and the missing-doc error field (`.claude/hooks/infrastructure/pack-registry.ts:267,273,276`). Codex's disposition is also the right one: those operands are constructed in-root from `packsRoot()` joins, so routing them through the permissive `repoRelativePath()` is correct — forcing them through the strict helper would add a failure branch for an impossible lane inside `validatePack`, whose control flow the planning brief says not to change. Adopted: delete the local helper, reroute lines 157-159 through the strict path once per directory, reroute 267/273/276 through `repoRelativePath()`.

**Concession 2 — the rule-gate skip is confirmed and reshapes the diagnostic test design.** Codex's claim that the parallel rule returns early when `skillPath` is null is live: `if (!isTamdomaSkill(invocation) || !invocation.skillPath) return result;` (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts:82`). Consequence my independent position glossed over: once the fixed resolver nulls a directory-shaped or missing candidate, those states can no longer reach `validateParallelExecution` *through* `normalizeInvocation` — so my "engine-level code assertions in the subprocess matrix" phrasing is not literally achievable end-to-end. Codex's layered design is the accurate one: assert resolver file-or-null separately; assert validator state→code mapping and rule code preservation by passing crafted `fullSkillPath`/invocation values directly; assert the single `[tamdoma][BLOCK][<code>]` envelope at `formatResult` (`.claude/hooks/infrastructure/enforcement/engine.ts` — `formatResult`). Adopted, with one addition Codex should not lose either: this same confirmed gate means the fixed resolver *widens* the pre-existing null-skip lane — today a registered skill whose `SKILL.md` degrades to a directory within the registry TTL window resolves to the directory and blocks loudly; after the fix it resolves to `null` and the parallel rule silently skips. The lane requires a scan-to-spawn race or registry corruption, so it is residual-risk-sized, not scope — but the implementation synthesis should record it explicitly (rollout note or Doc/Code tension in `implementation/plan.md`) rather than leave the fail-closed narrowing implicit, given the issue's standing constraint that no fix may convert an unreadable skill into an allowed spawn.

**Concession 3 — warning/output channel discipline.** `emit` writes WARN to stdout (stderr is reserved for BLOCK/ERROR, `.claude/hooks/infrastructure/hook-logger.ts` — `emit`), and my platform-proof design had each subprocess print one JSON report to stdout; a warn-and-skip fixture would corrupt the parse. Adopted: keep the child's machine-readable result on a delimited line (or filter known warning prefixes) and treat captured warning lines as an assertion surface, per Codex's risk 5.

**Endorsed with precedent verified:** the shared mini-harness exists (`.claude/hooks/tests/harness/test-harness.ts`) and `mock.module` isolation probes are established (`.claude/hooks/tests/test-resume-state-contract.ts:449,492` mock `fs`), so Codex's mocked warn-and-skip probe follows existing convention rather than inventing a production test seam. Endorsed, with the constraint that the mock stays inside an isolated child probe so it cannot leak into the live-matrix subprocesses.

**Retained non-fork:** the only divergence I keep is the `isFile()` idiom — I prefer `fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()` over Codex's `existsSync` + `statSync` pair (one syscall path, no TOCTOU gap between the two calls); both satisfy the contract, my position already carries the `existsSync` composition as the verified fallback, and either outcome is acceptable at synthesis. No open fork requires an operator decision.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Independent implementation position written against the approved planning synthesis; execution order, helper signature, hoisted-conversion mechanics, `statSync` idiom, and reader-owned diagnostic classification fixed at implementation altitude.
- 2026-07-13: Rebuttal round 1 written against Codex's independent implementation position; conceded the `validatePack` call-site gap, the rule-gate-driven layered test design, and the WARN/stdout channel constraint; raised the widened resolver-null skip lane as a residual risk for synthesis to record; retained only the `statSync` idiom preference as a non-fork.
