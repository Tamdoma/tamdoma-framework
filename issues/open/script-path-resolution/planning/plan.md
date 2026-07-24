# Planning Brief

Seed: `issues/open/script-path-resolution.md`

## User Intent Snapshot

- Requested change: Give framework scripts (skill scripts and shared-library scripts) the same canonical resolution of leading-slash repo-relative handoff path fields (`/.spec/...`) that the hook layer already has, by sharing one implementation.
- Outcome sought: A handoff path field in canonical `/.spec/...` form resolves to `<repo-root>/.spec/...` in every consumer on every platform; no script re-derives path semantics locally.
- Why this matters now: On a Windows host, the shared image-slot coverage library fed canonical handoff paths to bare `node:path.resolve()`, which treated the leading slash as drive-root-absolute (`D:\.spec\...`). The runner halted and a deterministic verification gate degraded into manual checking.
- Constraints and exclusions: The handoff path convention stays as-is (leading slash = repo-relative, marker-gated). Hook-side enforcement behavior stays as-is; hooks merely share the implementation. The render-verification phase that surfaced the failure is out of scope.
- Decision trigger: Planning is decided when the primitive's home, the sweep breadth, the bare-relative-path semantics, and the enforcement mechanism are settled and both consultants have converged through synthesis. **All four are settled; synthesis is complete and this brief awaits approval.**

## Observed Symptom

The shared image-slot coverage library's handoff loader (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`) resolves every handoff path field — `phase_handoff_path`, `previous_phase_handoff_path`, `log_path`, `project_path`, `dist_path`, `component_library_path`, `composition_maps_path`, `render_coverage_report_path`, `image_slots_path` — through bare `node:path.resolve()` (`readCoverageContext` and its helpers `resolveProjectPath`, `resolveDistPath`, `componentMapCandidates`, `firstPresentPath`). On win32, `resolve('/.spec/...')` yields `<drive>:\.spec\...`, so canonical handoff inputs point at the drive root and the runner fails. The hook layer's `resolveRepoPathField` (`.claude/hooks/infrastructure/paths.ts`) processes the very same fields correctly.

