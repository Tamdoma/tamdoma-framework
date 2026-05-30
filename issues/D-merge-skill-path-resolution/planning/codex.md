# Position

Codex agrees with the planning brief's root diagnosis: the failure is a boundary-resolution bug, not a content-quality rule bug. The framework documents `/.spec/` and `/.claude/` as canonical repo-root locations, and skill execution receives handoff paths as part of the framework's phase-to-skill contract (`.claude/docs/architecture.md`; `.claude/workflow/skill-shape-contract.md`). `test-content-quality` currently treats `inputs.content_root` as a raw filesystem path, so the documented leading-slash repo-relative form can never resolve correctly before `existsSync` or `statSync`.

The smallest sound planning decision is to add a canonical-form-aware resolver to the existing path infrastructure, then have both hook validation and skill-owned worker scripts use that function for path fields. `.claude/hooks/infrastructure/paths.ts` already names itself the centralized path-resolution surface and is already imported outside hooks by several skill scripts, so adding a new exported helper there fits the repo better than creating a parallel skill-only copy (`.claude/docs/reference-index.md`; `.claude/workflow/skill-shape-contract.md`).

The resolver must not blindly strip every leading slash. The hook validator can currently do `value.replace(/^\//, '')` only because `validatePathSecurity` rejects genuine absolute paths first. `content-quality-core.ts` has no equivalent security boundary and historically accepts raw filesystem paths, so the shared helper needs explicit semantics: canonical repo-root markers such as `/.spec/`, `/.claude/`, and repo test paths like `/.temp/` resolve under the detected repo root; bare repo-relative variants resolve under the repo root; genuine absolute paths remain absolute. That preserves existing worker behavior while fixing canonical handoff inputs.

One evidence correction matters for implementation: the current `test-content-quality` fixture harness I read mostly passes repo-relative `.claude/...` and `.temp/...` paths, not the canonical `/.spec/...` form. That strengthens the need for a new end-to-end fixture because the existing harness does not exercise the real orchestrator-emitted shape.

# Recommended Direction

Choose Fork A3: extend `.claude/hooks/infrastructure/paths.ts` with one new exported helper, then import that helper from `validate-handoff-schema.ts` and from affected skill scripts. This keeps the normalization logic in the framework's existing path module, avoids a second implementation under `.claude/skills/_shared/`, and does not require a broader module-layout migration.

Choose scoped Fork B semantics:

- `/.spec/...`, `/.claude/...`, and `/.temp/...` normalize to repo-root absolute paths.
- `.spec/...`, `.claude/...`, `.temp/...`, and other repo-relative field values normalize to repo-root absolute paths.
- Genuine absolute paths stay absolute.
- Windows drive roots and UNC paths remain governed by the caller's boundary validation when the caller is a handoff validator; the worker resolver should not silently reclassify them as repo-relative.

Choose Fork C's narrow audit predicate: only count a script as an offender when it reads a handoff or equivalent external path field and then feeds that value to filesystem calls or path resolution before shared normalization. Raw `join()` calls under an already-resolved root are not offenders. This matches the framework's skill/subroutine discipline: fix the boundary where the handoff enters the skill, then trust resolved values inside the worker (`.claude/docs/framework-overview.md`; `.claude/workflow/skill-shape-contract.md`).

Choose Fork D by extending `.claude/skills/test-content-quality/test/run-fixtures.ts`. That file already exercises both direct `runContentQuality()` calls and the CLI worker path, so adding a canonical-handoff fixture there verifies the actual bug without creating a second test harness.

# Risks

The main implementation risk is accidentally changing output-path policy while fixing input-path resolution. The hook validator should still reject illegal handoff paths at the validation boundary; the new resolver should not become a permissive substitute for `validatePathSecurity` (`.claude/docs/architecture.md`).

A second risk is over-auditing. The raw search result is noisy because many filesystem calls operate below an already-resolved root. Treating all of them as defects would expand the issue into an unrelated refactor and make the implementation harder to review.

A third risk is under-auditing sibling handoff fields. `content_root` is the reproduced crash, but similar fields such as `proper_noun_evidence_path`, `unit_specs_path`, `phase_handoff_path`, and producer output paths should be evaluated with the same predicate. The audit should record cleared paths as well as converted offenders so check-issue can verify that the sweep was real.

