# Planning Brief

Imported seed: `issues/P-draft-skill-path-resolution.md` (portable framework seed report)
Issue root: `issues/P-synth-skill-path-resolution/`

## User Intent Snapshot

**Requested change**
Make skill-owned worker scripts resolve handoff and repo-relative path fields the same way the rest of the framework does — normalizing the canonical leading-slash repo-relative form (`/.spec/...`, `/.claude/...`) to a real on-disk location before touching the filesystem — instead of each script re-implementing raw `existsSync`/`join`/`resolve` resolution.

**Outcome sought**
A skill worker runs to completion when its handoff carries the documented leading-slash repo-relative path form, on both POSIX and Windows. Repo-relative resolution is honored in one shared surface rather than drifting per skill, and an end-to-end fixture proves a canonical orchestrator-emitted handoff is consumable.

**Why this matters now**
A blueprint verification phase (`test-content-quality`) crashed at content-root resolution because `content-quality-core.ts` (`resolveContentRoot` via `readHandoff`) passed the orchestrator's canonical `/.spec/workspaces/<name>/deliverables/...` value straight to `existsSync`/`statSync`. The leading slash is never stripped, so it resolves to a drive root on Windows and the filesystem root on POSIX — `MISSING_INPUT`, every time, against a correctly-formed handoff. The skill's own fixtures pass `content_root` without a leading slash, so the real blueprint path was never exercised end-to-end. The same raw-resolution pattern recurs across the skill-script layer, so any sibling worker handed a canonical path is exposed to the identical crash.

**Constraints and exclusions**
- Synthetic canonical artifacts only — no consumer-project specifics (business names, page slugs, app paths) in the fix or fixtures.
- This is a path-resolution correction, not a behavioral change: preserve each affected skill's existing behavior aside from resolution.
- Do not fold in the content-rule calibration defects (proper-noun evidence, extractor robustness, designed-block exception, conventional-title strictness) — those are a separate seeded report.
- Do not treat the consumer-side local normalization patch and its regression fixture as the framework fix; they are local mitigations only.

**Decision trigger**
Approve once the planning phase resolves where the shared normalizer lives, how skill scripts reach it, the exact normalization semantics (canonical-form vs genuine-absolute), and the audit/fixture scope — then advance to implementation.

## Scope

In scope (framework-owned):
- Path resolution in `test-content-quality` worker scripts (`scripts/content-quality-core.ts`, `resolveContentRoot` reached via `readHandoff`), which surfaced the defect.
- The cross-skill discipline question: skill-owned scripts under `.claude/skills/*/scripts/` resolving repo-relative path *fields* without the shared `resolveInRepo` / leading-slash normalization. Requires an audit of sibling skill scripts for the same mishandling.
- Whether and how the shared repo-relative resolver should be exposed in a form skill scripts (standalone Bun entry points) can import directly.
- Gate-level integration coverage: a fixture that drives a skill worker from a canonical leading-slash handoff end-to-end.

## Non-Goals

- Content-quality content-rule calibration defects (seeded separately).
- Consumer-project remediation (the local patch and its regression fixture).
- Refactoring filesystem calls that operate on an already-resolved root (e.g. `join(contentRoot, ...)` after the root is resolved) — those are not repo-relative-field resolution and are not offenders.
- Changing the documented leading-slash convention itself; the convention is correct, the skill layer simply opts out of it.

## Deliverables

1. A single shared repo-relative input resolver surface that normalizes the canonical leading-slash form to an on-disk path and is importable by both the hook layer and the skill-script layer, added to `.claude/hooks/infrastructure/paths.ts`.
2. `content-quality-core.ts` converted to route all three handoff path-field resolutions (`content_root` funnel, `proper_noun_evidence_path`, `unit_specs_path`) through that shared surface.
3. `validate-handoff-schema.ts` converted to route its three post-gate strip-and-re-root sites through the same surface — conditional on a demonstrated parity case (see Decision, Fork A guardrail).
4. An audit artifact enumerating skill scripts that resolved repo-relative path fields without the shared surface, scoped by the offender predicate, with offenders converted and inspected-and-cleared scripts recorded.
5. An end-to-end fixture that drives the `test-content-quality` worker from a canonical orchestrator-emitted (leading-slash) handoff via `Bun.spawnSync`, added to the existing `test/run-fixtures.ts` harness, that would have caught the original crash.

## Inputs Reviewed

