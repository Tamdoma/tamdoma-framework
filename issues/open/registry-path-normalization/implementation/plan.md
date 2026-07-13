# Implementation Brief

## Inherited Intent Snapshot

Requested change: Fix the separator-mismatch path bug in framework hook infrastructure that makes the skill registry store absolute paths on Windows, cascading into a false-positive `frontmatter-error` PreToolUse block on every canonical skill spawn.
Execution outcome sought: Registry entries carry repo-relative `SKILL.md` paths under every `CLAUDE_PROJECT_DIR` separator spelling; `resolveSkillPath` returns only regular `SKILL.md` files; fail-closed diagnostics name their true failure domain through the enforcement `code` channel; a registered regression test proves it stays that way.
Why this implementation matters now: On the current host (forward-slash `CLAUDE_PROJECT_DIR` on Windows), every registered skill is unspawnable through the only permitted execution lane — a total outage — and the masking behavior defeats diagnosis.
Constraints and exclusions: Enforcement stays fail-closed (no fix may convert a genuinely unreadable/unparseable skill into an allowed spawn); catalog-only registry model and the exported `readSkillFrontmatter` signature stay stable; no consumer-side workarounds; no production cache-invalidation work; tests use temp roots only, never real `.spec` state; the `.spec`-mutating test-suite hazard is a separate issue.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Operator approves this synthesis; issue transitions to `I-ready`; `implement-issue` executes the ordered steps below.

## Implementation Scope

- `.claude/hooks/infrastructure/paths.ts` — one exported strict conversion helper plus its discriminated result type; nothing else changes.
- `.claude/hooks/infrastructure/skill-registry.ts` — hoisted single strict conversion in `parseSkillFile`, warn-and-skip lane, local `normalizeRegistryPath` deleted.
- `.claude/hooks/infrastructure/pack-registry.ts` — strict validation once per candidate in `listPackDirectories`, forward-slash child derivation, `validatePack` call sites rerouted to permissive `repoRelativePath()`, local `normalizeRegistryPath` deleted.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `resolveSkillPath` rewritten: file-shape gate on both branches, flat fallback at `SKILL.md`, slash dance removed.
- `.claude/hooks/validation/validate-parallel-execution.ts` — internal discriminated frontmatter reader, exported adapter preserved, four precise codes, embedded prefixes removed from the touched frontmatter/path lane only.
- `.claude/hooks/tests/test-registry-path-normalization.ts` — new layered regression test registered in `hooks:selftest` (`package.json`).
- `.claude/docs/architecture.md` and `.claude/docs/reference-index.md` — the two scoped doc edits.

## Non-Goals

- No change to `repoRelativePath()` semantics or any of its existing callers; the strict helper is a companion.
- No change to `validatePack()` control flow or error semantics; its three path renderings only switch relativization primitive.
- No weakening of the parallel rule's null-`skillPath` gate (`rules/parallel-execution.ts:82`) — do not weaken the rule gate merely to make one combined test pass.
- No file-wide message reformat in `validate-parallel-execution.ts`; embedded prefixes outside the frontmatter/path lane stay recorded Doc/Code tension.
- No production cache-reset API for `cachedRepoRoot`; test isolation uses fresh subprocesses instead.
- No production dependency-injection or test seam; the warn-and-skip probe uses an isolated `mock.module` child, matching existing convention.
- No new class, service, cache API, or filesystem abstraction.

## Deliverables