A second instance of the same defect exists in the locked sweep breadth and was found by both consultants independently: `readJson` in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` applies bare `resolve()` to the test-verify handoff path and to the design-mockup handoff path it reads from `inputs.phase_handoff_path`, via `readTestVerifyHandoff` and `readDesignMockupHandoff`.

## Expected Behavior

Canonical marker-rooted leading-slash path fields resolve under the detected repo root in every consumer — hooks, skill scripts, shared-library scripts — on POSIX and win32 alike, via one shared resolution implementation.

## Violated Intent / Broken Systemic Contract

The framework's path vocabulary is enforced canonically only inside hook infrastructure, and the contract stops at the hook boundary: there is no *legally addressable* script-consumable resolution primitive, no rule requiring scripts to use one, and no cross-platform fixture asserting canonical-form resolution under win32 semantics.

Synthesis correction to the seed's premise: it is not true that no script-consumable primitive exists. Thirteen skill scripts already import the hook module directly across a `../../../hooks/infrastructure/paths` specifier. The accurate framing is that **the only existing primitive is consumed through the wrong architectural address**, so this issue is a relocation of an informally shared helper plus two genuine resolution bugs — not a greenfield extraction. That reframing is what makes the prospective-rule decision below necessary.

## Scope

- Extract the canonical repo-path resolution core into a new shared library `.claude/skills/_shared/libraries/repo-paths/`, the established home for multi-consumer script code; `.claude/hooks/infrastructure/paths.ts` becomes a re-export facade so hook-observed behavior is unchanged. Scripts never import hook internals (operator-locked).
- Route the image-slot coverage handoff loader and the mockup-paragraph coverage handoff reader through the shared primitive.
- Sweep breadth (operator-locked): all scripts under `.claude/skills/_shared/libraries/` that resolve handoff path fields. Individual skills' own `scripts/` surfaces are covered by the documented rule; hits found there are recorded as a follow-up-issue inventory rather than migrated here.
- Migrated scripts adopt full canonical parity (operator-locked): bare relative path fields resolve under the repo root exactly as `resolveRepoPathField` already treats them in hooks, not against the process working directory.
- Add a platform-semantics fixture driven through an injected `path.posix`/`path.win32` seam, proving canonical `/.spec/...` input resolves under the detected repo root under both semantics and failing against pre-fix bare-`resolve()` behavior.
- Record the rule across two documentation surfaces split by kind: path-value semantics in `handoff-schema.md`, consumer obligation in `skill-shape-contract.md`. Enforcement is the documented rule plus a one-time implementation sweep (operator-locked); no recurring lint gate is built.

## Non-Goals

- No change to the handoff path convention itself.
- No change to hook-side enforcement behavior or semantics.
- No rework of the render-verification phase that surfaced the failure.
- **No repointing of the thirteen skill-local hook-internal importers in this issue** — see the Decision section, fork 1.
- No class, resolver registry, path-field schema, or generic filesystem abstraction. The library consolidates one contract; it does not add contracts.

## Deliverables

- `.claude/skills/_shared/libraries/repo-paths/index.ts` — the shared primitive.
- `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` — the platform-semantics guard, registered as `validators:verify-repo-paths-fixtures` in `framework:verify:core`.
- `.claude/hooks/infrastructure/paths.ts` rewired to a re-export facade with an unchanged export surface.
- Migrated handoff resolution in `image-slot-coverage/scripts/lib/handoff.ts` and `mockup-paragraph-coverage/scripts/lib/coverage-core.ts`.
- An auditable sweep record classifying every remaining direct `node:path` call in `_shared/libraries/` as handoff-derived or internal.
- A follow-up-issue inventory of skill-local hook-internal importers.
- Documentation: convention paragraph in `.claude/workflow/orchestrator/handoff-schema.md`; consumer obligation in `.claude/workflow/skill-shape-contract.md`; rows in `.claude/docs/reference-index.md`.
- Regenerated `.claude/hooks/checksums.json`.

## Inputs Reviewed

- `issues/open/script-path-resolution.md` (imported seed; lifecycle `seed_path`).
- `.claude/hooks/infrastructure/paths.ts` — canonical resolver and its export surface.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` and `scripts/verify-fixtures.ts`.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts`.
- `package.json` — `validators:*`, `framework:verify:core`, `hooks:typecheck`, `skills:typecheck`.
- `tsconfig.hooks.json`, `tsconfig.skills.json`.
- `.claude/hooks/README.md`, `.claude/hooks/checksums.json`.
- `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/docs/reference-index.md`.
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` — lifecycle mechanics.

## Findings

