# Position

The synthesized implementation brief is executable and should be followed with one tightening: make the resolver contract and its test home concrete before touching the worker. The root bug is still exactly the skill-script gap described by planning: the orchestrator and hook layer treat leading-slash repo-relative paths as canonical framework paths, while `test-content-quality` consumes handoff path fields with raw filesystem calls. The implementation should repair that contract in the shared path infrastructure, then convert only actual handoff path-field consumers. Framework-owned runtime state and deliverables live under `/.spec/`, while framework software lives under `/.claude/`; the canonical leading slash is therefore framework vocabulary, not a request for a filesystem-root lookup (`.claude/docs/architecture.md`).

I would not start by editing `content-quality-core.ts` directly. The first durable step should be a pure exported helper in `.claude/hooks/infrastructure/paths.ts`, because that module already owns repo-root detection, `resolveInRepo`, separator normalization, and `repoRelativePath`. The helper must stay pure path math and must not call workspace-state readers such as `activeWorkspace()`. Skill workers already run from spawned handoffs and should consume the same resolved intent surface the framework validates, instead of recreating per-worker path rules (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

# Recommended Direction

Implement the plan in this order:

1. Add a single exported helper to `.claude/hooks/infrastructure/paths.ts`, named for the path-field contract rather than the implementation detail, for example `resolveRepoPathField`. Its return contract should be an absolute on-disk path. It should compose existing normalization pieces rather than duplicate stripping logic.
2. Add resolver tests in `.claude/hooks/tests/test-workspace-paths.ts`, because that file already stubs `CLAUDE_PROJECT_DIR`, imports `paths.ts`, and verifies path helper behavior. Keep path-security message tests in `.claude/hooks/tests/test-path-security-golden.ts` only for security policy messages.
3. Keep the Fork B branch order exactly as synthesized: genuine absolutes first; marker-gated leading-slash repo roots for `.spec`, `.claude`, and `.temp`; bare relative paths re-rooted under `repoRoot()`.
4. Convert `content-quality-core.ts` after the helper exists. `resolveContentRoot` should resolve the four-source content-root funnel once before `existsSync` and `statSync`; `proper_noun_evidence_path` should resolve before `buildProperNounAllowlist`; `unit_specs_path` should resolve once and then be reused for both `buildSpecIndex` and `validateContentDepth`.
5. Convert the three `validate-handoff-schema.ts` call sites only behind the existing `validatePathSecurity` and `validateOutputPathPolicy` gates, and only after a parity case proves the helper matches today's `resolveInRepo(value.replace(/^\//, ''))` behavior for post-gate inputs. Handoff validation owns path safety at the boundary, and the implementation must preserve that ordering (`.claude/docs/validation.md`).
6. Add the canonical CLI fixture to `.claude/skills/test-content-quality/test/run-fixtures.ts`, reusing the existing `Bun.spawnSync` harness against `.claude/skills/test-content-quality/scripts/run-test-content-quality.ts`. The fixture should write synthetic content under `.spec/workspaces/<workspace>/deliverables/writing/pages/<project>` but pass `content_root` as `/.spec/workspaces/<workspace>/deliverables/writing/pages/<project>` in the handoff.
7. Produce the audit artifact under `issues/I-draft-skill-path-resolution/implementation/` after the inner-ring fix, listing converted offenders and inspected-cleared scripts. The audit predicate should stay narrow: handoff or equivalent boundary path fields that hit the filesystem before shared normalization.

# Risks

- The biggest implementation risk is accidentally treating the new resolver as a security gate. It is not one. It resolves path-field strings; `validatePathSecurity` and `validateOutputPathPolicy` still own boundary rejection (`.claude/docs/validation.md`).
- A helper that blindly calls `repoRelativePath` for every absolute path would silently re-root genuine POSIX absolutes whose first segment is not a framework marker. That would violate the synthesized branch order and hide bad caller assumptions.
- Converting `unit_specs_path` only for `buildSpecIndex` would leave `validateContentDepth` reporting against the unresolved original string. Resolve it once and pass the resolved variable to both call sites.
- The cross-skill audit can easily balloon if it scans for every `join`, `existsSync`, or `readFileSync`. The offender predicate must stay tied to external path fields; joins under an already-resolved root are not offenders.
- If the validator parity case fails, forcing conversion anyway would turn a guarded validator behavior change into an implementation-side surprise. The plan already allows a documented deferral; use it.

# Simpler Alternative

The smallest acceptable implementation is: add the shared helper and its tests, convert all three `content-quality-core.ts` path fields, add the canonical `test-content-quality` CLI fixture, and write an audit artifact showing no other confirmed offenders were converted in this pass. That is acceptable only if the audit evidence is real and the validator conversion is either parity-proven or explicitly deferred. It is not acceptable to patch only `resolveContentRoot`, because the same worker exposes `proper_noun_evidence_path` and `unit_specs_path` as independent handoff path fields.

# Checklist

- [ ] Add the pure exported resolver in `.claude/hooks/infrastructure/paths.ts`; no `activeWorkspace()` dependency, no second strip implementation.
- [ ] Add branch-order tests in `.claude/hooks/tests/test-workspace-paths.ts` for canonical marker paths, bare relatives, `.temp`, Windows drive, UNC, POSIX non-marker absolute, repo-root absolute, and outside-repo absolute.
- [ ] Add the validator parity test before changing `validate-handoff-schema.ts`; leave path-security and output-policy gates ahead of resolution.
- [ ] Convert `resolveContentRoot`, `proper_noun_evidence_path`, and `unit_specs_path` in `.claude/skills/test-content-quality/scripts/content-quality-core.ts`.
- [ ] Extend `.claude/skills/test-content-quality/test/run-fixtures.ts` with the synthetic canonical leading-slash handoff through `Bun.spawnSync`.
- [ ] Audit `.claude/skills/*/scripts/**/*.ts` against the handoff-path-field offender predicate and record converted plus inspected-cleared scripts under the implementation folder.
- [ ] Run `bun run test:content-quality`, `bun run hooks:typecheck`, and `bun run hooks:verify`; if time permits, run `bun run framework:verify` because `framework:verify` includes `test:content-quality` and broader framework verification (`.claude/docs/framework-overview.md`).

## Rebuttal Addendum

Claude's implementation position improves the execution plan in two material ways, and synthesis should adopt both. First, the resolver classifier must not lean on `path.isAbsolute`, because the canonical `/.spec/...` form can be seen as absolute by platform path APIs before the framework marker branch gets a chance to run. Second, the end-to-end fixture should sandbox `CLAUDE_PROJECT_DIR` under `.temp/test-content-quality` so a faithful `/.spec/workspaces/...` handoff proves the real branch without writing into the live repo's `.spec`. Those are implementation-grade details, not new scope, and they fit the framework's split between `.claude/` software and `.spec/` runtime state (`.claude/docs/architecture.md`).

I would still keep the public helper name tied to path-field resolution rather than "repo-relative input." Claude's suggested `resolveRepoRelativeInput` captures the implementation source, but the contract is broader: the function accepts a handoff path field that may already be a genuine absolute, a canonical leading-slash repo-relative path, or a bare repo-relative path, and returns the on-disk path. A name like `resolveRepoPathField` makes the legal inputs harder to misread during the cross-skill audit. That audit is looking for boundary path fields, not every repo-relative string in the codebase (`.claude/workflow/skill-shape-contract.md`).

The other synthesis nuance is test expectations. Claude is right that classification should happen on `normalizePath()` output with explicit Windows drive and UNC recognition, and that genuine absolutes must be returned before `repoRelativePath()` can strip them. But the tests should assert the helper's platform-resolved output, not a literal text-preservation promise for POSIX-looking paths while running on Windows. The behavioral contract is "do not re-root foreign absolutes under the repo," not "preserve every slash spelling." That keeps the branch-order tests faithful without making them brittle across Windows and POSIX.

I agree with Claude that `resolveReportDir` and quarantine derivation are not offenders once `contentRoot` is resolved: their regexes consume an already-resolved path and only infer the report location. I also agree the validator conversion must remain conditional on parity and must leave `validatePathSecurity` / `validateOutputPathPolicy` ahead of resolution; the helper must not become a boundary security check (`.claude/docs/validation.md`).

My one pushback is against treating the fixture's sandboxed `CLAUDE_PROJECT_DIR` as "more faithful" in a way that demotes the direct `.temp` marker case. Both matter at different layers. The canonical CLI fixture should indeed use `/.spec/...` plus sandboxed repo root, because that is the original crash shape. The resolver unit tests should still keep `.temp` as an explicit marker case because the synthesized Fork B accepted `.temp` as the framework's scratch-root marker and existing fixtures use it. That division keeps end-to-end proof and branch coverage cleanly separated.

Net: synthesize toward Claude's concrete classifier and sandbox fixture, keep Codex's helper-name/contract framing, and make the implementation checklist explicit that branch tests assert "not re-rooted under repo" for foreign absolutes while the canonical `/.spec` CLI fixture asserts the real crash is fixed.

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, the framework reference index, vocabulary docs, architecture and validation docs, skill-shape contract, and live path/worker/test surfaces. Peer implementation file not read.
- Rebuttal addendum written against Claude's independent implementation position only; accepted the Windows classifier and sandboxed canonical fixture refinements, while preserving the path-field helper contract and platform-stable test expectation.