1. `strictRepoRelativePath(inputPath): StrictRepoRelativeResult` in `paths.ts` — pure, non-throwing, discriminated: `{ ok: true; relativePath }` (delegating to `repoRelativePath`) or `{ ok: false; normalizedInput; normalizedRoot }`; containment decided pre-strip on normalized absolute operands; rejects exact root, sibling prefixes, other drives, outside POSIX-absolute, outside UNC.
2. Both registries consuming it once per scanned entry with `emit('WARN', 'registry-path-outside-root', <message>, { path, repo_root, computed })` and entry skip on failure; both local `normalizeRegistryPath` helpers deleted; `validatePack`'s three trusted call sites rerouted through `repoRelativePath()`.
3. `resolveSkillPath` returning only regular `SKILL.md` files: registry branch `resolveInRepo(registrySkill.path)` directly, flat fallback `resolveInRepo('.claude', 'skills', skillName, 'SKILL.md')`, both gated on `fs.statSync(candidate, { throwIfNoEntry: false })?.isFile() === true`, `null` otherwise, no third fallback.
4. Internal `FrontmatterReadResult` reader in `validate-parallel-execution.ts` (`not-found` / `unreadable` with caught error detail / `no-frontmatter` / `parse-error` carrying the original `{ _error }` value / `ok`); exported `readSkillFrontmatter` preserved as a thin adapter; validator maps states to `skill-not-found`, `skill-path-unreadable`, `skill-frontmatter-missing`, `frontmatter-parse-error` with plain unprefixed messages, all `allowed: false`.
5. `test-registry-path-normalization.ts`: portable containment proof (all platforms), live Windows separator matrix (subprocess-per-permutation), registry/pack exact-path assertions, resolver file-or-null assertions, isolated mocked warn-and-skip probe, adapter compatibility, layered code-propagation and single-envelope assertions; registered in `hooks:selftest`.
6. Contract sentence in `architecture.md`'s catalog-only registry paragraph plus a dedicated `reference-index.md` row for `skill-registry.ts`.

## Risks

- **Bun `statSync` option support (low).** `throwIfNoEntry` is standard Node fs API; Step 3's gate runs the resolver tests on Bun immediately. A failure there is a defect fixed on the spot (the `existsSync + statSync` composition has the same observable contract), not a planned fork.
- **Hidden consumer of the absolute-path registry shape (low-medium).** Step 2's gate includes the consumer grep (`skill.path` / pack path consumers); `skill-registry.ts` `readSkillFrontmatter(skillName)` (joins `repoRoot()` with `skill.path`) and `library-injection.ts` are already confirmed correct-once-relative.
- **Adapter drift for the exported reader (low).** The adapter returns the reader's captured original values (`ok` → frontmatter, `parse-error` → the original `{ _error }` object, everything else → `null`) rather than reconstructing them; `test-batch-prep-enforcement.ts` runs unmodified in the Step 5 gate.
- **Reintroducing backslashes in pack child paths (low).** Derive `manifestPath`/`docPath` as forward-slash string suffixes of the accepted relative directory (`${relDir}/pack.yaml`, `${relDir}/pack.md`), never native `path.join`; the `fs.existsSync` presence probes keep using absolute joined values.
- **Warning output corrupting machine-readable child output (low).** `emit('WARN', ...)` writes to stdout; subprocess reports keep the JSON result on a delimited line (or filter known warning prefixes) and treat captured warning lines as an assertion surface.
- **False end-to-end diagnostic test (design constraint, not residual).** After the fix, resolver rejection produces `null` and the parallel rule skips null paths, so directory/missing states cannot reach the validator through `normalizeInvocation`. Diagnostics are proven in layers (see Ordered Execution Structure, Step 5); do not describe the composition as end-to-end.
- **Widened resolver-null skip lane (accepted residual — see Rollout Notes).**
- **Subprocess test runtime (low).** Minimal fixture tree (one skill, one pack), one registry build per child, diagnostic fixtures not repeated per permutation.
- **Platform blind spot off-Windows (accepted).** The live separator matrix is skipped entirely on non-Windows hosts (backslash/mixed spellings are not native filesystem paths there) and reported as skipped; the portable synthetic proof runs everywhere.

## Ordered Execution Structure

Order rationale: the helper is the dependency root; registries, resolver, and diagnostics are independent once it lands; the platform proof only proves the fix if the production edits precede it. Gate after every step.

**Step 1 — Strict helper + portable proof.**
Add to `paths.ts` beside `repoRelativePath`:

```ts
export type StrictRepoRelativeResult =
  | { ok: true; relativePath: string }
  | { ok: false; normalizedInput: string; normalizedRoot: string };

export function strictRepoRelativePath(inputPath: string): StrictRepoRelativeResult
```