- `issues/P-draft-skill-path-resolution.md` — the imported portable seed report (symptom, expected behavior, violated intent, broken contract, recommended direction, acceptance criteria).
- `.claude/hooks/infrastructure/paths.ts` — the shared resolution surface: `resolveInRepo()` (`:121-122`) only `path.join(repoRoot(), ...segments)` — it does **not** strip; the leading-slash strip (`.replace(/^\/+/, '')`, all slashes) lives in `repoRelativePath()` (`:342-357`) and `matchesContentPath()` (`:301-303`). The caller normalizes first.
- `.claude/hooks/validation/validate-handoff-schema.ts` — the de-facto consumer contract: `resolveInRepo(value.replace(/^\//, ''))` at three sites (`:514` single input, `:549` array item, `:1005` output-path), each behind `validatePathSecurity` (`:508`, `:544`, `:990`) / `validateOutputPathPolicy` (`:997`). The validator strips **one** slash (`/^\//`) vs `paths.ts`'s **all** (`/^\/+/`).
- `.claude/hooks/infrastructure/path-security.ts` — `normalizeRepoRelativePath()` (`:8-9`) returns a normalized repo-relative **string** (backs `business_data_path`), a different return contract from an on-disk path; `validatePathSecurity` / `validateOutputPathPolicy` are the boundary gates.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — `resolveContentRoot` (`:51-56`) passes the four-source `root` funnel (`content_root ?? output_path ?? outputs.deliverable_dir ?? outputs.content_root`) directly to `existsSync`/`statSync`. Two more raw handoff fields in the same worker: `proper_noun_evidence_path` (`:99-102` → `buildProperNounAllowlist` `:66`) and `unit_specs_path` (`:67` → `buildSpecIndex`, `:72` → `validateContentDepth`).
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — every fixture passes `content_root` as a **bare repo-relative** string (`fixtureRoot = '.claude/skills/.../fixtures'`, `tempRoot = '.temp/test-content-quality'`); `join()` over relative segments stays relative. They resolve today only by accident of CWD (worker CWD is the repo root), never via the canonical leading-slash form.
- `.claude/docs/architecture.md` — documents the leading-slash repo-relative convention for deliverable, handoff, and hook placement (`/.spec/...`, `/.claude/...`).
- `.claude/docs/validation.md` — `validatePathSecurity` rejects genuine absolute handoff paths at the boundary, which is why the validator's unconditional strip-and-re-root is safe there.
- `.claude/skills/admin-pbn-approve/SKILL.md` — `## Must Not` carries a per-skill named-helper import allowlist ("Import `hook-state.ts` helpers other than `getCheckpointGate` and `resolveCheckpointGate`"): the existing governance template for bounding a hook→skill import.
- Cross-skill survey: `.claude/skills/**/scripts/**/*.ts` shows 236 raw filesystem-resolution occurrences across 50 files; the hook→skill *infrastructure* import direction is established and, in one case, governed — `admin-pbn-approve`/`admin-pbn-reject` `resolve-gate.ts` import from `hooks/infrastructure/hook-state`; `cast-pbn-status-report/scripts/lib/hash.ts` imports from `hooks/infrastructure/hash-canonical`. No `.ts` worker imports `infrastructure/paths` for path-field resolution; the lone `paths` importer is a `.js` Discord sender using `claudeDir`/`repoRoot`.

## Findings

1. **The shared resolver does not normalize on its own.** `resolveInRepo(...segments)` only joins `repoRoot()` with the given segments. The leading-slash normalization that makes the convention work is applied at the call site — either inline (`value.replace(/^\//, '')` in `validate-handoff-schema.ts`) or via `repoRelativePath()`/`matchesContentPath()`. So "route through the shared resolver" is not a one-call fix; it requires a normalization step the skill layer currently lacks entirely. The deliverable exposes the *normalization*, not just the join.

2. **The canonical leading-slash form is ambiguous with a genuine POSIX absolute path.** `/.spec/...` is both the framework's documented repo-relative form and a syntactically-absolute POSIX path. The hook layer gets away with an unconditional `.replace(/^\//, '')` + re-root because `validatePathSecurity` already guarantees handoff path inputs are repo-relative (genuine absolute paths are rejected at the boundary). The skill-worker layer runs no such gate on `content_root`. A blind strip-and-re-root would fix the crash but could not safely distinguish `/.spec/...` from `/etc/...` in a worker — only a known-marker test disambiguates the leading-slash case.