# Simpler Alternative

The simplest patch would be to change only `resolveContentRoot()` to strip a leading slash before checking the filesystem. I do not recommend it. It would fix the reproduced symptom while preserving the duplicated normalization pattern the seed is trying to remove, and it would not give sibling skill scripts an importable shared surface.

A still-small acceptable fallback would be: add the helper to `paths.ts`, convert only `validate-handoff-schema.ts` and `content-quality-core.ts`, add the canonical fixture, and record any additional offenders found by the audit as explicit follow-up rows only if their conversion would touch unrelated behavior. That fallback should be used only if the audit reveals broad cross-skill coupling that cannot be safely changed in one implementation pass.

# Checklist

- [ ] Add one exported path-field resolver to `.claude/hooks/infrastructure/paths.ts`.
- [ ] Cover canonical leading-slash repo-root markers, bare repo-relative paths, genuine absolute paths, Windows separator normalization, and `.temp` fixture paths in focused tests.
- [ ] Replace the inline `value.replace(/^\//, '')` existence checks in `.claude/hooks/validation/validate-handoff-schema.ts` with the shared helper after existing path-security validation.
- [ ] Convert `.claude/skills/test-content-quality/scripts/content-quality-core.ts` so `resolveContentRoot()` returns the resolved absolute root and downstream functions keep using that resolved value.
- [ ] Evaluate `proper_noun_evidence_path` and `unit_specs_path` in the same worker for the same path-field issue, because both are handoff inputs consumed by filesystem helpers.
- [ ] Run a scoped audit over `.claude/skills/*/scripts/**/*.ts` for handoff/external path fields consumed by `existsSync`, `statSync`, `readFileSync`, `readdirSync`, `resolve`, or `join` before normalization.
- [ ] Record the audit artifact under the issue implementation folder, listing converted offenders and explicitly-cleared non-offenders.
- [ ] Extend `.claude/skills/test-content-quality/test/run-fixtures.ts` with a CLI-driven canonical `/.spec/workspaces/<workspace>/deliverables/writing/pages/<project>` handoff fixture.
- [ ] Verify `bun run test:content-quality`.
- [ ] Verify `bun run hooks:typecheck`.
- [ ] Verify `bun run hooks:verify` if the implementation touches hook validation.
- [ ] Confirm no consumer-project names, slugs, or local mitigation paths appear in new fixtures.
- [ ] Confirm the final diff contains one normalization implementation, not copied strip-and-resolve snippets.

## Rebuttal Addendum

Claude's independent position lands on the same core decision I recommend: add one canonical-form-aware resolver to the existing path infrastructure, convert `test-content-quality`, use a predicate-scoped audit, and extend the existing fixture harness. I agree with that direction because the framework treats `.spec` as project truth and routes phase intent into skills through handoff JSON, so a skill worker must be able to consume the documented repo-relative handoff form before filesystem access (`.claude/docs/architecture.md`; `.claude/workflow/skill-shape-contract.md`).

The useful tightening is around coupling risk. Claude frames importing `paths.ts` from skill scripts as a new dependency direction. That is partly true for this specific helper, but not true as a repo-wide boundary: existing skill scripts already import hook infrastructure such as `hook-state`, `hash-canonical`, and `paths`. So I would not treat the hook-to-skill boundary as a blocker. The real implementation constraint is narrower: the new resolver must stay pure path resolution and must not pull workspace-state reads such as `activeWorkspace()` into worker startup unless the caller explicitly asks for workspace-aware behavior.

I also agree with Claude's warning that a blind `value.replace(/^\//, '')` is wrong for skill workers. The hook validator can do that only after path-security validation; worker inputs currently include absolute fixture paths and should keep accepting genuine absolute paths. The shared helper should therefore classify only canonical repo-root markers (`/.spec/`, `/.claude/`, `/.temp/`) and bare repo-relative forms as repo-root-relative, while returning genuine absolute paths unchanged. That keeps the fix aligned with the "preserve existing behavior aside from resolution" constraint.