Body: normalize both operands with the existing `normalizePath`; reject exact-root input (case-insensitive equality); accept only `normalizedInput.toLowerCase().startsWith(normalizedRoot.toLowerCase() + '/')` (segment boundary via the appended `/`); on acceptance return `{ ok: true, relativePath: repoRelativePath(inputPath) }`. Containment is decided on normalized absolute operands *before* any prefix strip, using normalized string comparison rather than `path.relative`, so the portable test layer can evaluate Windows drive and UNC spellings on any host. No existing caller changes.
Create `.claude/hooks/tests/test-registry-path-normalization.ts` with the portable proof section: synthetic Windows, POSIX, UNC, drive-letter-case, sibling-prefix (`C:/repo` vs `C:/repository`), and exact-root strings; runs on all platforms, no filesystem.
Gate: `bun run hooks:typecheck` + direct test run green.

**Step 2 — Registry consumption.**
`skill-registry.ts`: delete the local `normalizeRegistryPath`; in `parseSkillFile`, hoist one strict conversion before the two entry-building return sites (fallback and main object literals); on failure `emit('WARN', 'registry-path-outside-root', <message>, { path, repo_root, computed })` and `return null` as an explicit branch above the broad `try/catch` — the failure is signaled by the discriminated result, never a throw the catch could swallow; on success reuse the single relative string in both literals. Import `emit` from `hook-logger.ts` (cycle-safe: only an erased `import type` at runtime).
`pack-registry.ts`: delete the local `normalizeRegistryPath`; in `listPackDirectories`, strict-convert `directoryPath` once per candidate, warn once and `continue` on failure, derive `manifestPath`/`docPath` as forward-slash suffixes of the accepted relative directory; reroute the three trusted `validatePack` call sites (not-found message, manifest `source`, missing-doc field) through the permissive `repoRelativePath()` — those operands are constructed in-root from `packsRoot()` joins, and `validatePack` control flow does not change.
Gate: typecheck + `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` shows a repo-relative `path`; consumer grep (`skill.path` / pack path fields) clean.

**Step 3 — Resolver file-shape.**
Rewrite `resolveSkillPath` in `enforcement/normalize.ts`: registry branch `resolveInRepo(registrySkill.path)` directly (deleting the prefix-`/`-then-`slice(1)` dance); flat fallback `resolveInRepo('.claude', 'skills', skillName, 'SKILL.md')`; both branches gated on `fs.statSync(candidate, { throwIfNoEntry: false })?.isFile() === true`; `null` when neither qualifies, no third fallback. Verify by read that all three consumers treat the value as a `SKILL.md` file path (`validateParallelExecution`, `validate-tool-budget.ts` `getSkillBudget`, `library-injection.ts` `loadLibraryByPath`).
Gate: typecheck + resolver assertions in the new test run green on Bun (this is where the `statSync` option is proven).

**Step 4 — Typed diagnostics.**
In `validate-parallel-execution.ts`, add the internal reader:

```ts
type FrontmatterReadResult =
  | { kind: 'not-found' }
  | { kind: 'unreadable'; error: string }
  | { kind: 'no-frontmatter' }
  | { kind: 'parse-error'; frontmatter: Frontmatter }
  | { kind: 'ok'; frontmatter: Frontmatter };
```

The reader owns classification: keep the catch tightly around `readFileSync`; on throw, check existence once and return `not-found` or `unreadable` (carrying the caught error message); `parse-error` carries the original `{ _error }` frontmatter value from `extractFrontmatter`. The exported `readSkillFrontmatter(fullSkillPath): Frontmatter | null` becomes a thin adapter — `ok` → frontmatter, `parse-error` → the captured `{ _error }` object, everything else → `null` — preserving `test-batch-prep-enforcement.ts` behavior exactly. `validateParallelExecution` consumes the internal result directly, replacing the `fm === null` + `existsSync` branch pair with a pure state→code mapping: `not-found` → `skill-not-found`, `unreadable` → `skill-path-unreadable`, `no-frontmatter` → `skill-frontmatter-missing`, `parse-error` → `frontmatter-parse-error`; all `allowed: false`; messages become plain prose with embedded `[tamdoma][BLOCK][...]` prefixes removed from these branches only. No rule change needed: `runParallelCheck` already prefers `parallelCheck.code ?? 'parallel-required'`; `formatResult` in `enforcement/engine.ts` owns the sole envelope.
Gate: typecheck + `test-batch-prep-enforcement.ts` green unmodified.

**Step 5 — Layered proof + platform matrix + registration.**
Extend the test file:

- *Layered diagnostics (run once, parent process or one isolated child — not repeated per separator permutation):* direct adapter compatibility; internal-state→code mapping and rule-level code preservation asserted by passing crafted concrete `fullSkillPath`/invocation values (a directory path, a missing path, a no-frontmatter file, a malformed-YAML file) directly at the validator/rule boundaries; the rule result passed through `formatResult` asserting exactly one `[tamdoma][BLOCK][<code>]` prefix — proving the doubled `[parallel-required] [frontmatter-error]` composition is gone while every state still fails closed. Resolver file-or-null behavior is asserted separately; a valid canonical `Agent`/`Task` normalization produces a regular `SKILL.md` path.
- *Platform matrix (Windows only; skipped entirely and reported as skipped elsewhere):* one temp fixture root (one skill `SKILL.md`, one pack), one fresh Bun subprocess per `CLAUDE_PROJECT_DIR` spelling (forward, back, mixed, drive-case) — required because `cachedRepoRoot` is set once per process and both registries hold TTL caches; each child sets the env var before importing hook modules, builds each registry once, and prints one delimited JSON report (registry `path` values, pack paths, `resolveSkillPath` result); the parent asserts exact repo-relative values.
- *Warn-and-skip probe:* one isolated child using Bun `mock.module` to force the strict helper to failure before importing each registry; capture stdout, assert one structured `registry-path-outside-root` warning and the entry's absence; also pin that valid relative paths are never flagged. The mock stays inside this isolated child so it cannot leak into the live-matrix subprocesses.

Register the test by appending to the `hooks:selftest` chain in `package.json`.
Gate: `bun run hooks:verify` green.

**Step 6 — Docs.**
One contract sentence (registry `path` values are repo-relative `SKILL.md` paths) in the catalog-only registry paragraph of `.claude/docs/architecture.md`; one dedicated `reference-index.md` row for `.claude/hooks/infrastructure/skill-registry.ts`. No surrounding refactor.
Gate: `git --no-pager diff` inspection — no changes outside the named surfaces; `git diff --check` clean.

## Review Addendum

Pending — populated by check-issue.

## Regression Checklist

- [ ] Malformed `SKILL.md` still blocks with `frontmatter-parse-error`.
- [ ] Missing `SKILL.md` still blocks with `skill-not-found` (asserted at the validator boundary with a crafted path).
- [ ] Directory-shaped path still blocks with `skill-path-unreadable` (asserted at the validator boundary with a crafted path).
- [ ] Readable content without frontmatter blocks with `skill-frontmatter-missing`.
- [ ] Every failure state stays `allowed: false`; the ordinary parallel policy flow after valid frontmatter is unchanged.
- [ ] `test-batch-prep-enforcement.ts` passes unmodified (exported reader contract stable).
- [ ] The parallel rule's null-`skillPath` gate is unchanged.
- [ ] `validatePack()` behavior unchanged for trusted constructed paths (three call sites render identical relative strings).
- [ ] Non-frontmatter message branches in `validate-parallel-execution.ts` untouched (mixed-mode, missing-infrastructure, mandate, parallel-policy).
- [ ] No real `.spec` state touched by any test (temp roots only).
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Manual spot-check: registry manifest CLI under forward-slash `CLAUDE_PROJECT_DIR` emits `.claude/skills/<skill>/SKILL.md`.

## Rollout Notes

- **Accepted residual risk — widened resolver-null skip lane.** The parallel rule intentionally skips validation when `invocation.skillPath` is null (`rules/parallel-execution.ts:82`). Today a registered skill whose `SKILL.md` degrades to a directory within the registry TTL window resolves to the directory and blocks loudly (as the misreported `frontmatter-error`); after the fix it resolves to `null` and the parallel rule silently skips. The lane requires a scan-to-spawn race or registry corruption, so it is residual-risk-sized, not scope. Recorded here explicitly because the issue's standing constraint is that no fix may convert an unreadable skill into an allowed spawn: this narrowing is of the *loud-misreport* lane, not of any correctly-diagnosed block, and closing the rule's null-skip gate is out of scope for this issue.
- The fix ships in one bounded patch; no migration, no data backfill. Long-lived hook processes pick up corrected registry values within the 5-second TTL; `cachedRepoRoot` is per-process and unaffected by the patch.
- If scope pressure forces a cut, cut from the tail: Step 6 docs, then pack platform fixtures — never the strict helper, the `isFile()` gates, or the portable proof.