3. **The existing fixtures pass bare repo-relative paths, not genuine absolutes.** `test/run-fixtures.ts` emits `content_root` as bare `.claude/...` and `.temp/...` strings that resolve only by CWD luck. This corrected Claude's independent-position claim that fixtures pass genuine absolute temp paths. The preservation target for Fork B is therefore "keep bare repo-relative `.temp/...`/`.claude/...` resolving — by re-rooting them so they stop depending on CWD," and `.temp` must join `.spec`/`.claude` in the marker set.

4. **The cross-skill claim is real but the offender set is narrower than the raw count.** 50 files / 236 raw resolution calls is the upper bound, not the offender list. Most calls join paths under an already-resolved root and are correct. The true offenders take a repo-relative *path field from a handoff* (or equivalent external input) and feed it to the filesystem without normalization. The audit must be scoped by that predicate or it produces ~50 false positives, and bound to fields that actually exist on each script's parsed handoff shape (not guessed names like `phase_handoff_path`).

5. **The same worker has three exposed fields, not one.** `resolveContentRoot` funnels four sources through one `root` (one conversion covers all four), but `proper_noun_evidence_path` and `unit_specs_path` are two separate handoff path fields fed raw to the filesystem. The inner audit scope is all three before the sweep goes cross-skill.

6. **Honoring "one normalization surface" reaches the validator and reconciles with a third primitive.** The inline `value.replace(/^\//, '')` in `validate-handoff-schema.ts` is itself a strip implementation, so leaving it unconverted keeps two strip sites. A third primitive, `normalizeRepoRelativePath` in `path-security.ts`, already does repo-relative normalization but returns a *string* for comparison, not an on-disk path. The "one home" decision must reconcile all three rather than create a fourth strip.

7. **The hook→skill infrastructure import boundary is open and governed.** `.ts` skill workers already import narrow, pure helpers from `hooks/infrastructure/` (`hook-state`, `hash-canonical`), and `admin-pbn-approve/SKILL.md` shows a named-helper import allowlist that bounds exactly that coupling. So importing a pure resolver from `paths.ts` is not an unprecedented boundary crossing — only `paths.ts`-for-path-field-resolution is new — and the coupling risk has an existing governance template to reuse rather than a fresh caution to invent.

## Judge Synthesis

Both consultants ran the same grounding (live `paths.ts`, `content-quality-core.ts`, `validate-handoff-schema.ts`, `run-fixtures.ts`, `architecture.md`) and converged on all four fork verdicts. The rebuttal round plus the operator-authorized deeper round resolved every execution detail. Weighing both positions through the six review lenses and host-codebase fit:

- **Intent / DRY:** The seed's broken contract *is* the single-normalization-surface intent (`.claude/docs/architecture.md`). Both A3 (extend `paths.ts`) and the "one home reaches the validator and reconciles `normalizeRepoRelativePath`" finding serve it directly. A second `_shared` copy would reproduce the exact defect — rejected by both sides.
- **Systems:** A3 fits the host codebase: `paths.ts` is already the centralized resolution surface, and `.ts` workers already import pure helpers from `hooks/infrastructure/` (Finding 7). The lay-of-the-land favors extending the existing module over a new placement.
- **QA / repro:** The crash only escaped because the fixtures never carried the canonical form (Finding 3). Fork D's CLI fixture via `Bun.spawnSync` reproduces the real orchestrator invocation, so the fix is proven against the actual failure shape, not a proxy.
- **Security:** The validator's boundary gates (`validatePathSecurity`/`validateOutputPathPolicy`) must stay ahead of the helper at all three sites; the helper must never become a permissive substitute. This is the one hard guardrail on Fork A's validator conversion.
- **Scale:** Predicate-scoped, interface-bound audit (Fork C) keeps the change from ballooning into a 50-file refactor while still proving the discipline gap was swept.

No verdict diverged. The intra-debate disagreements were factual (the fixture shape, the import precedent, the marker set, the field count) and each resolved against live code, sharpening the execution details without overturning a fork. No decision fork remains for the user.

## Decision