One small refinement to Claude's "path begins with the resolved repo root" wording: an already absolute path under the repo root should still return the same absolute on-disk path, not be treated as a second logical input class that changes policy. `repoRelativePath()` can remain useful internally for stripping a detected repo-root prefix, but the public helper's observable contract should be simple: path-field input in, absolute filesystem path out.

For the audit, I support Claude's predicate and would make it a hard acceptance gate: only boundary path fields from handoffs or equivalent external inputs count. Fields already downstream of a resolved root should be explicitly cleared, not converted. That keeps the implementation from turning into an unrelated filesystem refactor while still proving the cross-skill discipline gap was actually checked.

### Rebuttal Of Rebuttal

Claude's rebuttal-of-rebuttal corrections should be carried into synthesis. The most important factual correction is the fixture shape: the current `test-content-quality` harness uses bare repo-relative paths such as `.claude/...` and `.temp/...`, not genuine absolute temp paths. That changes the preservation emphasis. Bare relative inputs should be re-rooted through the repo root unconditionally so the worker no longer depends on CWD luck; the marker allowlist is needed only for leading-slash inputs where `/.spec/...` and a genuine POSIX absolute path are syntactically ambiguous. The merged Fork B rule should therefore be: leading-slash values re-root only for known repo-root markers (`/.spec/`, `/.claude/`, `/.temp/`); bare relative values re-root unconditionally; Windows drive paths, UNC paths, and other genuine absolutes pass through unchanged. This still preserves the broader helper contract I proposed, but Claude is right that the existing fixtures prove the bare-relative case, not the genuine-absolute case.

I also accept Claude's widening of the surfaced worker scope. `resolveContentRoot()` already funnels `content_root`, `output_path`, `outputs.deliverable_dir`, and `outputs.content_root` through one root variable, but `proper_noun_evidence_path` and `unit_specs_path` are separate handoff path fields and must be normalized before their filesystem consumers. The audit should stay interface-bound: convert fields that actually exist on the parsed handoff shape, and do not carry guessed examples such as `phase_handoff_path` into this worker's checklist.

Claude is right to correct my import-precedent wording. Existing skill scripts import hook infrastructure, but only one skill file imports `hooks/infrastructure/paths`, and it is a JavaScript Discord sender using `claudeDir`/`repoRoot`, not a TypeScript worker path-field precedent. That does not change my A3 recommendation. It changes the argument: the reason to use `paths.ts` is the framework's single normalization surface and the absence of a contract forbidding skill scripts from importing a pure helper, not a broad established worker pattern (`.claude/docs/architecture.md`; `.claude/workflow/skill-shape-contract.md`).

On validator conversion, I agree with Claude's parity guardrail and would make it implementation-blocking rather than optional. `validatePathSecurity` and `validateOutputPathPolicy` must remain ahead of the helper at the existing three `validate-handoff-schema.ts` call sites; the helper should then be tested for parity with today's `resolveInRepo(value.replace(/^\//, ''))` behavior on post-gate inputs. The existing `normalizeRepoRelativePath()` in `path-security.ts` is part of that reconciliation: synthesis should require one explicit decision about whether it is folded into the new helper or retained as a narrow string-comparison helper. If parity cannot be shown, the implementation should stop and route back through consult/check rather than silently documenting a new exception.

Net: Claude's second pass improves the plan without overturning the fork decisions. A3 still stands, but with a more honest coupling rationale; Fork B becomes leading-slash-marker-gated plus bare-relative-re-rooting; Fork C covers the three real `test-content-quality` handoff path fields before the cross-skill audit; Fork D still belongs in `run-fixtures.ts`, with one CLI fixture for canonical `/.spec/...` and focused resolver coverage for the other accepted input classes.

## Addendum Log

- Codex independent planning position written from `planning/plan.md`, framework docs, and live path-resolution / content-quality surfaces; Claude's position was not read for this initial pass.
- Codex rebuttal addendum written against Claude's independent planning position; peer rebuttal addendum was not read or answered.
- Codex rebuttal-of-rebuttal addendum written by explicit operator request; Claude's rebuttal addendum was read and answered as the deeper-debate exception.