## Done Means

On a Windows checkout with a forward-slash `CLAUDE_PROJECT_DIR`, a canonical spawn of any registered skill passes frontmatter validation and reaches the normal gate sequence; the registry never stores an absolute path silently; enforcement diagnostics name the true failure domain in the `code` channel rendered exactly once; and `hooks:verify` includes a registered test proving all of it in portable and platform layers.

## Grounding Anchors

- `.claude/hooks/infrastructure/paths.ts` - `normalizePath`, `repoRelativePath` (permissive leading-slash strip), `cachedRepoRoot`/`resetWorkspaceCache` (test-isolation constraint), placement site for the strict helper.
- `.claude/hooks/infrastructure/skill-registry.ts` - `parseSkillFile` broad try/catch with two `normalizeRegistryPath` call sites (lines 135/156), local helper at 163-166, TTL cache, manifest CLI.
- `.claude/hooks/infrastructure/pack-registry.ts` - local helper at 132-135; call sites in `listPackDirectories` (157-159) and `validatePack` (267/273/276); TTL cache.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - `resolveSkillPath` slash dance and existsSync-only branches; `normalizeInvocation`.
- `.claude/hooks/validation/validate-parallel-execution.ts` - exported `readSkillFrontmatter` (81-88), fail-closed branch pair (421-443) with embedded prefixes, `ParallelValidationResult.code`.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `rule.run` null-skillPath early return (line 82); `runParallelCheck` code preference (line 60).
- `.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`, single-envelope owner.
- `.claude/hooks/infrastructure/hook-logger.ts` - `emit` signature; WARN→stdout channel; cycle-safe import.
- `.claude/hooks/tests/harness/test-harness.ts` - shared mini-harness for the new test.
- `.claude/hooks/tests/test-resume-state-contract.ts` - `mock.module` isolation-probe precedent (lines 449, 492) and child-process convention.
- `.claude/hooks/tests/test-content-path-matching.ts` - temp-root `CLAUDE_PROJECT_DIR` convention.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts` - direct consumer pinning the exported reader adapter contract.
- `package.json` - `hooks:selftest` chain (registration point) and `hooks:verify`.
- `.claude/docs/architecture.md`, `.claude/docs/reference-index.md` - Step 6 doc surfaces.

## Doc/Code Tensions

- Inherited (planning): `architecture.md` implies but never states the repo-relative registry path contract — repaired by Step 6.
- Inherited (planning): the fail-closed block text claims a parse-domain fault for what can be a resolution-domain fault (`validate-parallel-execution.ts:427`) — repaired by Step 4.
- Inherited (planning, deferred): `validate-parallel-execution.ts` embeds protocol prefixes in many non-frontmatter branches; only the frontmatter/path lane is repaired here.
- Inherited (planning): `reference-index.md` has no dedicated `skill-registry.ts` row — repaired by Step 6.
- New (implementation): the planning brief's Workstream D wording "assert engine-level codes for the diagnostic split" reads as an end-to-end normalization-to-engine proof, but the live rule gate (`rules/parallel-execution.ts:82`) skips null skill paths, and the fixed resolver nulls exactly the directory/missing states in question — so those codes are provably reachable only via crafted paths at the validator/rule boundaries plus a `formatResult` envelope assertion. The layered design in Step 5 satisfies the planning acceptance criterion's substance (codes asserted via the enforcement result, doubled prefix impossible) without weakening the rule gate.

## Addendum Log

- 2026-07-13: Scaffold created at issue import; content pending planning approval.
- 2026-07-13: Implementation synthesis written from both consultant positions plus one rebuttal round each. All structural decisions converged; adopted Codex's `validatePack` call-site rerouting, layered diagnostic test design, per-permutation fixture economy, whole-matrix non-Windows skip, and error-carrying reader union; adopted Claude's hoisted-conversion mechanics, subprocess/cache constraints, and widened-null-lane residual-risk record; settled the sole non-fork on the `statSync(..., { throwIfNoEntry: false })` idiom committed without a planned fallback.