- `resolveRepoPathField` passes Windows drive and UNC paths through host `path.resolve(inputPath)`; for leading-slash inputs it maps the first segment against `REPO_ROOT_MARKERS` (`.spec`, `.claude`, `.temp`) — `.spec` additionally redirects through the unexported `specBaseDir()` (honoring `TAMDOMA_TEST_SPEC_ROOT`), other markers resolve under the repo root, and unknown first segments fall back to platform `path.resolve`. Bare relative inputs resolve under the repo root (or the `.spec` redirect).
- `handoff.ts` probes candidates with `existsSync(resolve(candidate))`, so on win32 a canonical `/.spec/...` candidate silently fails the existence probe and falls through candidate chains. Misresolution can be **silent**, not just a hard halt — migrating the nine top-level fields without the probe helpers would fix the loud path and leave the quiet one.
- `resolveRepoPathField`'s dependency closure is modest and does not touch the hook-only frontmatter/workspace/warning machinery (`activeWorkspace`, `extractFrontmatter`, `emitFrontmatterParseWarning`), so extraction does not drag hook logging into scripts.
- `specBaseDir` is declared unexported in the live module and has no caller outside the resolver. It must move with the resolver but must not become part of the library's public surface.
- The delegation direction locked in fork 1 is load-bearing, not merely tidy: `hooks:typecheck` runs `tsc --noEmit -p tsconfig.hooks.json`, so the hook facade's import pulls the new library transitively into a strict typecheck. `skills:typecheck` is a hardcoded two-file invocation over `admin-pre-update-check` that never passes `-p tsconfig.skills.json`, so that tsconfig gates nothing. Without the hook delegation the new library would have **zero** enforced typecheck coverage.
- The existing image-slot fixture corpus is structurally blind to this bug: `runFixture` builds each project under `mkdtempSync(tmpdir())` and writes OS-absolute paths into the synthesized handoff, under which `resolve()` is a no-op. Adding coverage fixtures cannot reach the defect; the guard must be a unit-level assertion on the primitive.
- The `_shared/libraries/` verification convention is `<library>/scripts/verify-fixtures.ts` → `validators:verify-*` → `framework:verify:core` (four live precedents), **not** the per-skill `test/run-fixtures.ts` pattern the original checklist cited.
- `.claude/hooks/checksums.json` registers `infrastructure/paths.ts`, and `.claude/hooks/README.md` prescribes regeneration via `generate-checksums.ts`.
- Thirteen skill-local scripts import the hook path module: eleven import `resolveRepoPathField`, plus `admin-satellite-resume/scripts/force-reset.ts` (`rootSpecDir`) and `admin-apply-framework-update/test/run-fixtures.ts` (`resolveInRepo`). The last two import symbols **outside** the proposed move set, so repointing them would not be a symbol-identical swap.

## Decision Framing

All four planning forks were resolved by the operator during the grill pass and are settled; they were not re-opened:

1. Primitive home and import direction — settled: new shared library under `.claude/skills/_shared/libraries/`; hooks' `paths.ts` re-exports/delegates; scripts never import hook internals.
2. Sweep breadth — settled: all `.claude/skills/_shared/libraries/` scripts resolving handoff path fields; skill-local `scripts/` surfaces are rule-covered only, with any found hits deferred to a follow-up issue.
3. Bare relative path field semantics — settled: full canonical parity (repo-root-relative, matching `resolveRepoPathField`), replacing cwd-relative resolution in migrated scripts.
4. Enforcement — settled: documented contract rule plus one-time sweep; no recurring lint gate.

## Decision

Synthesis resolved six execution-shaping forks. Every one is decided; none needs the operator's call.

**Fork 1 — the thirteen skill-local hook-internal importers: repoint now, or defer?** *Decided: defer, with an explicit prospective rule.* Claude argued for repointing so the new rule is not violated by live files on the day it is written. Codex argued that operator-locked fork 2 already routes skill-local hits to a follow-up issue, and that repointing would expand regression scope across administration, architecture, deployment, audit, content, and writing scripts. Codex is right on the locked scope, and Claude's own rebuttal supplied the decisive technical objection to its own proposal: two of the thirteen import `rootSpecDir` and `resolveInRepo`, symbols outside the move set, so the swap is not symbol-identical and would force a scope expansion of the library's public surface. The rule text is therefore written **prospectively**, carrying an explicit temporary legacy-import note, and the complete thirteen-file inventory is recorded as the follow-up issue's input. The tradeoff accepted: a documented rule with a named, bounded exemption rather than an unstated violation.

**Fork 2 — can the resolver bodies move unedited?** *Decided: no; a pure platform seam is required.* Claude's checklist instructed "move the bodies without editing" while also demanding a `path.posix`/`path.win32` fixture. Codex established those are incompatible: host-bound calls must be factored behind a pure seam taking a typed path implementation plus explicit repo and `.spec` roots. Claude withdrew the no-edit constraint in rebuttal. The replacement constraint is behavioral, not textual: the production wrapper's *observable* behavior is unchanged, proven by the unmodified hook suite. The seam follows the precedent of the module's existing narrow test-facing exports (`setTestSpecRoot`/`resetTestSpecRoot`) rather than becoming a second general-purpose resolution API.

