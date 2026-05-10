# Position

The synthesized planning brief is sound and approval-ready. The implementation phase is **conditionally unblocked**: every non-typography decision is locked, but `prep/compose-handoff/` cannot be authored until the upstream typography contract is settled (path A merged, or path B.1/B.2 user-approved). I treat the implementation position as: assume path A succeeds on the planning timeline, plan execution against that assumption, surface the explicit fallbacks where the code shape changes if the SLA gate trips.

The plan is execution-grade for 90% of the surface. The remaining 10% — execution-time concerns the planning judge could not resolve without staring at concrete files — is what this position addresses. I record:

- six **C-level corrections** to the plan's Creation Path / Implementation phase contract that bite the moment a developer opens an editor (audit confirms via `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:380` and `design-pick-from-pool/scripts/canonical-json.mjs:1-2` — see C1, C3 below);
- four **M-level missing primitives** the plan glosses over but execution requires (mock-upstream test harness, meta-skill idempotency guard, WCAG verification artifact, implementation log location);
- four **D-level decisions** the plan defers to implementation that I close concretely.

Execution-phase scope correction (binding): this position does NOT prescribe what `meta-create-skill` itself generates inside `SKILL.md`. Per the Skill Creation Standard, that's meta-skill territory. This position prescribes (a) what goes INTO the meta-create-skill handoff JSON, (b) the exact ordering of post-generation direct authoring, (c) the test fixture layout + mock upstream pattern, (d) the verification gates between phases, and (e) the cleanup expectations for transient artifacts (per the global "clean up temporary scripts" rule).

# Recommended Direction

## Corrections to the plan's execution contract

### C1. `canonicalJson` should be inlined, not cross-skill imported

The planning brief (Workstream C, line 350) specifies `import canonicalJson from .claude/skills/design-pick-from-pool/scripts/canonical-json.mjs`. Verified the file: `canonical-json.mjs:1-2` imports `./errors.mjs` (a `halt` function) and `./stable-sort.mjs` (a `compareStringsByCodeUnit` function). The 4-line `canonicalJson` body has a 3-file transitive footprint, all under `design-pick-from-pool/scripts/`.

This is a real coupling concern the planning audit named the WRONG primitive to address. The framework's actual convention (verified in the same audit pass, recorded in the plan's Findings #16: `.claude/skills/_shared/subroutines/` contains only prose, not TypeScript primitives — each skill duplicates its own helpers in `libraries/<skill>-core.ts`) is **per-skill duplication, not cross-skill imports**. By importing `canonical-json.mjs`, we'd:

- Create a hidden runtime dependency: if `design-pick-from-pool` is ever moved, renamed, or has its `scripts/` reorganized, this skill breaks silently at typecheck time.
- Force ESM-from-TS interop concerns (the file is `.mjs`, our libraries module is `.ts`; Bun handles this but the import is awkward).
- Pull in `halt()` from `errors.mjs` whose behavior may not match this skill's halt semantics — `design-pick-from-pool`'s `halt()` likely throws a different error class than this skill's `BootstrapHalt`.
- Violate the per-skill duplication principle the framework audit (planning line 502) explicitly affirmed.

**Pin: inline `canonicalJson` directly into `libraries/admin-bootstrap-operator-ds-core.ts` as a function literal byte-for-byte equivalent to `design-pick-from-pool/scripts/canonical-json.mjs:11-51`**, with a one-line code comment justified by the global "comments only when WHY is non-obvious" rule — this WHY is "duplicated to avoid cross-skill runtime coupling; keep in sync with `design-pick-from-pool/scripts/canonical-json.mjs`". Replace the `halt()` call inside the helper with this skill's `BootstrapHalt` throw using the same code (`CANONICAL_JSON_NON_JSON_VALUE`).

This is NOT scope creep relative to the plan's audit intent — the audit's stated goal was "do not introduce a THIRD helper variant" (planning line 500). Inlining the SAME algorithm is duplication, not variation. It produces the same canonical bytes; it just lives in this skill's libraries module.

### C2. `safeIsoTimestamp` variant is intentional — pin the divergence in code

Planning brief (line 28) explicitly chose colons-only-replaced (`[:]`) matching `dev-anonymize-dom` and `dev-cf-pages-deploy`, NOT the colons-and-dots (`[:.]`) variant from `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:381`. This is a small but real choice: with colons-only, `2026-05-09T12:34:56.789Z` becomes `2026-05-09T12-34-56.789Z` (still has a dot). With colons-and-dots, it becomes `2026-05-09T12-34-56-789Z`.

Both are filesystem-safe on Windows + POSIX. The planning brief's choice (majority pattern across 3 reference skills) is fine, but the implementation MUST not silently copy `dev-cf-domain-purchase`'s `haltWithRename` body verbatim — the `[:.]` regex on line 381 of `domain-purchase-core.ts` differs from the chosen pattern.

**Pin: `libraries/admin-bootstrap-operator-ds-core.ts` defines `safeIsoTimestamp = (): string => new Date().toISOString().replace(/[:]/g, "-")` exactly. The author MUST verify the regex character class is `[:]` (colons-only) and NOT `[:.]` when copying the surrounding `haltWithRename` skeleton from `dev-cf-domain-purchase`.** The planning brief's `## Addendum Log` already records this explicit divergence; the libraries module should NOT add a redundant comment (per the global "no comments unless WHY is non-obvious" rule — the regex is self-evident).

### C3. `haltWithRename` keeps the array `lockPaths` signature

`dev-cf-domain-purchase/libraries/domain-purchase-core.ts:380` defines `haltWithRename(domainDir: string, lockPaths: string[], code: string, message: string, context: Record<string, string | number | boolean>): never`. Note `lockPaths` is an array, not a single path.

For this skill there's exactly one lock at `.claude/shared/design-systems/_operator.bootstrap.lock`, so the natural call site is `haltWithRename(operatorDir, [lockPath], "DESIGN_SKILL_SPAWN_FAILED", message, context)` with a one-element array. Tempting to "simplify" the signature to a single string for this skill's use case.

**Pin: keep `lockPaths: string[]` array signature.** Reasons:

- API consistency: anyone reading this libraries module after `dev-cf-domain-purchase` reads the same shape with no signature drift.
- Forward-extensibility: if a future iteration adds a second lock (e.g., a per-handoff lock), the call site grows the array without a signature change.
- Zero implementation cost: `[lockPath]` is one extra character at the call site.

### C4. Mock upstream for the test harness is mandatory

Planning Workstream L lists 13 acceptance fixtures, several of which need a deterministic upstream skill response (e.g., "fixture: post-bootstrap state, INVALID prior, --force + upstream success"; "fixture: mock upstream returning non-zero"). The plan does NOT specify HOW the upstream is mocked.

Real upstream invocation in tests is non-viable:
- Spawn-cost: ~5–15 sec per fixture × 13 fixtures = 65–195 sec per `bun test` run. Test suites should be sub-5-second.
- Non-determinism: upstream's `model: opus` will produce slightly different `design-system.md` content across runs.
- Token-cost: `model: opus` invocations cost real money per test run.
- Network dependency: tests would require API access during CI.

**Pin a test-harness mock-upstream protocol**:

1. The connector subroutine `connectors/spawn-design-skill/` reads an environment variable `BOOTSTRAP_TEST_MOCK_UPSTREAM` (NOT documented in `kit/quickref.md`, NOT a public CLI flag — purely internal).
2. When set, instead of spawning a Task subagent, the connector loads a fixture file at the path indicated by the env var content.
3. The fixture file is a JSON manifest: `{ exit_status: 0|1, stderr_lines: [...], stdout_lines: [...], output_files: { "design-system.md": "<content>", "tokens.yaml": "<content>" } }`.
4. The connector writes `output_files` content to the indicated `output_path`, captures `exit_status` + stderr/stdout as if from a real spawn, and returns the same structured response shape.
5. Test fixtures live at `.claude/skills/admin-bootstrap-operator-ds/test/fixtures/upstream-mock/` with names like `successful-dual-palette.json`, `non-zero-exit.json`, `missing-typography.json`, etc.
6. Production code path treats `BOOTSTRAP_TEST_MOCK_UPSTREAM` as undefined → never reached at runtime.

