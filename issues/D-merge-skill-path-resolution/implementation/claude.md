# Position

The planning forks are settled and inherited (`planning/plan.md` `## Decision`): A3 (extend `paths.ts`), genuine-absolute-first marker-gated Fork B, predicate-bound two-ring Fork C, extend `run-fixtures.ts` for Fork D. I am not re-opening any of them. My implementation position is about *how the code lands* — the resolver's exact shape, the conversion mechanics at each site, and the two correctness landmines that a faithful reading of the live code exposes but the planning brief states only at the contract level.

The execution crux is that "genuine-absolute-first, marker-gated leading slash" (Fork B) is not free-floating logic — it has to be expressed against `path`'s actual cross-platform behavior, and the obvious expression is wrong on Windows. Two live facts decide the implementation:

1. **`path.isAbsolute('/.spec/...')` returns `true` on Windows.** So the classifier cannot use `path.isAbsolute` to decide "genuine absolute vs leading-slash repo-relative" — on Windows it would mark the canonical orchestrator form as a genuine absolute, skip the marker branch, pass it through unchanged, and the crash the issue exists to fix would persist on exactly the platform the seed names. The classifier must operate on the separator-normalized string with explicit drive/UNC tests, not `path.isAbsolute`.

2. **`repoRelativePath()` (`paths.ts:342-357`) strips both a detected repo-root prefix and all leading slashes (`/^\/+/`).** Composing it unconditionally onto a foreign absolute (`/etc/passwd`) yields `etc/passwd`, which `resolveInRepo` then re-roots to `<repo>/etc/passwd` — silent corruption, not a crash. This is *why* the planning decision's branch order is load-bearing and not stylistic: genuine-absolute must be detected and returned **before** `repoRelativePath` is ever reached.

Everything else — the three-field conversion, the audit, the fixture — is mechanical once the resolver is correct. The resolver is also already pure by construction: `repoRelativePath` and `resolveInRepo` reach only `repoRoot()`/`detectRepoRoot()` (env var or marker walk-up), never `activeWorkspace()` (which reads `state.md`). So the Fork A purity guardrail is satisfied by the chosen composition with no extra guarding needed — it just has to be *verified not to regress*, not engineered in.

# Recommended Direction

**Workstream 1 — the resolver, in `paths.ts`, classifying on the normalized string.**
Add one exported function (working name `resolveRepoRelativeInput(inputPath: string): string`; the name is nominal, the contract is "repo-relative-or-absolute path-field in → absolute on-disk path out"). Place it next to `repoRelativePath`/`resolveInRepo` with a JSDoc block matching the file's existing style. Add a single module-level marker constant beside `CONTENT_PATHS` (`paths.ts:296`):

```ts
const REPO_ROOT_MARKERS = new Set(['.spec', '.claude', '.temp']);
```