**Fork A — Home and reach: A3, extend `paths.ts`, bounded by a named-helper import allowlist.**
Add one exported canonical-form-aware resolver to `.claude/hooks/infrastructure/paths.ts` whose observable contract is "repo-relative-or-absolute path-field input in → absolute on-disk path out," composing the existing `repoRelativePath` strip with `resolveInRepo`. Skill scripts import it by relative path (already proven feasible for `.ts` workers). Justification is the single-normalization-surface intent (`.claude/docs/architecture.md`) on an already-open, governed import boundary (Finding 7) — not a pre-existing path-resolution precedent. Bound the coupling by reusing the `admin-pbn-approve/SKILL.md` template: the worker imports the one named, pure resolver and its contract forbids reaching past it into state-reading exports (e.g. `activeWorkspace()`), so the helper stays pure path math by construction.
*Validator-conversion guardrail (blocking):* the three `validate-handoff-schema.ts` sites convert only if the helper is proven behavior-identical to `resolveInRepo(value.replace(/^\//, ''))` on post-gate inputs via a unit parity case (the one-slash `/^\//` vs all-slash `/^\/+/` divergence must be demonstrated benign, not assumed). Every `validatePathSecurity`/`validateOutputPathPolicy` call stays exactly where it is, ahead of the helper. If parity cannot be shown cleanly, the validator conversion defers; the helper still lands for the skill layer, and the validator's one-slash strip remains a documented, security-gated exception rather than silent drift.