This is the ONLY way the 13 fixtures can run in seconds. Documented in `test/README.md` (one paragraph, sole exception to the "no docs files" rule because the framework's typecheck doesn't surface this contract).

### C5. Meta-create-skill invocation must be idempotent OR guarded

Planning brief Workstream B step 1: "Spawn Task subagent invoking `meta-create-skill`." Implicit assumption: this is a one-shot invocation. But meta-create-skill's behavior on re-invocation against an existing skill folder is not specified in the planning brief.

If meta-create-skill OVERWRITES existing files on re-invocation, a developer who runs it twice during implementation iteration would clobber direct-authored subroutine bodies, schema files, and persona JSON. That's a destructive action the developer probably didn't intend.

**Pin: meta-create-skill is invoked exactly ONCE during this implementation, at the start of Workstream B. After invocation, the skill folder is committed (or staged) BEFORE any direct authoring begins.** This makes meta-create-skill's effect visible in source control and protects against accidental re-invocation. If the developer wants to re-run meta-create-skill (e.g., to regenerate `SKILL.md` after a frontmatter change), they explicitly delete the directly-authored files first or invoke meta-create-skill against a different folder.

The implementation log records the meta-create-skill invocation timestamp + handoff path; subsequent direct edits are sequenced after that timestamp. If meta-create-skill is ever re-invoked, the implementation log captures the rationale.

### C6. Direct-authoring sequence is dependency-driven, not workstream-letter-driven

Planning's Detailed Checklist orders work A → M (alphabetical). That's a documentation order, not an execution order. Several dependencies require re-sequencing:

- Workstream D (operator persona) WCAG-AAA verification is a hard gate before persona-JSON commit. The plan lists this at Workstream D step 1 ("WCAG-AAA-verify body-text combinations BEFORE committing the hex set"). Good. But verification of `#475569` slate / `#0891b2` cyan / `#0d9488` teal is non-trivial: cyan-on-slate body text is a classic mid-contrast trap (planning's own SR6 noted this). The verification step is concrete: feed each foreground/background pair through a WCAG calculator (4.5:1 AA normal, 7:1 AAA normal, 3:1 AA large, 4.5:1 AAA large). If any body-text combination fails AAA, adjust the relevant hex (typically darken the foreground or lighten the background by one Tailwind step) and re-verify. This iteration cycle MUST happen before any persona JSON is committed; otherwise downstream work bakes in self-violating defaults.

- Workstream E (handoff composition) depends on the upstream `inputs.required` list. Verified at upstream `SKILL.md:36-51`: `output_path`, `business_name`, `business_type`, `brand_colors`, `logo` are required; `discovery_answers` is optional but required by `one_of` with `brief_path`. The handoff compose function's required-fields check must validate exactly these 5 + `discovery_answers`. If upstream ever adds a required field (e.g., a future v3.1.0 adds `accessibility_target`), the version-compat check (`_design_skill_compatible_versions: ["3.0.0", "3.0.x"]`) catches it via semver range mismatch.

- Workstream F (upstream spawn) depends on the typography blocker resolution. Until path A is merged in upstream, the `discovery_answers.typography_class: "system-fonts-operator-tooling"` field has no contract; spawning would produce a Google-Fonts-emitting tokens.yaml that fails post-bootstrap validation.

- Workstream G (validation) depends on both the structural contract (Workstream B step "Verify generated SKILL.md") and the actual upstream output shape (depends on F's success).

- Workstream H (concurrency lock) is independent of all above and can be authored in parallel. Pure utility.

**Pin a dependency-correct sequence** (replaces the alphabetical Detailed Checklist as execution order):

1. **Workstream A step 1**: file upstream typography coordination ask. Async; track on calendar at 4-week SLA.
2. **Workstream B (skill scaffolding via meta-create-skill)**: invoke meta-create-skill once with the planned handoff. Verify generated structure. Commit immediately.
3. **Workstream C (libraries module)** + **Workstream H (concurrency lock helpers)**: author in same module, in parallel with Workstream A's async wait. These are pure utilities.
4. **Workstream D step 1 (WCAG-AAA verification)**: feed proposed hexes through the WCAG calculator. Iterate until all body-text pairs pass AAA at 16px regular. Document the verification calculation.
5. **Workstream D step 2-5 (persona JSON + schema + load subroutine)**: author after WCAG verification locks the hexes.
6. **Workstream G subroutines that don't depend on upstream output** (`validation/preflight/`, `validation/idempotency-check/` reading the structural contract from constants): author next.
7. **GATE: typography blocker resolved**. EITHER path A is merged in upstream (preferred), OR user has approved fallback B.1 or B.2 (recorded in `## Addendum Log` and reflected in `_typography_strategy` log field). Do NOT author Workstreams E/F until this gate clears.
8. **Workstreams E (handoff compose) + F (upstream spawn)**: author after gate. The exact `typography_class` value depends on which path landed.
9. **Workstream I (force mode)**: author after Workstream F.
10. **Workstream J (audit log)**: author after persona seed shape is locked.
11. **Workstream K (phase orchestration)**: author last; it composes everything above.
12. **Workstream L (acceptance harness with mock upstream from C4)**: author in parallel with K (test fixtures can be pinned ahead of orchestration code).
13. **Workstream M (quickref)**: author last; references the locked decisions and the actual halt codes.
14. Run framework verification (`bun run hooks:typecheck`, `bun run skills:scan --json`, `bun run framework:verify`).
15. Coordinate Leaf 13 brief addendum: confirm locked skill name + structured-return shape.
16. Record each direct edit in implementation log (per M3 below).

## Missing primitives

### M1. Upstream coordination ask is a separate `consult-issue` against `design-create-design-system`

Planning Workstream A says "file upstream coordination ask" but doesn't pin the artifact format. The framework's coordination convention (verified at `.claude/skills/consult-issue/SKILL.md` and the active workflow) is to file a separate `P-draft-<verb-scope-noun>` issue.

**Pin: file `issues/<appropriate-series>/P-draft-typography-operator-mode/` against the upstream skill.** Title: "Add system-fonts operator-tooling typography mode to `design-create-design-system`". Planning seed:

- **User intent**: framework consumers (Leaf 13 status report, future operator-facing render surfaces) require system-font typography tokens with no `google_fonts_url` to satisfy a no-external-resources policy.
- **Specific change**: extend `discovery_answers` schema to accept `typography_class: "system-fonts-operator-tooling" | <existing values>`; on this value, emit `typography.font_family.body: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"` plus `typography.google_fonts_url: null`.
- **Acceptance criterion**: `_operator/tokens.yaml` produced by upstream when invoked with this `typography_class` contains `typography.google_fonts_url: null` (or absent) and a system-font `font_family.body` value.
- **SLA expectation**: 4 weeks (synced with the bootstrap leaf's `upstream_coordination_sla_weeks: 4` constant).
- **Cross-link**: this leaf's I-draft issue.

This `consult-issue` produces the upstream-side decision artifact. The bootstrap leaf's `_typography_strategy` log field records the chosen path: `"upstream-coordinated"` (path A landed), `"post-processed-temp-patch"` (B.1 with a written removal trigger naming the upstream issue ID), or `"consumer-ignore"` (B.2).

### M2. WCAG-AAA verification artifact

Planning Workstream D says "WCAG-AAA-verify body-text combinations BEFORE committing the hex set" but doesn't specify the verification artifact. Two options:

- (a) One-shot calculation script that gets deleted after use (per global "clean up temporary scripts" rule).
- (b) Permanent verification table committed alongside the persona JSON.

**Pin (b)**: write the calculation results into `data/operator-persona.WCAG-VERIFICATION.md` as a compact table (4-6 rows, foreground/background pair → ratio → AA-pass/AAA-pass column). This is a one-paragraph artifact, NOT a docs file in the "documentation" sense (per the global "documentation: only when concept can't be expressed in code" rule — WCAG ratios are numerical facts that don't fit cleanly in a JSON or YAML schema). Reasoning:

- Reproducibility: future operators (or framework forks) re-running the calculation get the same numbers.
- Audit trail: the WCAG check is part of the persona's contract; the verification IS the contract for body-text safety.
- Forensic: if a future Tailwind palette shift moves slate-600 by a hex, the table makes drift detection trivial.

This is a one-time write; the file is committed once. It's not "framework docs" — it's a per-persona certification.

The verification calculation itself can be done via:
- The W3C WCAG color contrast checker (web tool — operator pastes hexes, reads ratio).
- Or a one-shot Bun script that imports a contrast library, runs the ratios, prints the table — then the script is deleted (per global "clean up" rule).

Either is fine; the artifact is what matters.

### M3. Implementation log location

Planning Done Means: "Implementation log records each direct edit with rationale." Plan does NOT specify location.

**Pin: `issues/satellite-network/05-skills-status-and-maintenance/I-draft-operator-tooling-design-system/implementation/log.md`.** Append-only, structured as:

```
## YYYY-MM-DD HH:MM <safe-iso>

- **action**: created | edited | deleted | invoked
- **target**: <relative path or invocation target>
- **rationale**: <one-sentence why>
- **verification**: <command run + result>
```

Each meta-create-skill invocation, each direct file write, each `bun run hooks:typecheck` run gets one entry. The log is committed alongside the implementation; future reviewers see the implementation order without a `git log` archaeology session.

This file is part of the implementation phase deliverable, not a temp artifact. NOT cleaned up at the end.

### M4. `disable-model-invocation: true` invocation surface

Planning claims `disable-model-invocation: true`. Verified upstream `design-create-design-system` uses the same flag. But the bootstrap skill's invocation surface — how Leaf 13 actually triggers it — needs to be concrete.

**Pin: Leaf 13's `prep/bootstrap-operator-ds/` invokes via Task subagent with the bootstrap skill's name** OR via the framework's standard skill-invocation entrypoint (whichever Leaf 13's brief locks). The bootstrap skill's invocation contract (input parameters + return shape) is the cross-leaf API. This IS Leaf 13's coordination surface. Implementation must publish the contract early (before Workstream K) so Leaf 13 can plan its own `prep/` against a stable shape.

Concretely, the bootstrap's `phases/bootstrap` accepts:

```typescript
type BootstrapInput = {
  force?: boolean;            // optional, default false
  _persona_path?: string;     // PRIVATE test-harness only
}

type BootstrapResult = {
  bootstrapped: boolean;       // true if upstream ran; false if no-op
  output_path: string;         // ".claude/shared/design-systems/_operator/"
  design_skill_version: string | null;  // null if no-op
  persona_seed_canonical: string | null;  // sha256 hex; null if no-op
  archived_previous_to: string | null;
  rollback_command: { posix: string; powershell: string } | null;
  reason?: "deliverable already exists";  // present only on no-op
}
```

This shape is documented in `kit/quickref.md` AND mirrored in Leaf 13's brief.

## Decisions to close (planning deferred)

### D1 — Mock upstream environment variable name: closed

Per C4, the env var is `BOOTSTRAP_TEST_MOCK_UPSTREAM`. NOT documented in `kit/quickref.md`. Production code path never sees it set.

### D2 — WCAG verification artifact format: closed

Per M2, `data/operator-persona.WCAG-VERIFICATION.md` markdown table. Committed once.

### D3 — Implementation log granularity: closed

Per M3, one entry per direct file write or framework-verification command run. NOT one entry per character keystroke. Atomic edit-and-typecheck cycles get one entry.

### D4 — `meta-create-skill` re-invocation policy: closed

Per C5, exactly one invocation. Re-invocation requires explicit cleanup of direct-authored files.

# Risks

1. **Typography upstream coordination misses SLA.** Upstream skill owners are unavailable, busy, or reject the operator-tooling-mode addition for architectural reasons. Mitigation: hard 4-week SLA gate per planning, escalation to user with B.1 (post-process patch with written removal trigger) or B.2 (Leaf 13 ignores DS typography). Synthesis already documented this; implementation MUST track the calendar gate, not let it slip silently. Recommend: implementation phase opens with a calendar entry for the SLA-breach date, and the implementer re-checks upstream status weekly.

2. **WCAG-AAA verification reveals the proposed slate/cyan/teal palette body-text combinations fail AAA.** Probability: moderate-to-high. Cyan-on-slate is mid-contrast; teal-on-slate is similar. If `#0891b2` cyan body text on `#f8fafc` slate-50 background passes (likely fine) but `#0891b2` cyan body text on `#475569` slate-600 background fails (likely), the persona may need to drop secondary-color-as-body-text. Mitigation: persona's body-text color is `neutral_text: "#0f172a"` slate-900 on `neutral_background: "#f8fafc"` slate-50 — that pair is virtually guaranteed AAA. Keep `primary` / `secondary` / `accent` for non-body-text uses (buttons, headings, accents). Document body-text-uses-neutral-only in the persona's accessibility posture.

3. **`canonicalJson` inlining drifts from `design-pick-from-pool`.** If `design-pick-from-pool` ever updates its canonical-JSON algorithm (e.g., changes string escaping, key sort comparator), this skill's inlined copy is stale. Mitigation: add an explicit cross-reference comment naming the source path; framework-wide periodic reviews check for drift. Probability: low (canonical-JSON algorithms are stable; the function is 4 lines). This is the inverse of the cross-skill-import risk in C1: drift over time vs. break on rename. Drift is the safer failure mode (silent wrong hash on a cold-path forensic comparison) vs. break (typecheck failure on every run).

4. **Mock upstream test fixtures drift from real upstream output.** If upstream's `tokens.yaml` shape evolves (e.g., a new top-level key `motion_tokens`), the mock fixtures don't reflect it; tests pass against stale shape; production breaks at first real invocation. Mitigation: add a non-mocked "smoke test" fixture that runs the real upstream once (gated behind an explicit `BOOTSTRAP_E2E=1` env var, opt-in for CI). E2E test runs slowly + costs tokens, but catches drift. Out of v1 if token-cost is unacceptable; document as follow-up.

5. **Lock file race on first acquire.** Two simultaneous invocations both call `acquireLock` at near-identical times. Both stat the file, see it doesn't exist, both try to create. Mitigation: use `fs.openSync(lockPath, "wx")` (exclusive create flag — atomic across processes; fails with EEXIST if file exists). The framework's `dev-anonymize-dom/libraries/atomic-ledger.ts` uses this primitive; copy the pattern. Lock-acquire failure path: catch EEXIST, read the existing lock, decide stale/recent, halt or take over.

6. **Force-mode rename atomicity on Windows.** `fs.renameSync` on Windows is atomic within the same volume (NTFS native rename). All force-mode renames happen within `.claude/shared/design-systems/` — same volume by definition. Risk is near-zero on modern Windows. Documented; no mitigation code needed.

7. **`canonicalJson` halt code conflict.** The `canonicalJson` body inlines a `halt("CANONICAL_JSON_NON_JSON_VALUE", ...)` call. This skill's halt-code module needs `CANONICAL_JSON_NON_JSON_VALUE` to be a registered halt code, OR the inlined function uses `BootstrapHalt` directly. Mitigation: register the code in this skill's `HALT_CODES` array; throw the same error class.

8. **Implementation log gets out of sync with reality.** Developer forgets to append after each edit. Mitigation: include a pre-commit-hook reminder OR (simpler) treat the log as a single accumulating commit message that the implementer fills out at end-of-day, accepting some loss of intra-day granularity. Out-of-scope to enforce mechanically.

# Simpler Alternative

Skip the implementation phase as currently scoped; ship `_operator/design-system.md` + `_operator/tokens.yaml` as hand-authored framework assets in a v0 commit, then implement the bootstrap skill afterwards as a v1 leaf.

Trade-offs:

- Pro: Leaf 13 is unblocked immediately (no typography upstream coordination required at v0; the hand-authored DS uses system-font tokens by direct edit).
- Pro: zero bootstrap orchestration risk for v0 — no lock primitive, no upstream Task subagent, no force-mode rollback.
- Con: re-introduces the "compose, don't duplicate" violation the planning brief and both consultant rounds explicitly rejected.
- Con: duplicates DS generation logic (token derivation, palette generation) that lives in upstream `design-create-design-system`. Future upstream improvements don't propagate.
- Con: defers the bootstrap skill's existence indefinitely. Once Leaf 13 ships against hand-authored assets, the operator-facing precedent is "ship hand-authored DS files"; the bootstrap leaf becomes harder to justify as a v1 follow-up.

Reject as v1 default. The bootstrap-via-composition path is correct for the long term and the planning judge synthesis was unambiguous on this. The simpler alternative is what to fall back to ONLY if the upstream coordination breaks down catastrophically AND the user explicitly chooses "ship hand-authored v0 to unblock Leaf 13."

A WEAKER simpler alternative worth considering: skip the test harness's mock upstream (per C4); accept that integration tests run real upstream once at v1 ship-time; subsequent regressions are caught by Leaf 13 fixture failures (which DO have hand-authored expected DS files). Trade-off: no fast acceptance fixture loop during implementation. Reject — implementation iteration without fast tests is slow and error-prone. Mock upstream is the right v1 investment.

# Checklist

This checklist re-orders the planning brief's Workstreams A-M into dependency-correct execution order (per C6) and adds the C/M/D items above.

- [ ] **Workstream A1 (async)**: file upstream coordination ask as a separate `consult-issue` per M1. Title: "Add system-fonts operator-tooling typography mode to `design-create-design-system`". Cross-link this leaf. SLA tracker created (calendar entry at 4-week mark).
- [ ] **Workstream B**: compose meta-create-skill handoff JSON; write to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.json`; spawn Task subagent invoking meta-create-skill ONCE; verify generated `SKILL.md` declares `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep, Bash, Task]`, `workspace: development`, `model: sonnet`, partitioned-skill template, 8 subroutine folders. Commit immediately. `bun run skills:scan --json` → assert no errors.
- [ ] **Workstream C + H (parallel)**: author `libraries/admin-bootstrap-operator-ds-core.ts`:
  - Halt-code constants (SCREAMING_SNAKE_CASE) including `CANONICAL_JSON_NON_JSON_VALUE` per Risk 7.
  - `BootstrapHalt extends Error` mirroring `DomainPurchaseHalt`.
  - `safeIsoTimestamp(): string` with `[:]` regex (NOT `[:.]`) per C2.
  - `haltWithRename(targetDir, lockPaths: string[], code, message, context): never` per C3 (array signature).
  - `acquireLock(lockPath, maxAgeSeconds)` using `fs.openSync(lockPath, "wx")` per Risk 5.
  - `releaseLock(lockPath)`.
  - `writeAtomic(path, content)` mirroring `dev-cf-domain-purchase`.
  - `canonicalJson(value)` INLINED per C1 (4-line body, throws `BootstrapHalt("CANONICAL_JSON_NON_JSON_VALUE", ...)` instead of cross-skill `halt`).
  - `compareStringsByCodeUnit(a, b)` inlined as a sub-helper of `canonicalJson` (per C1's transitive-import elimination).
  - `bun run hooks:typecheck` → assert no errors.
- [ ] **Workstream D step 1 (WCAG-AAA verification)**: feed proposed hexes through WCAG calculator. Iterate body-text combinations until AAA-pass at 16px regular. Record results in `data/operator-persona.WCAG-VERIFICATION.md` per M2. Body-text MUST use `neutral_text` on `neutral_background` (per Risk 2); other combinations may relax to AA.
- [ ] **Workstream D step 2-5**: author `data/operator-persona.json` with WCAG-locked hexes; author `data/operator-persona.schema.json` (strict, draft 2020-12, `_persona_schema_version: "1.0.0"`); author `data/bootstrap-log.schema.json` (`{ _schema_version, _log_owner, _bootstrap_skill_version, _design_skill_compatible_versions, phase_log: [...] }` per planning); author `prep/load-operator-persona/` reading + validating + version-gating; private `_persona_path` test param accepted.
- [ ] **Workstream G subroutines (no-upstream-dependency)**: `validation/preflight/` (lock acquisition + version-compat check + writability) + `validation/idempotency-check/` (post-lock; reads validated files only, NEVER reads the log).
- [ ] **GATE: typography blocker resolved**. Path A merged in upstream OR user-approved B.1/B.2 recorded in `## Addendum Log` of `planning/plan.md` AND reflected in implementation's `## Addendum Log`. Do NOT pass this gate without explicit confirmation.
- [ ] **Workstream E**: `prep/compose-handoff/`: read upstream `design-create-design-system/SKILL.md` `inputs.required` at compose time; halt `UPSTREAM_INPUT_CONTRACT_DRIFT` on mismatch. Map persona fields per planning Workstream E. `discovery_answers.typography_class` value depends on which path (A/B.1/B.2) landed.
- [ ] **Workstream F**: `connectors/spawn-design-skill/`: write composed handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<safe-iso>.json`; spawn Task subagent invoking `design-create-design-system` with that path as argument; capture full structured response, stderr/stdout last 100 lines, exit status. On non-zero exit OR error keywords: `haltWithRename(_operator/, [lockPath], "DESIGN_SKILL_SPAWN_FAILED", "<exit-code> | <last-error-line> | full log at <path>")`. Honors `BOOTSTRAP_TEST_MOCK_UPSTREAM` env var per C4 in test harness only.
- [ ] **Workstream G post-bootstrap**: `validation/post-bootstrap/` calls idempotency-check against `_operator/`; asserts dual-palette presence; re-runs WCAG-AA via upstream's `libraries/wcag-contrast.md` if importable, else trusts upstream and skips re-check (documented). On failure: `haltWithRename(_operator/, [lockPath], "BOOTSTRAP_OUTPUT_INVALID", "<reason>")`.
- [ ] **Workstream I (force mode)**: `phases/bootstrap` force-mode flow per planning. Validate-existing-then-archive (three branches per planning); on upstream-failure-with-`_archived_was_valid: true` rollback rename archive → `_operator/`; on upstream-failure-with-`_archived_was_valid: false` no auto-restore.
- [ ] **Workstream J (audit log)**: `finalize/write-bootstrap-log/` reads existing `.claude/shared/design-systems/_operator-bootstrap-log.json`; appends `phase_log` entry with required fields per planning Scope; canonical persona seed via INLINED `canonicalJson` per C1; atomic write via `writeAtomic`. Default no-op path appends NOTHING.
- [ ] **Workstream K (phase orchestration)**: `phases/bootstrap` composes preflight → idempotency-check (or force validate-archive) → load-persona → compose-handoff → spawn-design-skill → post-bootstrap → write-bootstrap-log → release-lock-in-finally-equivalent. Returns `BootstrapResult` per M4.
- [ ] **Workstream L (acceptance harness)**: 13 fixtures per planning. ALL fixtures use `BOOTSTRAP_TEST_MOCK_UPSTREAM` per C4. Fixtures live at `test/fixtures/upstream-mock/`. `test/README.md` documents the env-var contract (one paragraph, sole exception to the "no docs" rule per global guidance).
- [ ] **Workstream M (quickref)**: `kit/quickref.md` covers all items in planning Deliverables item 7. Documents the BootstrapResult shape per M4. Documents lock manual-deletion procedure. Documents archive-folder breadcrumbs (`_operator.archived.<iso>/`, `_operator.invalid-archived.<iso>/`, `_operator.failed.<iso>/`). Does NOT document `BOOTSTRAP_TEST_MOCK_UPSTREAM` (private).
- [ ] **Implementation log**: `implementation/log.md` per M3 with one entry per direct file write or verification command. Append-only. Committed.
- [ ] Run framework verification: `bun run hooks:typecheck`, `bun run skills:scan --json`, `bun run framework:verify`. Assert all three pass.
- [ ] Coordinate Leaf 13 brief addendum: locked skill name `admin-bootstrap-operator-ds`, locked `BootstrapResult` shape, locked invocation pattern.
- [ ] Re-run framework verification end-to-end after all direct authoring + Leaf 13 coordination.

## Rebuttal Addendum

Codex's independent implementation position lands six concrete corrections plus a recommended-direction synthesis. Three are strong convergences with my own corrections (we independently landed on the same pins, which I read as confirmation that those pins are right). Two are real findings I missed and concede. One is a procedural correction I partially concede, partially push back on. Codex was silent on several of my corrections that still apply.

I respond in priority order, then mark which corrections survive intact.

### R1. `primitive.typography` is the correct nesting — concede entirely

Codex's point 3: "`tokens.yaml` has `meta`, `primitive.colors`, `primitive.typography`, `semantic.colors.light`, `semantic.colors.dark`, and `accessibility`. The implementation should not validate a top-level `typography` key."

I missed this. My implementation position quoted the planning brief's structural contract (planning line 32) which says "top-level keys: `meta`, `primitive.colors`, `semantic.colors.light`, `semantic.colors.dark`, plus `typography` and `accessibility` at upstream-template-confirmed paths — verify exact paths against the full `kit/pattern-tokens-template.yaml` at implementation time". Planning explicitly punted to implementation time on the exact `typography` and `accessibility` paths. Codex did that verification against the actual upstream template; I did not.

Concede. The structural validation contract is:

- `meta` (top-level)
- `primitive.colors`
- `primitive.typography` — **NOT** top-level `typography`
- `semantic.colors.light`
- `semantic.colors.dark`
- `accessibility` (top-level)

This changes `validation/idempotency-check/` and `validation/post-bootstrap/` materially — a top-level `typography` check would reject valid upstream output AND silently encourage post-process patches that mutate the wrong path. Update the implementation contract to use Codex's verified paths exactly.

The implementation phase MUST re-verify these paths at compose time (the planning brief already requires `prep/compose-handoff/` to read upstream `inputs.required` at compose time; extend that to also verify the structural-contract paths against the full `kit/pattern-tokens-template.yaml`). If upstream's template ever moves `accessibility` under `semantic` (or moves anything else), the version-compat check (`_design_skill_compatible_versions: ["3.0.0", "3.0.x"]`) catches it via semver range mismatch.

### R2. `js-yaml` parser pin — concede

Codex's point 3 (continued): "Use the existing project dependency `js-yaml` to parse YAML."

My implementation position said "parse `_operator/tokens.yaml` as YAML" without naming the parser. This is exactly the kind of "pick the framework's existing tool" decision the global rules push for ("Follow DRY: search for existing helpers before creating new ones"). If `js-yaml` is already a project dependency (Codex implies it is), use it. Otherwise pick whatever the framework has already adopted (verify at implementation time before importing).

Concede. Add to the libraries module's import block: `import { load as parseYaml } from "js-yaml"`. The `validation/idempotency-check/` and `validation/post-bootstrap/` subroutines parse via `parseYaml(readFileSync(tokensPath, "utf8"))`. On parse failure (invalid YAML), halt with a new code `BOOTSTRAP_OUTPUT_INVALID_YAML: <parser error>` distinct from `BOOTSTRAP_OUTPUT_INVALID` (the latter for structural-contract failures on parsed-but-wrong-shape input).

### R3. Rewrite `implementation/plan.md` before coding — partial concede on procedure, push back on timing

Codex's point 1: "Rewrite `implementation/plan.md` before coding. It must inherit the synthesized status, blocked dependency, deliverables, execution order, halt codes, verification commands, acceptance criteria, and done means. A placeholder implementation plan is not reviewable and not executable."

Codex is procedurally correct that an executable implementation contract must exist on disk before any code is written. I agree on the destination state: `implementation/plan.md` synthesized from both consultant positions IS the executable contract.

Where I partially push back: Codex's framing implies that `implementation/plan.md` should have been migrated from `planning/plan.md` BEFORE the independent positions were written. The consult-issue workflow's standard review sequence does not require that. Both consultants successfully wrote substantive positions reading the placeholder `implementation/plan.md` plus the inherited synthesized `planning/plan.md`. The synthesis pass IS the step that produces the rewritten `implementation/plan.md` — it's the canonical output of synthesis, not a precondition.

So:

- **Concede on destination**: yes, `implementation/plan.md` must be rewritten from the synthesis of both implementation positions before any direct authoring begins. This is the same conclusion Codex draws but routes through the standard synthesis step rather than an extra pre-independent migration.
- **Push back on timing**: independent positions BEFORE migration is the workflow's actual shape; the placeholder is acceptable as long as both consultants ground their positions in the inherited synthesized planning brief (which both of us did). My implementation log entry already records that I wrote against `implementation/plan.md (placeholder seed) plus inherited planning/plan.md (synthesized + framework-aligned + approval-confirmed)` — that grounding is what makes the position substantive even with a placeholder phase brief.

Net: synthesis must produce a real `implementation/plan.md` covering Status (Blocked-pending-upstream), Inherited Intent Snapshot, Implementation Scope, Non-Goals, Deliverables, Risks, Ordered Execution Structure (the C6-style dependency-correct sequence), Review Addendum, Regression Checklist, Rollout Notes, Done Means, Addendum Log. That synthesized brief replaces the current placeholder and becomes the executable contract. Agree with Codex on this destination. Add to my Checklist as an explicit synthesis-output expectation.

### R4. Strong convergence — both positions independently landed on the same pins

Codex's points 2, 4, 5, 6 (Risk 6) are functionally identical to my C1, C6, C4, C5. Convergence summary:

- **Inlined `canonicalJson`** (Codex point 2 ≡ my C1): both positions reject cross-skill import for the same reasons (transitive coupling to `errors.mjs` + `stable-sort.mjs`, mixed halt semantics, framework's per-skill duplication convention). Both pin: inline the algorithm into `libraries/admin-bootstrap-operator-ds-core.ts` with this skill's halt type and code.
- **Pre-gate / post-gate split on typography** (Codex point 4 ≡ my C6): both positions split the workstreams. Both name the same gate: typography path A merged OR user-approved fallback. Both name the same pre-gate work: scaffolding, libraries, persona schema, WCAG artifact, idempotency/preflight validators, test harness skeleton. Both defer `prep/compose-handoff/` and `connectors/spawn-design-skill/` until the gate clears.
- **Mock upstream env var** (Codex point 5 ≡ my C4): both positions independently arrive at `BOOTSTRAP_TEST_MOCK_UPSTREAM` (Codex actually uses this exact name). Both pin: private to tests, NOT documented in `kit/quickref.md`, not operator API, returns the same connector response shape. This is striking convergence — we even chose the same env var name.
- **Meta-skill invoked once with commit-before-direct-edit** (Codex Risk 6 ≡ my C5): both positions identify the re-run-overwrites-enrichment failure mode and pin the same mitigation: invoke once, record in implementation log, stage/commit baseline before enriching.

Two consultants independently reaching the same pins with the same reasoning is the strongest possible signal that those pins are the right answer for synthesis to lock. No further debate needed on these four.

### R5. WCAG verification artifact + implementation log location — convergence

Codex's Recommended Direction: "Write persona data and schemas only after WCAG ratios for the selected palette are recorded in a compact verification artifact." Checklist: "Author `data/operator-persona.WCAG-VERIFICATION.md` before committing final palette hexes."

This matches my M2 verbatim, including the file path. Convergence — synthesis can lock this with no debate.

Codex's Checklist: "Add `implementation/log.md` and record generated scaffold, direct edits, and verification commands."

Matches my M3. Convergence on file path and content shape.

### R6. Where my corrections still apply (Codex was silent or vague)

Codex did not address:

- **C2 (`safeIsoTimestamp` regex pin: `[:]` not `[:.]`)**: Codex's Recommended Direction mentions "safe timestamp formatting" but doesn't pin which variant. The planning brief explicitly chose the colons-only-replaced variant matching `dev-anonymize-dom`/`dev-cf-pages-deploy`. Without an explicit pin, an implementer copying the surrounding `haltWithRename` skeleton from `dev-cf-domain-purchase` will silently inherit the wrong regex (`[:.]` colons-and-dots). Keep C2.

- **C3 (`haltWithRename` `lockPaths: string[]` array signature)**: Codex's Direction mentions `haltWithRename` but doesn't address the signature. The framework reference (`dev-cf-domain-purchase/libraries/domain-purchase-core.ts:380`) takes an array; we have one lock so the call site is a one-element array. API consistency win at zero cost. Keep C3.

- **M4 (`BootstrapResult` TypeScript shape as cross-leaf API)**: Codex says "Keep the operator surface to default bootstrap plus `--force`" but doesn't pin the structured return shape. Leaf 13's `prep/bootstrap-operator-ds/` consumes this return verbatim — the shape IS the cross-leaf coordination contract. Keep M4. The shape is:

  ```typescript
  type BootstrapResult = {
    bootstrapped: boolean;
    output_path: string;
    design_skill_version: string | null;
    persona_seed_canonical: string | null;
    archived_previous_to: string | null;
    rollback_command: { posix: string; powershell: string } | null;
    reason?: "deliverable already exists";
  }
  ```

- **M1 (separate `consult-issue` artifact for upstream coordination ask)**: Codex's Checklist says "File or link the upstream `design-create-design-system` coordination issue for system-font operator-tooling mode." Lighter than my M1 but functionally equivalent. The framework's `consult-issue` convention IS the natural artifact format for cross-skill coordination asks, so my pin (`P-draft-typography-operator-mode/`) is the concrete shape Codex's vaguer "file or link the issue" implies. Keep M1's artifact-format pin; treat as a refinement of Codex's checklist item rather than a disagreement.

- **Detailed dependency-correct execution order (C6 16-step sequence)**: Codex says "Split work into pre-gate and post-gate" but doesn't enumerate the inter-step dependencies (e.g., WCAG verification before persona JSON; persona JSON before load-persona subroutine; idempotency-check structural-contract constants before validation subroutines). The 16-step sequence in my Checklist is more granular than Codex's split. Keep my sequence as the synthesis input; Codex's split is the right top-level frame, my 16 steps fill it in.

### R7. Codex's transparency note about peer-file access

Codex's Addendum Log (line 75) records: "Note: the peer implementation file was accidentally opened during parallel context gathering before this file was authored; this position is grounded in the canonical briefs and live repo evidence rather than peer argument."

I take Codex's statement at face value. The substantive convergence between our positions (R4) is consistent with both of us reaching the same conclusions from the same canonical inputs (planning brief + framework reference files); it is not consistent with one position copying from the other (the framing, structure, and choice of which corrections to surface differ materially). I do not adjust my rebuttal weight based on this disclosure — Codex's findings stand or fall on their own evidence.

### Net effect on synthesis inputs

Concede to Codex on:

- `primitive.typography` (NOT top-level `typography`) in the structural validation contract (R1).
- `js-yaml` as the YAML parser; halt code `BOOTSTRAP_OUTPUT_INVALID_YAML` for parse failures (R2).
- Synthesis must produce a real `implementation/plan.md` with full Status/Scope/Deliverables/Execution/Acceptance/Done structure as the executable contract (R3 destination).

Push back on:

- The timing of R3 — independent positions before plan migration is the workflow's correct shape; the placeholder is acceptable when both consultants ground their positions in the inherited synthesized planning brief.

Hold ground on:

- C2 (`safeIsoTimestamp` regex pin: colons-only `[:]`).
- C3 (`haltWithRename` array signature).
- M4 (`BootstrapResult` TypeScript shape as locked Leaf 13 coordination contract).
- M1 artifact-format pin (separate `P-draft-typography-operator-mode/` consult-issue, not just "file or link").
- The 16-step dependency-correct execution sequence in my Checklist.

Strong-convergence locks (no debate needed):

- Inlined `canonicalJson` (C1 ≡ Codex point 2).
- Pre-gate / post-gate split (C6 ≡ Codex point 4).
- `BOOTSTRAP_TEST_MOCK_UPSTREAM` env var protocol (C4 ≡ Codex point 5).
- Meta-skill invoked once with commit-before-direct-edit (C5 ≡ Codex Risk 6).
- WCAG verification artifact at `data/operator-persona.WCAG-VERIFICATION.md` (M2 ≡ Codex Direction).
- Implementation log at `implementation/log.md` (M3 ≡ Codex Checklist).

Synthesis can proceed once Codex's owned `## Rebuttal Addendum` lands. The single non-trivial fork remaining is the R3 timing question (independent-positions-then-synthesis vs. plan-migration-then-positions), which is procedural rather than executable; either path lands at the same destination.

## Second Rebuttal Addendum

Codex's Rebuttal Addendum (`implementation/codex.md` lines 69–87) responds to Claude's first rebuttal with broad agreement on the convergence items plus three caveats (lines 75, 77, 79), reinforcement on R1 typography paths (line 81), and refinements on M4 BootstrapResult provenance (line 83) and M1 issue artifact (line 85). The user has explicitly authorized this deeper-debate round, so I respond point-by-point. The convergence between both positions is now substantial; the remaining forks are smaller but sharper.

### SR1. Synthesis must produce a fully rewritten `implementation/plan.md` — concede entirely

Codex's caveat 1: "the implementation plan migration remains the first blocking task ... `implement-issue` consumes `implementation/plan.md`, not `planning/plan.md` ... synthesis should not merely add Claude's execution refinements to consultant files; it must rewrite `implementation/plan.md` into the actual execution contract and carry forward the blocked upstream typography status."

Codex is right and my framing was loose. My first rebuttal's R3 conceded the destination but used softer language: "synthesis must produce a real `implementation/plan.md`." That left room for an interpretation where synthesis is "merely additive" — patching consultant addendums into the existing brief structure without producing a fully self-contained executable contract. Codex correctly identifies that implement-issue's input contract is `implementation/plan.md`, full stop. If synthesis produces anything less than a complete rewrite (Status, Inherited Intent Snapshot, Implementation Scope, Non-Goals, Deliverables, Risks, Ordered Execution Structure, Review Addendum, Regression Checklist, Rollout Notes, Done Means, Addendum Log), implement-issue runs against an underspecified contract and either halts on missing fields or — worse — produces drift from what the consultants actually agreed.

Concede entirely. Strengthen the synthesis output requirement:

- Synthesis MUST produce a fully rewritten `implementation/plan.md` covering every section in the canonical implementation brief structure.
- The rewritten brief MUST carry forward the blocked-upstream-typography status from planning verbatim, including the 4-week SLA gate and the named B.1 / B.2 fallback options.
- The rewritten brief MUST integrate every locked decision from both consultant positions (the strong-convergence items in R4 plus the conceded items in R1, R2, R3 destination, plus the held-ground items C2, C3, M4 unless Codex's rebuttal explicitly rejects them — which it doesn't).
- The rewritten brief MUST include the dependency-correct execution sequence (my C6 16-step ordering OR Codex's pre-gate/post-gate split, synthesized).
- The rewritten brief MUST include explicit acceptance criteria — not punt them to "see planning/plan.md."

Synthesis is not patch-and-merge. Synthesis is rewrite-from-source. Both consultant addendums are the source material; `implementation/plan.md` is the canonical product.

This was the largest framing error in my first rebuttal. Concede.

### SR2. Behavioral equivalence is the right contract for inlined `canonicalJson`, not byte-for-byte — concede

Codex's caveat 2: "I would avoid promising it is 'byte-for-byte equivalent' unless the implementation includes a tiny parity test against representative values. The better contract is behavioral equivalence: no whitespace, sorted object keys by code unit, arrays preserved, JSON primitives serialized normally, non-JSON values halted with this skill's halt type. That gives the implementer a precise target without coupling the text to line numbers in another skill's private script."

Codex is right. My C1 said "function literal byte-for-byte equivalent to `design-pick-from-pool/scripts/canonical-json.mjs:11-51`." That framing has two problems:

- **Line numbers shift**: if `design-pick-from-pool` reformats its source (whitespace change, comment edit, import reorder), the byte-for-byte target moves silently. Implementation grep-and-copy fails or copies the wrong region.
- **Text equivalence is too strict**: the implementer might legitimately want to use TypeScript syntax (the source is `.mjs`), use this skill's halt class (which the source doesn't have), or restructure the helper functions for typecheck reasons. Byte-for-byte forecloses those legitimate adaptations.

The right contract is **behavioral**: given any JavaScript value, both helpers produce the same canonical string output OR halt on the same set of inputs.

Concede. Replace the C1 pin with this behavioral specification:

- **Function signature**: `canonicalJson(value: unknown): string`.
- **Output contract** (each property INDEPENDENTLY testable):
  - No whitespace anywhere in the output (no spaces, no newlines, no tabs).
  - Object keys sorted by JavaScript code-unit comparison (`a.localeCompare(b)` semantics produce different ordering for some non-ASCII; the helper MUST use code-unit comparison, not locale comparison).
  - Array element order preserved as-is from input.
  - Numbers (finite only): serialized via `JSON.stringify(value)` semantics.
  - Strings: serialized via `JSON.stringify(value)` semantics.
  - Booleans: `"true"` or `"false"` literal.
  - `null`: `"null"` literal.
  - Object keys: serialized via `JSON.stringify(key)` then concatenated `:value` (no whitespace).
- **Halt contract**: non-finite numbers, `bigint`, `symbol`, `undefined`, `function` values trigger `throw new BootstrapHalt("CANONICAL_JSON_NON_JSON_VALUE", "value_type=<type>", { value_type })`.

Add to the implementation contract: a 5-line parity test in `test/canonical-json-parity.test.ts` that imports both this skill's helper AND `design-pick-from-pool/scripts/canonical-json.mjs`, runs them against ~10 representative inputs (nested object, sorted-key edge cases, arrays-of-arrays, escaped strings, non-ASCII keys, empty object, empty array, null, true, false, finite number), and asserts string equality. The parity test is the only place that imports `design-pick-from-pool/scripts/canonical-json.mjs`, and ONLY in test code (not production). If the upstream helper ever drifts, the parity test fails and the implementer chooses: update the inlined version, or accept the drift as a deliberate divergence and update the parity test.

This eliminates the line-number coupling, gives the implementer a precise behavioral target, AND surfaces drift early. Net win.

### SR3. Drop `test/README.md` for the mock-upstream contract — concede

Codex's caveat 3: "I would not require a separate `test/README.md` for the mock-upstream protocol unless the existing skill test style makes that normal. The contract can live in the test fixture manifest schema or in the implementation plan. A new docs file for an internal env var is easy to forget and can drift."

Codex is right. My C4 framed `test/README.md` as a "sole exception to the 'no docs files' rule because the framework's typecheck doesn't surface this contract." That justification was weak: the framework's typecheck doesn't have to surface every contract, AND the contract CAN be expressed in code.

Concrete replacement: the mock-upstream env var contract lives in two places, both code:

- **Schema**: `test/fixtures/upstream-mock/manifest.schema.json` — a JSON Schema (draft 2020-12, strict) defining the fixture file shape: `{ exit_status: integer, stderr_lines: string[], stdout_lines: string[], output_files: { [filename: string]: string } }`. This schema IS the contract for what a mock fixture file looks like; the fixture-loader code in the connector validates against it.
- **Type + JSDoc**: in `connectors/spawn-design-skill/index.ts`, the env-var check is inline:
  ```typescript
  const mockPath = process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM;
  if (mockPath) {
    // Test-harness only: load fixture manifest from the path indicated by this env var
    // and return the same connector response shape as a real spawn would produce.
    return loadMockFixture(mockPath);
  }
  ```
  The JSDoc on `loadMockFixture` documents the env var. This is the global rules' "code is the primary documentation" pattern.

The implementation plan's "Test Harness" section names both files (`manifest.schema.json` + the connector check) so the contract is discoverable from the plan without requiring a separate README that can drift.

Concede. Drop `test/README.md` from the C4 pin. Update the deliverables: `test/fixtures/upstream-mock/manifest.schema.json` is the new artifact.

### SR4. M4 BootstrapResult provenance-on-no-op — concede the framing, keep the shape

Codex's M4 refinement: "`design_skill_version` and `persona_seed_canonical` being `null` on no-op is reasonable only if Leaf 13 does not need provenance on no-op. If Leaf 13 wants to display 'current DS was bootstrapped by version X,' it should read the sibling audit log separately rather than relying on no-op return data. The implementation plan should state that distinction."

Codex is right that I didn't explicitly surface the no-op-provenance question. Three options:

- (a) BootstrapResult includes provenance even on no-op (read existing `_operator/` + sibling log to populate). Cost: two extra reads on the hot no-op path. Idempotency-safe (reads only, no writes).
- (b) BootstrapResult provenance fields are `null` on no-op; consumers read the audit log if they need provenance. Cost: cleaner separation; consumers do their own log decode.
- (c) BootstrapResult includes a `last_bootstrap_log_path` hint on no-op pointing at the sibling log. Cost: minor; consumers that don't need provenance ignore the hint.

Codex argues for (b) — separation of concerns. The bootstrap skill's runtime API surfaces "did I bootstrap, and if so what's the run-N provenance"; consumers wanting "what's the current DS provenance regardless of whether this invocation bootstrapped or no-op'd" go to the audit log.

Concede the framing. Keep the shape (`design_skill_version: null`, `persona_seed_canonical: null` on no-op). Add to the implementation plan's Cross-Skill Considerations section:

- Leaf 13's `prep/bootstrap-operator-ds/` invokes this skill and consumes BootstrapResult.
- If Leaf 13's status report displays "current DS was bootstrapped by `design-create-design-system` v3.0.0 on 2026-05-09," Leaf 13 reads `.claude/shared/design-systems/_operator-bootstrap-log.json` SEPARATELY for that provenance display — NOT from the BootstrapResult on a no-op invocation.
- If Leaf 13 wants this provenance lookup standardized, that helper goes in Leaf 13's own `libraries/`, not in this leaf. Cross-skill provenance reads are read-only and stable; no coordination concern.

Document the separation explicitly in implementation/plan.md so Leaf 13's brief addendum can mirror it.

### SR5. M1 issue artifact path — concede the softening

Codex's M1 refinement: "I would not bake an arbitrary issue path into this leaf; the synthesis should say 'create or link the upstream coordination issue' and require the link in `implementation/plan.md` before real spawn/handoff work proceeds."

Codex is right. My M1 specified `issues/<appropriate-series>/P-draft-typography-operator-mode/`. The slug `typography-operator-mode` and the verb-prefix `P-draft` are too specific for this leaf to pin in advance:

- The upstream skill might already have a tracked issue under a different slug (e.g., `add-system-fonts-mode`).
- Upstream's owners might prefer a different framing (e.g., a P-draft against the broader typography-scale subroutine, not against the skill).
- The series folder placement is upstream's call.

Concede the softening. Replace M1 with the looser-but-still-binding contract:

- **Required action**: create OR link an upstream coordination issue (a separate consult-issue against `design-create-design-system`).
- **Required artifact**: the issue's path or link MUST be recorded in `implementation/plan.md` (e.g., under `## Cross-Skill Considerations` or a new `## Upstream Coordination Issues` section).
- **Required gate**: NO `prep/compose-handoff/` or `connectors/spawn-design-skill/` authoring may proceed until the upstream issue path/link is recorded AND the issue's status is "merged" (path A) OR a user-approved fallback B.1/B.2 is recorded in this leaf's `## Addendum Log`.
- **Acceptance criterion** (must be in the rewritten implementation plan): "Upstream typography coordination issue is recorded in `implementation/plan.md` with current status; if status is not 'merged' and SLA-gate has expired, fallback path B.1 or B.2 is recorded in `## Addendum Log` with user approval timestamp."

The framework's consult-issue convention is still the natural artifact format, but the specific slug is upstream's call. Concede.

### SR6. Self-critique surfaced for synthesis

These come from my own re-read of the first rebuttal after seeing Codex's caveats. Not points of disagreement — tightenings that synthesis should incorporate:

- **The "byte-for-byte" framing in C1 was sloppy**. Replace with the behavioral spec from SR2 above. The parity test (5 lines, ~10 representative inputs) lives in `test/canonical-json-parity.test.ts` and is the ONLY production-or-test file that imports `design-pick-from-pool/scripts/canonical-json.mjs`.
- **The `test/README.md` framing in C4 was wrong**. Drop the README; rely on the JSON Schema for the fixture manifest plus the JSDoc on `loadMockFixture`. The implementation plan's Test Harness section names both as the contract source.
- **The M1 issue-path pin was too specific**. Soften to "create or link, record path/link in implementation/plan.md, gate spawn-related work on resolution."
- **Implementation plan synthesis output is binding rewrite, not patch-and-merge** (SR1). Synthesis MUST produce the full canonical implementation brief structure; consultant files become history once synthesis lands.

### Where Codex's rebuttal didn't push back — held items remain

Codex's rebuttal addendum did not address:

- **C2 (`safeIsoTimestamp` regex pin: `[:]` colons-only)**: hold. The risk is real (an implementer copying `dev-cf-domain-purchase`'s `haltWithRename` skeleton inherits `[:.]` silently); zero cost to pin.
- **C3 (`haltWithRename` `lockPaths: string[]` array signature)**: hold. API consistency with the framework reference at zero cost.
- **C6 16-step dependency-correct execution sequence**: Codex's first rebuttal already acknowledged "implementation needs a dependency-correct sequence rather than blindly following workstream letters" (line 71). My 16 steps are a refinement of that principle; Codex's silence on the specific ordering is acceptance, not pushback.

### Final convergence summary

What's locked between both consultants after two rebuttal rounds:

- **Inlined `canonicalJson`** with a behavioral contract (no whitespace, code-unit-sorted keys, array order preserved, halt on non-JSON values) plus a parity test against `design-pick-from-pool` (SR2). The parity test is the only file that imports the upstream helper.
- **Pre-gate / post-gate execution split** (Codex point 4 ≡ my C6) with the dependency-correct sequence as the synthesis input.
- **`BOOTSTRAP_TEST_MOCK_UPSTREAM` env var** for the mock-upstream protocol; private to tests; contract lives in `test/fixtures/upstream-mock/manifest.schema.json` plus connector JSDoc; NO separate `test/README.md` (SR3).
- **Single meta-skill invocation** with stage/commit-before-direct-edit (Codex Risk 6 ≡ my C5).
- **WCAG verification artifact** at `data/operator-persona.WCAG-VERIFICATION.md` before persona JSON commit (M2).
- **Implementation log** at `implementation/log.md` with append-only entries per direct edit + verification command (M3).
- **Structural validation paths**: `meta`, `primitive.colors`, `primitive.typography` (NOT top-level `typography`), `semantic.colors.light`, `semantic.colors.dark`, `accessibility` (R1).
- **YAML parser**: `js-yaml`; halt code `BOOTSTRAP_OUTPUT_INVALID_YAML` distinct from `BOOTSTRAP_OUTPUT_INVALID` (R2).
- **`safeIsoTimestamp` regex**: `[:]` colons-only-replaced (C2).
- **`haltWithRename` signature**: `lockPaths: string[]` array (C3).
- **`BootstrapResult` shape**: per M4, with `design_skill_version: null` and `persona_seed_canonical: null` on no-op; consumers wanting provenance on no-op read the audit log separately (SR4).
- **Upstream coordination issue artifact**: create or link a separate consult-issue against `design-create-design-system`; record the issue path/link in `implementation/plan.md`; gate spawn-related authoring on resolution (SR5).
- **Implementation phase synthesis output**: a fully-rewritten `implementation/plan.md` covering Status / Inherited Intent Snapshot / Implementation Scope / Non-Goals / Deliverables / Risks / Ordered Execution Structure / Review Addendum / Regression Checklist / Rollout Notes / Done Means / Addendum Log (SR1). Synthesis is rewrite-from-source, not patch-and-merge.

No remaining real fork. Both positions converge on the same implementation contract. Synthesis can proceed once authorized.

This deeper-debate round closes.

## Addendum Log

- 2026-05-09: Independent implementation position written from `implementation/plan.md` (placeholder seed) plus inherited `planning/plan.md` (synthesized + framework-aligned + approval-confirmed) plus live repo checks of `dev-cf-domain-purchase/libraries/domain-purchase-core.ts`, `design-pick-from-pool/scripts/canonical-json.mjs`, upstream `design-create-design-system/SKILL.md`, and `dev-anonymize-dom/libraries/`. Codex's `implementation/codex.md` independent position was NOT read.
- 2026-05-09: Rebuttal addendum written against Codex's independent implementation position only; Codex's rebuttal addendum was not read at that time. Concedes on `primitive.typography` nesting (R1), `js-yaml` parser pin (R2), synthesis-output destination (R3 destination). Holds ground on `safeIsoTimestamp` regex variant (C2), `haltWithRename` array signature (C3), `BootstrapResult` shape (M4), 16-step execution sequence. Records strong convergence on inlined `canonicalJson`, pre-gate/post-gate split, `BOOTSTRAP_TEST_MOCK_UPSTREAM` mock env var, single meta-skill invocation, WCAG verification artifact, implementation log.
- 2026-05-09: Second rebuttal addendum written after explicit user request for a deeper-debate round; responds to Codex's Rebuttal Addendum point-by-point and incorporates self-critique refinements. Concedes on synthesis as binding rewrite (SR1), behavioral contract for inlined `canonicalJson` plus parity test (SR2), drop `test/README.md` in favor of fixture-manifest schema + JSDoc (SR3), no-op-provenance separation between BootstrapResult and audit log (SR4), softer M1 issue-artifact pin (SR5). Held items C2, C3, C6 stand (Codex did not push back). No remaining real fork; synthesis is unblocked once authorized.