Branch order, expressed against `normalizePath()` output (which converts `\`→`/`, trims, de-quotes) so classification is platform-independent:

```ts
export function resolveRepoRelativeInput(inputPath: string): string {
  const normalized = normalizePath(inputPath);
  // 1a. Windows drive / UNC -> genuine absolute, pass through.
  if (/^[A-Za-z]:\//.test(normalized) || normalized.startsWith('//')) {
    return path.resolve(normalized);
  }
  // 1b. POSIX leading-slash -> marker disambiguates repo-relative from genuine absolute.
  if (normalized.startsWith('/')) {
    const firstSegment = normalized.replace(/^\/+/, '').split('/')[0];
    if (REPO_ROOT_MARKERS.has(firstSegment)) {
      return resolveInRepo(repoRelativePath(normalized)); // strip + re-root
    }
    return path.resolve(normalized); // genuine POSIX absolute / absolute-under-repo-root -> unchanged
  }
  // 2. Bare relative -> re-root unconditionally (handoff contract: every bare field is repo-relative).
  return resolveInRepo(repoRelativePath(normalized));
}
```

Note the absolute-under-repo-root case (`/home/user/repo/.spec/...` on POSIX, `C:\...\repo\.spec\...` on Windows) is handled correctly *without* a dedicated branch: on Windows it matches 1a; on POSIX its first segment is not a marker, so it falls to the `path.resolve` pass-through and returns itself. The marker check does real work in exactly one place — the POSIX leading-slash ambiguity (`/.spec/...` repo-relative vs `/etc/...` genuine), per the inherited Fork B decision.

**Workstream 2 — convert the three fields in `content-quality-core.ts`, import three-up.**
Import by relative path `../../../hooks/infrastructure/paths` (mirrors the existing `../../_shared/libraries/...` import at `content-quality-core.ts:3`; standalone Bun workers may import shared module surfaces — no skill-shape contract forbids it (`.claude/workflow/skill-shape-contract.md`)).

- `resolveContentRoot` (`:51-56`): keep the four-source funnel and the empty-funnel `INVALID_HANDOFF` throw exactly where they are, then resolve, then `existsSync`/`statSync`. Halt ordering is preserved (empty → `INVALID_HANDOFF`; resolved-but-absent → `MISSING_INPUT`):
  ```ts
  const rawRoot = handoff.inputs.content_root ?? handoff.inputs.output_path
    ?? handoff.outputs.deliverable_dir ?? handoff.outputs.content_root;
  if (!rawRoot) throw new ValidatorHalt('INVALID_HANDOFF', 'Missing content root');
  const root = resolveRepoRelativeInput(rawRoot);
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new ValidatorHalt('MISSING_INPUT', `Content root not found: ${root}`);
  return root;
  ```
- `proper_noun_evidence_path`: normalize inside `resolveProperNounEvidencePath` (`:99-102`) before returning, so `buildProperNounAllowlist` (`:66`) receives the resolved path.
- `unit_specs_path`: normalize **once** into a local in `runContentQuality` and pass that same value to both `buildSpecIndex` (`:67`) and `validateContentDepth` (`:72`) — the field is read twice today; a single local prevents double-normalization and drift.

Confirm the resolved-root consumers are untouched and still correct: `resolveReportDir`'s regex (`:93`) is `^(.*?\.spec\/workspaces\/...)` — the `.*?` absorbs the new absolute `<repo>/` prefix, so an absolute root still matches; `reportScope` (`:199`) and `walkMarkdown` are likewise prefix-agnostic. These consume the resolved root and are not offenders.

**Workstream 1b — validator parity, then convert or document.**
Write the parity unit case first. The divergence is concrete: the validator strips one slash (`/^\//`), `repoRelativePath` strips all (`/^\/+/`) and additionally strips a repo-root prefix. On post-gate inputs (genuine absolutes already rejected by `validatePathSecurity`/`validateOutputPathPolicy`, per `.claude/docs/validation.md`), the repo-root-prefix strip never fires and single-leading-slash canonical inputs strip identically — so parity should hold and the only real risk is multi-slash inputs. The unit case must enumerate representative post-gate values and assert `resolveRepoRelativeInput(v) === resolveInRepo(v.replace(/^\//, ''))`. If it holds, route the three sites (`validate-handoff-schema.ts:514`, `:549`, `:1005`), leaving every gate call ahead of the helper. If a multi-slash or prefix case breaks parity, defer the conversion and document the validator's one-slash strip as a security-gated exception — the helper still lands for the skill layer (the inherited Fork A guardrail).

**Workstream 3 — audit, predicate written first, interface-bound.**
Record the offender predicate as a header line in the audit artifact before scanning. Inner ring is the three fields above. Outer ring: enumerate `.claude/skills/*/scripts/**/*.ts`, but for each candidate read its parsed handoff/boundary interface and only flag fields that exist on that shape fed raw to the filesystem — never guessed names. Write the artifact to `issues/I-draft-skill-path-resolution/implementation/` listing converted offenders and inspected-and-cleared scripts (the latter resolve an already-absolute root).

**Workstream 4 — end-to-end canonical fixture via a sandboxed repo root.**
Add one `expect…` case to `run-fixtures.ts` that spawns `run-test-content-quality.ts` with `Bun.spawnSync(..., { env: { ...process.env, CLAUDE_PROJECT_DIR: <sandbox> } })`, where `<sandbox>` lives under `tempRoot`. Pre-create `<sandbox>/.spec/workspaces/website/deliverables/writing/pages/<project>/home.md` (clean content, no in-scope proper nouns so no evidence is required), write a handoff whose `content_root` is the **faithful canonical leading-slash form** `'/.spec/workspaces/website/deliverables/writing/pages/<project>'`, and assert exit 0 / `DONE pass`. Because `detectRepoRoot` honors `CLAUDE_PROJECT_DIR` first (`paths.ts:45`), the canonical path re-roots under the sandbox, all artifacts stay inside `tempRoot` (auto-wiped at `:321`), and the test never writes into the real repo `.spec`. Pre-fix, `existsSync('/.spec/...')` resolves to the filesystem/drive root → `MISSING_INPUT`, so the fixture would have caught the original crash. This is more faithful than re-rooting via a `.temp` marker (which tests the same branch but with a non-canonical first segment); the marker variant is the fallback if env injection is judged too heavy.

# Risks

- **Windows misclassification via `path.isAbsolute` (high, correctness-fatal).** The single most likely way to ship a fix that still crashes on the seed's platform. Mitigation: classify on the `normalizePath` string with explicit drive/UNC regex; unit-test the canonical leading-slash form on a Windows-style separator input and assert it re-roots, not passes through.
- **Foreign-absolute corruption from out-of-order branches (high).** Composing `repoRelativePath`+`resolveInRepo` before the genuine-absolute test turns `/etc/x` into `<repo>/etc/x` silently. Mitigation: genuine-absolute branch first; unit case for `/etc/...` asserting pass-through unchanged.
- **Fixture writing into the real repo `.spec` (medium).** A canonical `/.spec/...` fixture without a sandboxed root re-roots into the live tree and pollutes/halts on real state. Mitigation: `CLAUDE_PROJECT_DIR` sandbox under `tempRoot`.
- **Validator parity assumed not proven (medium).** Routing the three validator sites without the unit case risks a behavior change behind a security boundary. Mitigation: parity case is blocking; deferral path documented.
- **`unit_specs_path` double-normalization / `validateContentDepth` evidence drift (low).** Normalizing at both read sites independently could diverge or alter advisory evidence text. Mitigation: one local, reused; confirm `floor_fallback_reason` and evidence-path assertions in the existing content-depth fixtures stay green.
- **Audit balloon (low, already bounded by plan).** Mitigation: predicate header first; interface-bound enumeration; cleared list recorded.

# Simpler Alternative

Inline the composition (`resolveInRepo(repoRelativePath(value))` plus a local genuine-absolute guard) at each skill call site instead of adding a `paths.ts` export. Rejected: it spreads the Windows-trap classifier across every call site (each must re-implement drive/UNC detection correctly — multiplying the highest-severity risk), and it gives the Fork C audit no single import symbol to grep for. The inherited Fork A decision already chose the single exported entry; this position keeps it.

A smaller-scope variant — land the resolver and Workstream 2 only, defer the audit and fixture — is rejected because the inherited acceptance criteria require the cross-skill sweep and the proven-against-the-real-crash fixture. The one sanctioned deferral is Workstream 1b, and only when the parity case fails.

# Checklist

### Resolver (Workstream 1)
- [ ] Add `resolveRepoRelativeInput` to `paths.ts` beside `repoRelativePath`/`resolveInRepo`, JSDoc in file style.
- [ ] Add `REPO_ROOT_MARKERS` as one module-level `Set` beside `CONTENT_PATHS`; no scattered `.spec`/`.claude`/`.temp` literals.
- [ ] Classify on `normalizePath()` output with explicit drive (`/^[A-Za-z]:\//`) and UNC (`//`) tests — **never** `path.isAbsolute`.
- [ ] Branch order: genuine-absolute (drive/UNC, then non-marker POSIX leading-slash) pass-through → marker leading-slash strip+re-root → bare relative re-root.
- [ ] Unit-test every input form on both separators: canonical `/.spec/...` and `\.spec\...`, bare `.claude/...`, bare `.temp/...`, genuine `/etc/...` (pass-through), `C:\Windows\...`, UNC, absolute-under-repo-root (returns itself).
- [ ] Verify no transitive `activeWorkspace()`/`state.md` read enters worker runtime (resolver stays pure path math).

### Skill worker conversion (Workstream 2)
- [ ] Import `../../../hooks/infrastructure/paths` in `content-quality-core.ts`.
- [ ] `resolveContentRoot`: funnel → empty-throw → resolve → `existsSync`/`statSync`; halt ordering unchanged.
- [ ] Normalize `proper_noun_evidence_path` inside `resolveProperNounEvidencePath`.
- [ ] Normalize `unit_specs_path` once into a local; reuse at `buildSpecIndex` and `validateContentDepth`.
- [ ] Confirm `resolveReportDir`/`reportScope`/`quarantineRunDirectory`/`walkMarkdown` still operate correctly on the now-absolute root.
- [ ] `bun run test:content-quality` — all existing fixtures green (esp. `report-location`, content-depth evidence assertions, CLI exit cases).

### Validator parity (Workstream 1b, conditional)
- [ ] Parity unit case: `resolveRepoRelativeInput(v) === resolveInRepo(v.replace(/^\//, ''))` over representative post-gate inputs; demonstrate one-slash vs all-slash divergence is benign.
- [ ] If parity holds: route `:514`, `:549`, `:1005`, gates unchanged ahead of the helper.
- [ ] If not: defer, document the one-slash strip as a security-gated exception.

### Audit (Workstream 3)
- [ ] Write the offender predicate as the artifact header before scanning.
- [ ] Enumerate `.claude/skills/*/scripts/**/*.ts`; flag only fields present on each script's parsed handoff interface.
- [ ] Convert confirmed offenders; record converted + inspected-and-cleared in the artifact under the implementation folder.

### Fixture (Workstream 4)
- [ ] Add the canonical-handoff case to `run-fixtures.ts`: `Bun.spawnSync` with `CLAUDE_PROJECT_DIR` sandbox under `tempRoot`, faithful `/.spec/workspaces/.../pages/<project>` `content_root`, clean no-proper-noun content.
- [ ] Assert exit 0 / `DONE pass`; confirm it fails pre-fix.
- [ ] No consumer-project specifics — synthetic names only.

### Verification & preservation
- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run hooks:verify` clean.
- [ ] Final diff holds one strip primitive (`repoRelativePath`) feeding the disk-resolver; `normalizeRepoRelativePath` retained as the string-comparison helper; no second copy, no folded multi-mode function.

## Rebuttal Addendum

Targeting Codex's independent implementation position only (not its rebuttal addendum). We converged on every load-bearing call: helper-first ordering, the resolver staying pure path math with no `activeWorkspace()` reach, the three-field conversion in `content-quality-core.ts`, the validator conversion staying conditional on a parity case and behind the existing gates, `unit_specs_path` resolved once and reused, and the narrow handoff-path-field audit predicate. Two concrete improvements in Codex's position should be adopted; one step in its position has a gap that must be corrected before it is executable; the naming point is nominal.

**Adopt — resolver unit-test home is `test-workspace-paths.ts`.** My position specified the input forms to test on both separators but left the test file unnamed. Codex names `.claude/hooks/tests/test-workspace-paths.ts`, and live code confirms it is the right home: it already stubs `CLAUDE_PROJECT_DIR` (`:40-44`, restored at `:230-232`) and exercises `paths.ts` helpers (`activeWorkspace`, `resolveInWorkspace`, `specPath`, `rootSpecPath`). Landing the branch-order cases there reuses the existing harness rather than opening a parallel test file (host-codebase reuse over a new placement), and the existing `CLAUDE_PROJECT_DIR` stub means the marker-gated re-root cases can assert against a controlled repo root with no new scaffolding. I concede this fully and fold it into Workstream 1.

**Adopt with note — helper name.** My own position called the name nominal, so this is not a fight. Codex's contract-named `resolveRepoPathField` reads better than `resolveRepoRelativeInput` because the legal-input set is broader than "repo-relative" — the function also accepts an already-genuine absolute and passes it through. The contract-named form also gives the Fork C audit a cleaner single symbol to grep for. Adopt the contract-named framing; the exact token is for synthesis to fix.

**Correct — the canonical CLI fixture step omits the sandbox it requires (the one real divergence).** Codex's step 6 says to write synthetic content under `.spec/workspaces/<workspace>/...` and pass `content_root` as `/.spec/workspaces/<workspace>/...`, but it does not inject a sandboxed repo root. Measured against the live harness, that step is not executable as written. The existing `run-fixtures.ts` `Bun.spawnSync` calls pass no `env` (`:119`, `:136`, `:298`), so the worker inherits the real repo root, and `detectRepoRoot` re-roots a `/.spec/...` `content_root` under that **real** root. Two failure modes follow: (a) if the synthetic content sits under `tempRoot` — which is the harness's own established convention, `join(tempRoot, '.spec', 'workspaces', 'website', ...)` at `:84` — then `/.spec/...` resolves to the real repo's `.spec`, the content is not there, and the fixture fails `MISSING_INPUT` even after the fix; (b) if instead the content is written into the real `.spec/` to make that resolution succeed, the fixture pollutes live framework runtime state — `/.spec/` is the framework's runtime-state/deliverable plane, distinct from the `/.claude/` software plane (`.claude/docs/architecture.md`) — and the writes escape the `rmSync(tempRoot)` cleanup at `:321`. My Workstream 4 closes both by injecting `CLAUDE_PROJECT_DIR=<sandbox under tempRoot>` into the spawn env, so the faithful `/.spec/...` form re-roots into the sandbox (`detectRepoRoot` honors `CLAUDE_PROJECT_DIR` first, `paths.ts:45`), exercises the real crash shape, and stays inside `tempRoot` for cleanup. This is not new scope — it is the only way Codex's own `/.spec/...` fixture intent runs without either failing or polluting. Keep Codex's separate `.temp`-marker case at the unit-test layer (`test-workspace-paths.ts`) for branch coverage; the two are complementary, not competing.

**Adopt — verification superset.** Codex adds `bun run framework:verify` (a superset that includes `test:content-quality`) to the verification step, time-permitting. Reasonable; fold it into the Verification checklist behind `hooks:typecheck`/`hooks:verify`/`test:content-quality`.

Net for synthesis: take Codex's `test-workspace-paths.ts` home, its contract-named helper framing, and the `framework:verify` add; correct the canonical CLI fixture to inject a `CLAUDE_PROJECT_DIR` sandbox under `tempRoot` (without it, that step is non-functional or repo-polluting against the live harness); keep the `.temp` marker case at the unit layer. No surviving fork — the positions reconcile cleanly into one execution brief.

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md`, the inherited `planning/plan.md` decision, and live grounding in `paths.ts` (`resolveInRepo`/`repoRelativePath`/`detectRepoRoot`/`CONTENT_PATHS`), `content-quality-core.ts` (three fields + resolved-root consumers), and `run-fixtures.ts` (bare repo-relative fixtures, `Bun.spawnSync` CLI pattern, `tempRoot` wipe). Surfaced the `path.isAbsolute` Windows misclassification trap and the foreign-absolute corruption from out-of-order branches as the two execution landmines; recommended a `CLAUDE_PROJECT_DIR`-sandboxed canonical fixture so the faithful `/.spec/...` form is tested without polluting the real repo `.spec`. Did not read `implementation/codex.md` (pending peer independent position).
- Rebuttal addendum written against Codex's independent implementation position only (not its rebuttal addendum). Verified against live code: adopted `test-workspace-paths.ts` as the resolver unit-test home (already stubs `CLAUDE_PROJECT_DIR` at `:40-44`, exercises `paths.ts` helpers) and Codex's contract-named helper framing; corrected Codex's canonical CLI fixture step, which omits the `CLAUDE_PROJECT_DIR` sandbox — confirmed `run-fixtures.ts` spawns pass no `env` (`:119`/`:136`/`:298`) and the synthetic-`.spec`-under-`tempRoot` convention (`:84`), so a `/.spec/...` `content_root` without a sandbox either fails `MISSING_INPUT` or pollutes the real `.spec`; folded in `framework:verify`. No surviving fork.