**Fork 3 — where does the platform matrix live?** *Decided: a dedicated `repo-paths/scripts/verify-fixtures.ts` lane.* Codex's step 4 offered hanging it off the already-registered image-slot fixture script as the lower-complexity option; Claude rejected it because a broken path primitive would then report as an image-coverage failure and a general-purpose library's guard would depend on an unrelated runner. Codex conceded in rebuttal. The host convention settles it: four live `validators:verify-*` precedents give every fixture-needing shared library its own runner.

**Fork 4 — does the hook sandbox test gain a semantics matrix?** *Decided: no.* Codex's step 5 proposed adding marker-root, unknown-root, drive/UNC, and override assertions to `test-spec-sandbox-paths.ts`. That would put one contract under two owners and guarantee drift, and it inverts the parity argument — a test whose assertions are edited during the extraction cannot evidence that the extraction changed nothing. The parity proof is the unmodified hook suite passing with **zero test-expectation edits**; an expectation edit is a failed extraction. At most, hook-side gains a facade-identity check that the re-exported symbol is the same function object as the library's.

**Fork 5 — how wide is the export surface?** *Decided: narrow.* Claude's proposed set included `specBaseDir`; Codex objected that it is private today and exporting it creates a public contract no consumer requires. Claude conceded in rebuttal. The library exports the existing public symbols needed to preserve hook imports, plus the one narrow pure seam. Cache state and environment helpers move without becoming exports, and ownership transfers **once** — no mirrored state in the facade.

**Fork 6 — where is the rule documented?** *Decided: split by kind, using both surfaces.* Claude argued `handoff-schema.md` because `skill-shape-contract.md`'s own `## What This Contract Does Not Govern` cedes handoff schema definition to it; Codex argued `skill-shape-contract.md` because it governs universal skill runtime obligations. Both rebuttals independently converged on the split: the *meaning* of a leading slash in a path value is schema and goes in `handoff-schema.md` (which uses `/.spec/...` throughout without ever defining it); the *consumer obligation* — a script that reads a handoff path field resolves it through the canonical primitive — is a universal runtime obligation and goes in `skill-shape-contract.md`.

Two precision corrections from Codex's rebuttal are absorbed into the checklist: drive and UNC inputs are **not** promised to be lexically untouched (the live resolver sends them through host `path.resolve`), so fixtures assert preserved current resolution behavior rather than string identity; and checksum regeneration is a required step, not optional residue.

## Dependencies

- Workstream 1 (extraction + facade) must land before or with workstream 2 (bug fixes), never after — otherwise the new library has no typecheck coverage while the migrations are authored against it.
- Workstream 5 (the guard) depends on the pure seam from workstream 1.
- The follow-up issue for skill-local importers depends on the rule text from workstream 6 existing first.

## Detailed Checklist

**Workstream 1 — extract the primitive**

- [ ] Create `.claude/skills/_shared/libraries/repo-paths/index.ts`, moving `resolveRepoPathField`, `normalizePath`, `repoRelativePath`, the repo-root detector, `resolveInRepo`, `specBaseDir` (including the `TAMDOMA_TEST_SPEC_ROOT` redirection), the module-level repo-root cache, and `REPO_ROOT_MARKERS` out of `.claude/hooks/infrastructure/paths.ts`.
- [ ] Factor the host-bound calls behind one narrowly named pure seam accepting a typed path-operations interface (`path.posix` / `path.win32`) plus explicit repo and `.spec` roots. The interface carries only the operations the pure core needs — no generic filesystem abstraction.
- [ ] Keep `specBaseDir`, the cache, and other environment helpers unexported. Export only the existing public symbols the hook facade must re-export, plus the seam.
- [ ] Author to the `tsconfig.hooks.json` floor: ES2020 syntax, extensionless relative specifiers resolvable under `moduleResolution: node`, `strict`-clean, and no import of anything under `.claude/hooks/`.
- [ ] Leave the workspace, frontmatter, and warning-emission helpers in `.claude/hooks/infrastructure/paths.ts`; confirm none is in the moved closure.
- [ ] Rewire `.claude/hooks/infrastructure/paths.ts` to import and re-export the moved names so every existing hook-side and skill-side importer keeps compiling unchanged. Transfer cache ownership once; leave no duplicate resolver implementation behind.