**Fork B — Normalization semantics: genuine-absolute-first, marker-gated leading slash, unconditional bare re-root.**
Branch order is load-bearing:
1. **Genuine absolute → pass through unchanged.** Windows drive (`C:\`) and UNC paths always; a POSIX leading-slash path only when its first segment is *not* a repo-root marker. An absolute already under the repo root returns the same on-disk path (it is already correct on disk); an absolute outside the repo root must not be re-rooted.
2. **Leading-slash repo-root marker → strip and re-root.** First segment in the marker set `{.spec, .claude, .temp}` (the framework's documented repo-root dirs plus the test scratch root).
3. **Bare relative → re-root under `repoRoot()` unconditionally.** No marker gate; under the handoff contract every bare path field is repo-relative, so this makes `.temp/...`/`.claude/...` fixtures CWD-independent and needs no allowlist edit for a future top-level dir. The marker check does real work only in the leading-slash branch (the POSIX ambiguity); testing genuine-absolute first is what keeps a foreign absolute from being silently re-rooted.

**Fork C — Audit scope: predicate-bound, interface-bound, two rings.**
Offender predicate: "a script that takes a repo-relative path *field* from a handoff (or equivalent boundary input) and feeds it to the filesystem without normalization." Inner ring first — convert all three exposed fields in `content-quality-core.ts` (`content_root` funnel at `resolveContentRoot`, `proper_noun_evidence_path`, `unit_specs_path`). Outer ring — sweep `.claude/skills/*/scripts/**/*.ts` against the predicate, bound to fields that actually exist on each script's parsed handoff shape. Record converted offenders *and* inspected-and-cleared scripts so the sweep is auditable, not a silent top-N.

**Fork D — Fixture home: extend `test/run-fixtures.ts`.**
Add one fixture there that writes a handoff with a synthetic canonical `content_root` (`/.spec/workspaces/<name>/deliverables/writing/pages/<project>`) and drives the worker end-to-end via `Bun.spawnSync` (matching how the orchestrator invokes the skill), asserting completion (no `MISSING_INPUT`) — i.e. it would have failed pre-fix. Reuse the existing harness; no parallel test surface.

**Reconciliation (recorded so implementation does not re-litigate):** retain `normalizeRepoRelativePath` as the narrow repo-relative *string*-comparison helper (it backs `business_data_path` with a string return); the new resolver returns an on-disk *path*. Both reuse the single strip primitive (`repoRelativePath`), so the repo holds one strip implementation feeding two purpose-built surfaces — not a fourth strip and not a multi-mode overload of one function.

## Dependencies

- Workstream 1 (the resolver) precedes Workstreams 2-4; everything else imports it.
- The validator conversion (Workstream 1b) depends on the parity unit case passing; if it fails, that conversion defers without blocking the skill-layer fix.
- The Fork D fixture depends on the `content-quality-core.ts` conversion (Workstream 2) landing first, so the canonical handoff actually resolves.

## Detailed Checklist

### Workstream 1 — Shared normalization surface (Fork A + B)
- [ ] Add one exported canonical-form-aware resolver to `.claude/hooks/infrastructure/paths.ts`, contract "path-field input → absolute on-disk path," composing `repoRelativePath` + `resolveInRepo`.
- [ ] Implement the Fork B branch order exactly: (1) genuine-absolute-first pass-through — Windows drive/UNC always, POSIX leading-slash only when first segment is not a marker, absolute-under-repo-root returns same path, absolute-outside-repo-root untouched; (2) leading-slash marker (`{.spec, .claude, .temp}`) → strip-and-re-root; (3) bare relative → re-root under `repoRoot()` unconditionally.
- [ ] Keep the marker set in one constant; do not scatter `.spec`/`.claude`/`.temp` literals across branches.
- [ ] Verify the resolver is pure path math — no transitive `activeWorkspace()`/state-file read pulled into worker runtime.
- [ ] Unit-test each input form on both `/` and `\` separators: canonical leading-slash marker, bare repo-relative, genuine POSIX absolute (non-marker first segment), Windows drive absolute, UNC, absolute-under-repo-root, absolute-outside-repo-root, and `.temp/...` fixture form.

### Workstream 1b — Validator conversion (Fork A guardrail, conditional)
- [ ] Write the parity unit case: helper output vs `resolveInRepo(value.replace(/^\//, ''))` on representative post-gate inputs, demonstrating the one-slash vs all-slash strip divergence is benign for real handoff values.
- [ ] If parity holds: route the three `validate-handoff-schema.ts` sites (`:514`, `:549`, `:1005`) through the helper, leaving `validatePathSecurity`/`validateOutputPathPolicy` ahead of it at each site unchanged.
- [ ] If parity cannot be shown cleanly: defer the validator conversion, record the validator's one-slash strip as a documented security-gated exception, and keep the helper for the skill layer only.

### Workstream 2 — Convert the surfaced worker (Fork C inner ring)
- [ ] Route `resolveContentRoot` (`content-quality-core.ts:51-56`) through the shared surface before `existsSync`/`statSync` — covers all four funnel sources at once.
- [ ] Normalize `proper_noun_evidence_path` (`:99-102`) before `buildProperNounAllowlist`.
- [ ] Normalize `unit_specs_path` (`:67`, `:72`) before `buildSpecIndex`/`validateContentDepth`.
- [ ] Confirm `runContentQuality`, `resolveReportDir`, `quarantineRunDirectory`, and `walkMarkdown` continue to operate on the resolved absolute root unchanged (they consume the resolved value — not offenders).
- [ ] Run the existing `test/run-fixtures.ts` suite — all current bare-relative cases still pass.

### Workstream 3 — Cross-skill audit (Fork C outer ring)
- [ ] Write down the offender predicate before scanning.
- [ ] Enumerate `.claude/skills/*/scripts/**/*.ts` matching the predicate, bound to fields that exist on each script's parsed handoff shape.
- [ ] Convert each confirmed offender onto the shared surface.
- [ ] Record the audit as an artifact under the issue implementation folder, listing converted offenders and inspected-and-cleared scripts (resolve an already-absolute root).

### Workstream 4 — End-to-end canonical-handoff fixture (Fork D)
- [ ] Add a fixture to `test/run-fixtures.ts` that writes a handoff with a synthetic canonical leading-slash `content_root` (`/.spec/workspaces/<name>/deliverables/writing/pages/<project>`) and drives the worker via `Bun.spawnSync`.
- [ ] Assert the worker runs to completion (no `MISSING_INPUT`) — confirm it would have failed before the fix.

### Verification & preservation
- [ ] `bun run hooks:typecheck` clean.
- [ ] `bun run hooks:verify` clean.
- [ ] `bun run test:content-quality` clean; existing fixtures unchanged in behavior.
- [ ] No consumer-project specifics in any new fixture (synthetic names only).
- [ ] Final diff contains exactly one strip implementation feeding the disk-resolver and the retained string-comparison helper — no second copy, no folded multi-mode function.

## Acceptance Criteria

- A skill worker runs to completion when its handoff carries the canonical leading-slash repo-relative path form, on both POSIX and Windows.
- Skill-script path resolution for repo-relative fields routes through the shared `paths.ts` resolver, not per-script raw `existsSync`/`join`/`resolve`. All three `content-quality-core.ts` handoff fields are converted.
- The resolver's branch order passes genuine absolutes (Windows drive/UNC, non-marker POSIX, absolute-outside-repo-root) through unchanged while re-rooting marker leading-slash and bare-relative inputs.
- The validator's three sites either route through the helper (parity demonstrated) or the deferral is recorded as a security-gated documented exception.
- An audit artifact enumerates skill scripts checked against the offender predicate, with offenders converted and cleared scripts recorded.
- An end-to-end fixture exercises a canonical orchestrator-emitted handoff via `Bun.spawnSync` and would have caught the original crash.
- The normalization logic lives in one strip primitive feeding two purpose-built surfaces; `normalizeRepoRelativePath` retained, no parallel copy introduced.
- All existing `test-content-quality` fixtures continue to pass unchanged.

## Done Means

The canonical leading-slash handoff form resolves through one shared `paths.ts` surface in `content-quality-core.ts` (all three fields) and every audited offender; the resolver branches genuine-absolute-first with marker-gated leading-slash and unconditional bare re-root; the validator is either converted behind its existing gates or its deferral is documented; a scoped audit artifact records the sweep; an end-to-end `Bun.spawnSync` fixture proves the original crash is now caught; existing fixtures still pass; typecheck/verify/test are clean — with no behavioral change beyond path resolution and no duplicated normalization logic.

## Framework Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — surfaced the defect; `resolveContentRoot` four-source funnel plus `proper_noun_evidence_path`/`unit_specs_path` raw resolution.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` — fixtures pass `content_root` as bare repo-relative, never the canonical form.
- `.claude/skills/admin-pbn-approve/SKILL.md` — the named-helper import allowlist template (`## Must Not`) reused to bound the new hook→skill coupling.
- `.claude/skills/**/scripts/**/*.ts` — skill-script layer surveyed for the same pattern; `hook-state`/`hash-canonical` already imported by `.ts` workers.

### Documentation
- `.claude/docs/reference-index.md` — required first lookup; rows for `test-content-quality`, its scripts, and fixtures.
- `.claude/docs/architecture.md` — leading-slash repo-relative convention; the single-normalization-surface intent.
- `.claude/docs/validation.md` — `validatePathSecurity` rejects genuine absolutes at the boundary, the basis for the validator's safe strip and the parity guardrail.

### Workflow
- `.claude/workflow/skill-shape-contract.md` — SKILL.md as the skill's local entrypoint; no contract forbids script-level shared imports.
- `.claude/workflow/orchestrator.md` — activation marker; the orchestrator emits the canonical leading-slash handoff form the fixture must reproduce.

### Principles
- None consulted for this issue.

### Root Artifacts
- `.claude/hooks/infrastructure/paths.ts` — `resolveInRepo` (join-only) + `repoRelativePath`/`matchesContentPath` (all-slash strip); the home for the new resolver.
- `.claude/hooks/infrastructure/path-security.ts` — `normalizeRepoRelativePath` (string return, retained) and the boundary gates `validatePathSecurity`/`validateOutputPathPolicy`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — the three `resolveInRepo(value.replace(/^\//, ''))` sites, the conditional validator-conversion target.

## Doc/Code Tensions

- **Canonical path normalization, honored by hooks, bypassed by skills.** `architecture.md` documents the leading-slash repo-relative convention and the hook layer normalizes it through `paths.ts`, but skill-owned scripts under `.claude/skills/*/scripts/` resolve the same path fields with raw filesystem calls. Documented and enforced in one layer; silently un-enforced in another.
- **Fixture coverage vs real handoff form.** `test/run-fixtures.ts` passes `content_root` as bare repo-relative strings that resolve by CWD luck, while the orchestrator emits the leading-slash form per the documented convention. The test surface and the documented runtime convention disagree, which is why the crash stayed invisible until a real phase run.
- **"Route through the shared resolver" understates the work.** `resolveInRepo()` does not normalize on its own; normalization is a call-site step the skill layer lacks. The shared surface skill scripts reach must expose the *normalization*, not just the join.

## Addendum Log

- Imported from portable seed `issues/P-draft-skill-path-resolution.md`; translated into this canonical planning brief.
- Claude independent planning position written; `planning/codex.md` pending. Issue held at `P-draft`.
- Both independent planning positions and both owned rebuttal addendums completed (A3 / scoped-marker B / predicate-scoped C / extend `run-fixtures.ts` D converged on both sides). Issue advanced to `P-synth`.
- Operator-authorized rebuttal-of-rebuttal (deeper-debate exception) written on both sides; settled the import-precedent record against live grep, mapped the coupling risk onto the `admin-pbn-approve` named-helper allowlist, fixed genuine-absolute-first branch ordering, and resolved `normalizeRepoRelativePath` to retain-not-fold.
- Planning synthesis: rewrote `Decision Framing` into `Judge Synthesis` + `Decision` with all four forks resolved, sharpened the checklist to execution grade across five workstreams, and re-verified the load-bearing live-code claims (`resolveContentRoot` funnel and three fields, the three gated validator sites, the one-slash/all-slash strip divergence, `normalizeRepoRelativePath` string return). Zero open forks; awaiting approval to advance `P-synth -> I-draft`.