**Workstream 2 — fix the Class A resolution bugs**

- [ ] Migrate all nine handoff path fields in `readCoverageContext` (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`) to `resolveRepoPathField`.
- [ ] Migrate the candidate-probe helpers in the same file — `resolveProjectPath`, `resolveDistPath`, `componentMapCandidates`, `firstPresentPath` — so `existsSync` probes test canonically resolved candidates and the silent fall-through path is closed.
- [ ] Migrate `readJson` in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` and its callers `readTestVerifyHandoff` and `readDesignMockupHandoff`, plus the `outputs.log_path` write target passed to `writeCoverageReport`.
- [ ] Enumerate every migrated bare-relative call site and record, per site, that repo-root-relative resolution matches the caller's expectation (locked fork 3). This enumeration is the real check — the existing fixture corpora use absolute temp paths and do not exercise it.

**Workstream 3 — sweep the locked breadth**

- [ ] Sweep every `.ts` under `.claude/skills/_shared/libraries/` that imports `node:path` for resolution. Candidate set from planning: `humanizer-validator/scripts/{lib/rule-loader.ts,lib/validator-core.ts,verify-rule-consistency.ts,verify-validator-fixtures.ts}`, `image-slot-coverage/scripts/{lib/html-files.ts,lib/report-emitter.ts,lib/slot-discovery.ts,lib/src-resolution.ts,verify-fixtures.ts}`, `mockup-paragraph-coverage/scripts/{lib/pairing.ts,lib/report-emitter.ts,lib/writer-extractor.ts,verify-fixtures.ts}`, `motion-vocabulary/scripts/verify-fixtures.ts`, `secret-env/scripts/verify-secret-env-index.ts`.
- [ ] Classify each hit **by data provenance, not by call-site syntax**: only strings read from handoff path fields (or candidates derived directly from them) go through the canonical resolver. Directory traversal in `slot-discovery.ts` and content-relative resolution in `src-resolution.ts` stay on native helpers.
- [ ] Record every classification so the sweep is auditable.
- [ ] Record skill-local `scripts/` hits noticed in passing as follow-up-issue candidates without migrating them (locked fork 2).

**Workstream 4 — the legacy-importer inventory (record only, do not migrate)**

- [ ] Record the fresh implementation-time inventory of skill scripts importing `.claude/hooks/infrastructure/paths` directly. Planning found thirteen; do not hard-code that number — re-derive it at implementation time.
- [ ] Flag the two importers of symbols outside the move set (`admin-satellite-resume/scripts/force-reset.ts` → `rootSpecDir`; `admin-apply-framework-update/test/run-fixtures.ts` → `resolveInRepo`) as requiring either exclusion or a deliberate surface expansion in the follow-up issue.
- [ ] Confirm every legacy importer still compiles against the facade re-export.

**Workstream 5 — the guard**

- [ ] Add `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts`, table-driven, exercising the pure seam under both `path.posix` and `path.win32` against platform-shaped repository roots — no host-platform branching.
- [ ] Minimum cases: canonical `/.spec/...` resolves under the detected repo root (and under the `TAMDOMA_TEST_SPEC_ROOT` redirect); `/.claude/...` and `/.temp/...` resolve under the repo root; a leading-slash path whose first segment is outside `REPO_ROOT_MARKERS` falls through to platform `path.resolve`; a bare relative field resolves repo-root-relative, not cwd-relative; drive-style and UNC inputs preserve the resolver's **current** behavior (host `path.resolve` output), asserted as behavior, not string identity.
- [ ] Include a bare-`resolve()` reference implementation and assert it fails the canonical cases, proving the guard has teeth.
- [ ] Register `validators:verify-repo-paths-fixtures` in `package.json` and chain it into `framework:verify:core` alongside the other `validators:*` entries.
- [ ] Do not express this guard as an `image-slot-coverage` coverage fixture; that harness synthesizes OS-absolute temp paths and is structurally incapable of reaching the defect.

**Workstream 6 — documentation**

- [ ] State the convention in `.claude/workflow/orchestrator/handoff-schema.md`: leading slash means repo-relative, gated to the `.spec`/`.claude`/`.temp` markers, with `.spec` subject to the sandbox redirect and unknown roots falling back to native resolution.
- [ ] State the consumer obligation in `.claude/workflow/skill-shape-contract.md`: a script that reads a handoff path field resolves it only through `_shared/libraries/repo-paths`; direct `node:path.resolve` on a handoff value is a contract violation.
- [ ] Write the obligation prospectively, with an explicit note naming the legacy hook-internal importers as a bounded, tracked exemption pending the follow-up issue.
- [ ] Add `.claude/docs/reference-index.md` rows for the new library and its fixture lane, so the library is visible to future grounding passes.
- [ ] Do not build a lint gate (locked fork 4).

**Preservation and regression**

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass with **zero edits to any hook test's expectations**. An expectation edit is a failed extraction, not a passing one.
- [ ] Confirm the new library actually gains typecheck coverage: introduce a deliberate type error in it and confirm `bun run hooks:typecheck` fails.
- [ ] `bun run framework:verify` passes end to end.
- [ ] `validators:verify-image-slot-coverage-fixtures` and `validators:verify-mockup-coverage-fixtures` stay green as consumer regressions.
- [ ] Hook-side enforcement semantics are untouched; only the implementation's address changes.
- [ ] Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` and diff.
- [ ] Confirm during implementation that an unreferenced code-only shared library is inert to library injection, by reading the injection resolver rather than inferring from the `atomic-write` / `annotation-fingerprint` folder shape.
- [ ] The image-slot coverage runner completes against a canonical-form handoff under win32 semantics.

## Acceptance Criteria

- One shared resolution primitive at `.claude/skills/_shared/libraries/repo-paths/` is importable from both hook code and skill/library scripts, and both consume it; no duplicate resolver implementation remains in hook infrastructure.
- The image-slot coverage runner completes on a Windows host against a handoff using canonical `/.spec/...` inputs.
- `validators:verify-repo-paths-fixtures` proves canonical-form paths resolve under the repo root under both `path.posix` and `path.win32` semantics, and demonstrably fails against a bare-`resolve()` reference implementation.
- A recorded, auditable sweep shows **no remaining direct `node:path` resolution of handoff-derived values** — including inside candidate existence probes — anywhere under `.claude/skills/_shared/libraries/`, with every non-migrated call site classified as internal.
- Hook behavior is unchanged after the delegation rewire: `hooks:typecheck` and `hooks:verify` pass with no modification to any test's expectations.
- The documented rule exists on both surfaces, split by kind, and names its legacy exemption explicitly.
- `.claude/hooks/checksums.json` is current.

## Constraints And Exclusions

- Leading-slash repo-relative form stays canonical; the convention does not change. It is marker-gated — the vocabulary is "canonical marker-rooted leading-slash paths."
- Hooks keep their current semantics and merely share the implementation.
- The operator-locked sweep boundary holds: skill-local `scripts/` surfaces are not migrated in this issue.
- Out of scope: the render-verification phase whose manual workaround already completed.

## Done Means

Any script or hook that receives a canonical `/.spec/...` handoff path field resolves it under the repo root on every platform through one shared implementation at a legal address, with a platform-matrix fixture standing guard and a documented rule saying so.

## Grounding Anchors

- `.claude/hooks/infrastructure/paths.ts` - live canonical resolver; export surface, marker gating, `specBaseDir` privacy, and test seams confirmed.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` - live failing loader; bare `resolve()` on handoff fields and candidate probes confirmed.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` - `runFixture` temp-dir absolute-path synthesis, establishing the corpus's blindness to this defect.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` - second Class A defect site.
- `package.json` - `validators:verify-*` convention, `framework:verify:core` chain, `hooks:typecheck` vs hardcoded `skills:typecheck`.
- `tsconfig.hooks.json` - the authoring floor the extracted module must satisfy.
- `.claude/hooks/README.md`, `.claude/hooks/checksums.json` - checksum maintenance obligation and the `infrastructure/paths.ts` registry row.
- `.claude/workflow/skill-shape-contract.md` - `## What This Contract Does Not Govern`, which cedes schema definition and thereby settles the documentation split.
- `.claude/workflow/orchestrator/handoff-schema.md` - uses `/.spec/...` throughout without defining it; the semantics gap this issue closes.
- `.claude/docs/reference-index.md` - vocabulary and placement truth for shared libraries.
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` - lifecycle grounding surfaces.

## Doc/Code Tensions

- Confirmed (seed claim re-verified live): `resolveRepoPathField` treats normalized leading-slash paths as repo-relative via `REPO_ROOT_MARKERS`, while `readCoverageContext` treats the same strings as platform-absolute via bare `node:path.resolve` — diverged readings of one path vocabulary.
- Refinement beyond the seed: the hook resolver's leading-slash handling is marker-gated — a leading-slash path whose first segment is not in `REPO_ROOT_MARKERS` falls back to platform `path.resolve`. "Leading slash = repo-relative" is only exactly true for `.spec`/`.claude`/`.temp` roots; the brief's vocabulary is therefore "canonical marker-rooted leading-slash paths."
- `.claude/workflow/orchestrator/handoff-schema.md` uses the `/.spec/...` form in every path-field example but states nowhere what the leading slash means. The convention exists only as executable behavior in `resolveRepoPathField`. This is the documentation gap workstream 6 closes.
- Diverged (partial correction to a consultant claim): the checksum-regeneration directive in `.claude/hooks/README.md` lives under `## Adding New Hooks` (step 6), not under a general "after any hook edit" rule, so it does not literally mandate regeneration for an infrastructure-file edit. The obligation nonetheless holds by registry: `.claude/hooks/checksums.json` carries an `infrastructure/paths.ts` row that this issue's edit invalidates. Recorded as required rather than optional, with the scoping noted.
- `tsconfig.skills.json` exists but is referenced by no npm lane — `skills:typecheck` is a hardcoded two-file `tsc` invocation that never passes `-p`. A tsconfig that gates nothing is a standing tension between the repo's apparent dual-config regime and its actual verification lanes; this issue relies on `hooks:typecheck` rather than resolving it.
- The reference index carries no row for the new library, by construction; workstream 6 adds it. No index drift was found in the rows consulted this pass.

## Addendum Log

- 2026-07-24: Issue imported from portable seed `issues/open/script-path-resolution.md`; planning brief seeded; grill pass requested by operator.
- 2026-07-24: Grill round 1 resolved four forks (primitive home, sweep breadth, bare-relative semantics, enforcement) with operator-locked answers integrated into Scope, Decision Framing, Checklist, and Acceptance Criteria.
- 2026-07-24: Planning synthesis. Six execution-shaping forks resolved: legacy importers deferred with a prospective rule (Codex), pure `path.posix`/`path.win32` seam required (Codex), dedicated `repo-paths` fixture lane (Claude), no semantics matrix in the hook sandbox test (Claude), narrow export surface excluding `specBaseDir` (Codex), documentation split across `handoff-schema.md` and `skill-shape-contract.md` (merged). Second Class A defect, the delegation's typecheck-coverage rationale, the fixture corpus's structural blindness, drive/UNC behavior-not-identity assertion, and checksum regeneration absorbed into the brief. No fork remains open.
