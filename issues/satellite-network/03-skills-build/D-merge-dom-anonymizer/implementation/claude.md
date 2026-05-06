# Position

The planning brief is execution-ready. The implementation phase has eight non-trivial concerns the brief does not pin (and should not — they are HOW questions, not WHAT questions): concrete library choices and version pins, the meta-create-skill handoff JSON shape, the script execution order under file-mutation hazards, the per-site PRNG shared module, atomic-ledger primitive on Windows + Linux + macOS, parser round-trip byte stability, fixture-builder reuse, and the schemas-first / scripts-second / tests-third ordering that minimises rework. This position pins all eight, then walks the milestone-by-milestone execution path.

**Library choices (binding for this implementation):**

- `postcss@^8.4.49` — CSS parser. Bun-compatible, WHATWG-CSS-spec-aligned, no surprises.
- `postcss-selector-parser@^7.0.0` — handles every selector context (commas, pseudo-classes, `@supports`, escaped Tailwind classes including arbitrary-value brackets).
- `parse5@^7.2.1` — WHATWG-spec HTML parser with a serialiser that preserves byte semantics. Crucially, it tolerates and preserves the comment / whitespace / attribute-quote variants Astro emits without normalising them on serialise. Reject `node-html-parser` — it is faster but its serialiser normalises whitespace and attribute quoting, which busts byte-determinism.
- `@babel/parser@^7.26.0` + `@babel/traverse@^7.26.0` + `@babel/generator@^7.26.0` — JS AST. Wider syntax coverage than `acorn` (ES2024, JSX, TS) and the `generator` companion is the only round-trip-safe writer for the JS rewriting pass.
- AJV (already in `package.json`) for schema validation.
- No additional dependency for atomic ledger writes — use `fs.openSync(path, 'wx')` plus a `.lock` sentinel file pattern (cross-platform, no native bindings).

**Critical implementation invariants the brief implies but does not spell out for execution:**

1. Pass ordering is not just logical — it is a file-mutation race. Pass D (CSS class hash) mutates CSS bytes; pass E (directory rename) renames the parent; pass F (inner content-hash re-salt) reads the post-mutation post-rename file bytes. Each pass must complete and its mutations must be flushed to disk before the next pass enumerates files. No streaming overlap.
2. The two-hash idempotency check happens BEFORE any pass runs and BEFORE any file is opened for write — otherwise `DIST_DRIFT_DETECTED` is observed too late and partial mutations can leak.
3. The verify subroutine runs BEFORE summary + manifest emission. If verify fails, the failure-artifact path is written, NOT the success artifacts. The pipeline orchestrator owns this gate; emit-summary and emit-manifest themselves do not check verify state.
4. Reference-rewriting in passes E and F must be a single coordinated rewrite per file — open the HTML file once, apply both the directory-name substitution AND the inner-filename substitution against the same parsed AST, then serialise once. Two sequential parse-rewrite-serialise cycles per file doubles parse cost AND risks subtle drift between the two parses.
5. The per-site PRNG is a single shared helper module (`scripts/_lib/site-prng.ts`) consumed by class hash, inner re-salt, and DOM permutation. It MUST NOT be re-instantiated mid-pipeline; the seed-derivation must be a pure function called per-site with `(persona.id, niche, geography, seed, subkey)` and return both the bytes hash and a deterministic-stream PRNG handle.
6. The atomic ledger primitive is the highest-risk single file in this skill — get it wrong and parallel-per-site execution silently corrupts the network. Implementation: open `<ledger>.lock` with `O_EXCL` (Node `fs.openSync(p, 'wx')`), block-poll with backoff up to a configurable timeout (default 30s), do read-merge-write, fsync, release lock. No `proper-lockfile` dependency — its API surface is wider than needed and adds a transitive dep tree.

# Recommended Direction

Execute in five milestones. Each milestone has a clear handoff to the next; do not start milestone N+1 until milestone N's verification passes.

**Milestone 1 — Project dependencies and meta-create-skill handoff (no skill folder yet)**

Add the four parser deps to `package.json` with the version pins above. Run `bun install`. Compose the meta-create-skill handoff JSON at `.spec/meta-handoffs/dev-anonymize-dom.handoff.json` (deterministic location, not committed to skill folder). Handoff JSON shape:

```json
{
  "$schema": "handoff-v1",
  "objective": "Generate dev-anonymize-dom skill scaffolding",
  "inputs": {
    "name": "dev-anonymize-dom",
    "description": "<brief.description>",
    "output-type": "artifact",
    "process-steps": ["<11 steps from brief.creation-path.process-steps>"],
    "validation-checks": ["<9 checks from brief.creation-path.validation-checks>"],
    "subroutines": [
      "validation/post-anonymization",
      "phases/full-pipeline",
      "targeted/css-classes-only-diagnostic"
    ]
  },
  "outputs": {
    "log_path": ".spec/meta-handoffs/dev-anonymize-dom.log"
  }
}
```

Spawn a Task subagent invoking meta-create-skill with this handoff. Do NOT hand-author SKILL.md, the subroutine tree, or the quickref stub. Verify the generated skill shape (`_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, `output-type: artifact`, generated `allowed-tools`).

**Milestone 2 — Schemas + data files first (scripts depend on them)**

Schemas are the contract surface Leaf 9 and Leaf 11 will consume. Author them BEFORE scripts so script implementations can validate against the schema during development:

1. `schemas/anonymizer-summary.schema.json` — slim summary fields per scope item 6.
2. `schemas/anonymizer-report.schema.json` — full forensic manifest fields per scope item 7. Includes `dom_shape_hash`, `class_token_snapshot`, `source_dist_hash`, `output_dist_hash`, `seed_fingerprint`, `config_fingerprint`, `_anonymizer_version`, idempotency exclusion list applied, transformation counts.
3. `schemas/anonymizer-failure.schema.json` — failure artifact fields per scope item 8.
4. `schemas/class-name-map.schema.json` — optional reversibility map.
5. `data/generator-fingerprint-patterns.json` — externalised strip patterns. Load via `import` rather than `Bun.file()` so the patterns are statically available for tooling.
6. `data/idempotency-exclusions.json` — defaults `.DS_Store`, `.git*`, `_anonymizer_*`. Operator-extensible via network config field `idempotency_exclusion_extra`.

All schemas: draft 2020-12, `additionalProperties: false`, top-level `_schema_version: "1.0.0"`.

**Milestone 3 — Shared library + per-script transforms in dependency order**

Build the script tree bottom-up so each script can be unit-tested before being chained:

1. `scripts/_lib/site-prng.ts` — pure function `derivePRNG(persona, niche, geography, seed, subkey) -> {siteHash, stream}`. Exported as the single source of truth for per-site randomness. Subkey defaults to `dom-anonymizer:v1`.
2. `scripts/_lib/tree-hash.ts` — pure function `treeHash(distPath, exclusions) -> sha256`. Implements the pinned algorithm `sha256(sorted-list-of(<relative-path> || sha256(file-content)))` excluding pattern-matched files. Used for `source_dist_hash`, `output_dist_hash`, and the idempotency check.
3. `scripts/_lib/atomic-ledger.ts` — `readAndAppendLedger(ledgerPath, ownFilenames) -> {existing, conflicts}`. Implements the `O_EXCL` lock + read-merge-write + fsync + release pattern. Halts with `NETWORK_FILENAME_COLLISION` on conflicts.
4. `scripts/_lib/halt.ts` — typed error helpers: `haltDriftDetected`, `haltCollision`, `haltAmbiguousJS`, etc. Each throws a structured error with `error_code`, `error_context`, and the failed-pass identifier.
5. `scripts/strip-generator-fingerprints.ts` — parse with parse5, remove patterns from `data/generator-fingerprint-patterns.json`, return strip counts per pattern.
6. `scripts/hash-css-classes.ts` — postcss + postcss-selector-parser to enumerate; frequency count; mapping with PRNG tie-breaker; rewrite CSS rules + HTML `class=""` + SVG `class=""` + SVG `<style>` + JS class APIs (via @babel/traverse). Halt on ambiguous JS construction with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` plus file path + AST node location.
7. `scripts/hash-asset-filenames.ts` — directory rename + reference rewriting (HTML `<link>`, `<script>`, `<img>`, CSS `url()`, JS dynamic imports).
8. `scripts/re-salt-inner-content-hashes.ts` — walk renamed asset directory, recompute `<basename>.<sha8(post-mutation-bytes + site-seed)>.<ext>`, rewrite references in lockstep.
9. `scripts/permute-non-semantic-dom.ts` — OFF by default; allow-listed contexts only; halt with `PERMUTATION_BREAKS_SEMANTIC` on `:first-child`/`:last-child` dependencies.
10. `scripts/emit-summary.ts`, `scripts/emit-manifest.ts`, `scripts/emit-failure.ts` — each validates against its schema before write; halts with `*_INVALID` on validation failure.
11. `scripts/run-pipeline.ts` — orchestrator. No try/catch wrapping the pipeline (halt-on-failure means halt). The orchestrator's only catch is at the top level, where a caught error triggers: rename `dist/` to `dist.failed.<ISO-timestamp>/`, call `emit-failure`, exit `PIPELINE_FAILED`.

**Milestone 4 — Subroutines + acceptance harness**

1. Author the three subroutine markdown files under `subroutines/`. Reuse the generated scaffold; fill in the body per the brief's pinned check sets.
2. Build the test fixture infrastructure FIRST, before the test cases:
   - `test/_fixtures/build-dist-fixture.ts` — programmatic builder for a minimal Astro-shaped `dist/` (HTML with Tailwind classes, generator metadata, `_astro/` directory with content-hashed CSS/JS/SVG). Parameterised by site-seed so the 10-site fixture is one call in a loop.
   - `test/_fixtures/idempotency-snapshot.ts` — snapshot a fixture's tree-hash for re-comparison after re-run.
3. Author tests in dependency order so failures cascade legibly. Order: `idempotency` → `drift-detection` → `per-site-determinism` → `generator-strip-completeness` → `css-class-rewrite-correctness` → `asset-rename-completeness` → `inner-content-hash-uniqueness` → `dom-permutation-semantic-safety` → `manifest-schema` → `reversibility-map-default-off` → `network-filename-ledger-atomicity` → `failure-artifact-separation` → `js-rewriting-boundary`.
4. Run `bun test` locally; iterate scripts to passing.

**Milestone 5 — Cross-leaf coordination + framework verification**

1. Coordinate with Leaf 1 (foundation-workspace-and-config): add the seven network-config fields (`structural_similarity_threshold`, `class_hash_length`, `asset_dir_prefix_format`, `reversibility_map_emit`, `dom_permutation_enabled`, `network_filename_ledger_path`, `idempotency_exclusion_extra`). Direct-edit Leaf 1's network-config schema. This is the only out-of-skill-folder file edit in this implementation.
2. Coordinate with Leaf 17 (orchestrator): document that the orchestrator owns the existence of the ledger file at `network_filename_ledger_path`, but the anonymizer atomically reads/appends/writes it.
3. Coordinate with Leaf 9 (audit) and Leaf 11 (deployer): the contract surface is path-existence + schema-validate against the three published schemas. Leaf 9 reads summary (fast) + manifest (forensic) on success; presence of `anonymizer-failure.json` blocks deploy (Leaf 11). The schemas ARE the contract — no spec doc duplication.
4. Fill the `kit/quickref.md` body per the brief: per-site invocation, halt-on-failure recovery, idempotency-exclusion override semantics, two-hash drift-vs-already-anonymized resolution, reversibility-map opt-in warning, parser dependency setup, ledger configuration, `dom_shape_hash` vs `class_token_snapshot` handoff to Leaf 9.
5. Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`. Address any verification failures.

# Risks

1. **parse5 serializer drift.** parse5's serialiser is byte-stable for the WHATWG-spec HTML it parses — but Astro emits some HTML that is technically not spec-compliant (custom elements, framework comments, malformed inline scripts). If parse5 normalises any of these on serialise, byte-determinism breaks across runs. *Mitigation:* the first test in the harness is a parse-and-serialise round-trip stability check on a representative Astro `dist/`. If round-trip introduces drift, lock the parser to `treeAdapter` mode that disables normalisation, or fall back to pre-serialise diffing to detect normalisation cases.
2. **@babel/generator quote-style and whitespace drift.** The generator may re-quote string literals (single → double or vice versa) and re-indent. Two implementers running the JS rewrite pass on the same input could observe identical AST mutations but different output bytes. *Mitigation:* configure `@babel/generator` with `retainLines: true`, `compact: false`, and a quote-style policy pinned in `scripts/_lib/babel-config.ts`. Add a JS round-trip stability test mirroring the parse5 test.
3. **Atomic ledger contention timeout.** Default 30s lock-acquire timeout may be too short for slow disks or parallel-per-site execution at scale. *Mitigation:* expose timeout via `network_config.network_filename_ledger_lock_timeout_seconds`; default 30s; warn (not halt) if a single site waited >5s.
4. **Bun + native deps.** PostCSS, parse5, and @babel/* are pure JS and bun-compatible. AJV is too. No native bindings in the dep tree — `bun install` should resolve cleanly. *Mitigation:* milestone 1's verification step is `bun install` followed by a smoke-test import of each parser. If any fails, surface immediately rather than discovering it during script implementation.
5. **Idempotency manifest discovery.** The two-hash check reads `07-build/anonymizer-report.json`. If the file is missing, treat as first-run (no prior anonymization). If it is present but malformed JSON or fails schema validation, halt with `MANIFEST_CORRUPTED` — DO NOT silently fall through to first-run path (a corrupted manifest with garbage hashes that happens to match `current_dist_hash` would be a silent re-run). *Mitigation:* tested explicitly in `manifest-schema.test.ts` plus a dedicated `manifest-corrupted-halt.test.ts`.
6. **Test fixture authenticity.** Programmatic `dist/` fixtures may not exercise all the real Astro output edge cases (framework-injected attributes that change between Astro versions, Tailwind 4 vs 3 atomic class syntax, escaped class names). *Mitigation:* augment programmatic fixtures with one captured-from-real-build `dist/` snapshot under `test/_fixtures/real-astro-dist/` (committed). When Astro version bumps, refresh the snapshot.
7. **`_anonymizer_version` derivation.** The version must be stable across resume but bump when the algorithm changes. Naive choice `package.json#version` couples to repo version. *Mitigation:* hard-code `_anonymizer_version: "1.0.0"` in a constant in `scripts/_lib/version.ts`. Bump explicitly when CSS-hash algorithm, inner-resalt formula, or any deterministic-output-affecting code changes. Document the bump policy in the quickref.
8. **DOM permutation `:first-child` detection scope.** The brief's halt rule scans CSS for `:first-child`/`:last-child` against the permutable context's class list. But the dependency could also live in JS (`element.firstElementChild`) or inline styles. *Mitigation:* the implementation halts only on detected CSS pseudo-class dependencies; document that JS-based first/last child reads are operator-responsibility. This is acceptable because DOM permutation is opt-in for paranoid networks and operators opting in have already accepted some risk.
9. **Cross-platform path-handling in tree-hash.** On Windows, file paths use backslashes; on POSIX, forward slashes. The relative-path component of the tree-hash MUST be normalised to one form (POSIX) before sorting and concatenation, or `source_dist_hash` differs across platforms even on identical content. *Mitigation:* `tree-hash.ts` normalises to POSIX separators internally before hashing.
10. **Schema-version coupling between artifact schemas and AJV strict mode.** Strict-mode AJV will reject the `$schema` field if not in the meta-schema. *Mitigation:* configure AJV with `strict: true, strictSchema: false` for runtime validation, or omit `$schema` and rely on `_schema_version` for version evolution.

# Simpler Alternative

**Drop the optional DOM permutation pass entirely from this implementation.** The brief makes it OFF by default and operator-opt-in; ship without implementing it and let a future leaf add it if Leaf 9 audit data shows insufficient structural variance from class-hashing + asset-rewriting alone.

**Concrete cuts:**
- Drop `scripts/permute-non-semantic-dom.ts`.
- Drop `test/dom-permutation-semantic-safety.test.ts`.
- Drop the `dom_permutation_enabled` network-config field.
- Pipeline orchestrator becomes four passes (generator-strip → CSS class hash → asset directory rename → inner content-hash re-salt) plus verify plus emit.

**Why this is a real consideration, not a copout:**
- The DOM permutation pass is the most semantically risky pass in the pipeline. It is the only pass that mutates DOM structure (vs values), and the `:first-child` detection heuristic is incomplete (does not catch JS-based dependencies).
- It is OFF by default. Operators who never opt in will never exercise it; the code is dead weight in the default path.
- The brief's own framing acknowledges Leaf 7 (layout-plan) + class hashing + asset re-salt + generator strip should produce sufficient structural variance for Leaf 9's threshold. DOM permutation is a defence-in-depth knob, not a primary footprint defence.
- Implementing it adds ~300 lines of script + test code, ~3 hours of implementation time, and one ongoing maintenance surface.

**Why I am NOT recommending this cut:**
- Leaf 9's `structural_similarity_threshold` gates on `dom_shape_hash`, which is the value-free shape digest. Two identical-template sites with identical layout-plan output will share `dom_shape_hash` even after generator-strip + class-hash + asset-rewrite. The only thing in the anonymizer that can move `dom_shape_hash` is DOM permutation. Without it, the anonymizer cannot help operators whose Leaf 7 variance is insufficient — the ONLY remediation would be to widen Leaf 7's variance, which is a much larger change.
- The brief synthesised this trade-off and chose to keep the pass. The simpler alternative would re-litigate a settled planning decision.

Recommend: implement the full pipeline as the brief specifies. Note this simpler alternative for record but reject it.

# Checklist

### A. Project dependencies + handoff
- [ ] Add `postcss@^8.4.49`, `postcss-selector-parser@^7.0.0`, `parse5@^7.2.1`, `@babel/parser@^7.26.0`, `@babel/traverse@^7.26.0`, `@babel/generator@^7.26.0` to `package.json` `dependencies`.
- [ ] Run `bun install`; verify clean resolution.
- [ ] Smoke-test each parser import via `bun -e 'import("postcss")'` etc.
- [ ] Author the meta-create-skill handoff JSON at `.spec/meta-handoffs/dev-anonymize-dom.handoff.json` per the shape above.
- [ ] Spawn Task subagent invoking meta-create-skill with the handoff path.
- [ ] Verify generated skill exists at `.claude/skills/dev-anonymize-dom/`.
- [ ] Verify generated `SKILL.md` carries `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, `output-type: artifact`, generated `allowed-tools`.
- [ ] Verify generated subroutine tree exists with three files: `validation/post-anonymization.md`, `phases/full-pipeline.md`, `targeted/css-classes-only-diagnostic.md`.
- [ ] Verify generated `kit/quickref.md` stub exists.
- [ ] Verify `scripts/.gitkeep` exists per meta-create-skill required scaffolding.

### B. Schemas + data first
- [ ] Author `schemas/anonymizer-summary.schema.json`: `_schema_version`, `site_id`, `dom_shape_hash`, `asset_dir_prefix`, `class_hash_prefix`, `inner_filename_count`, `status: "ok"`. Draft 2020-12, `additionalProperties: false`.
- [ ] Author `schemas/anonymizer-report.schema.json`: full forensic fields per scope item 7.
- [ ] Author `schemas/anonymizer-failure.schema.json`: `_schema_version`, `site_id`, `failed_pass`, `error_code`, `error_context`, `failed_dist_path`, `status: "failed"`.
- [ ] Author `schemas/class-name-map.schema.json`: `_schema_version`, `site_id`, `mapping`, `deploy_warning: "DO NOT DEPLOY"`.
- [ ] Author `data/generator-fingerprint-patterns.json` enumerating meta tag patterns, attribute prefixes, comment patterns.
- [ ] Author `data/idempotency-exclusions.json` with defaults `.DS_Store`, `.git*`, `_anonymizer_*`.

### C. Shared libraries
- [ ] Author `scripts/_lib/site-prng.ts` exporting `derivePRNG(persona, niche, geography, seed, subkey)` returning `{siteHash, stream}`. Pure function. Subkey default `dom-anonymizer:v1`.
- [ ] Author `scripts/_lib/tree-hash.ts` exporting `treeHash(distPath, exclusions)` per the pinned algorithm. POSIX-normalised paths.
- [ ] Author `scripts/_lib/atomic-ledger.ts` exporting `readAndAppendLedger(ledgerPath, ownFilenames, timeoutSeconds)`. `O_EXCL` lock primitive.
- [ ] Author `scripts/_lib/halt.ts` typed error helpers.
- [ ] Author `scripts/_lib/version.ts` exporting `_anonymizer_version: "1.0.0"` constant + bump policy comment.
- [ ] Author `scripts/_lib/babel-config.ts` pinning `@babel/generator` settings (`retainLines: true`, `compact: false`, quote policy).

### D. Per-pass scripts
- [ ] Author `scripts/strip-generator-fingerprints.ts` (parse5-backed; loads patterns from `data/generator-fingerprint-patterns.json`).
- [ ] Author `scripts/hash-css-classes.ts`: postcss + postcss-selector-parser enumeration; frequency-count; PRNG tie-breaker; rewrite CSS + HTML + SVG `class` + SVG `<style>` + JS class APIs via @babel/traverse.
- [ ] Author `scripts/hash-asset-filenames.ts`: directory rename + reference rewriting (HTML, CSS `url()`, JS dynamic imports).
- [ ] Author `scripts/re-salt-inner-content-hashes.ts`: walk renamed dir; compute `sha8(post-mutation-bytes + site-seed)`; rewrite refs in lockstep.
- [ ] Author `scripts/permute-non-semantic-dom.ts`: OFF by default; allow-list contexts; CSS pseudo-class dependency detection.
- [ ] Author `scripts/emit-summary.ts`, `scripts/emit-manifest.ts`, `scripts/emit-failure.ts`: each AJV-validates against its schema before write.
- [ ] Author `scripts/run-pipeline.ts`: orchestrator. Pre-pipeline: compute `source_dist_hash`, run two-hash idempotency check, halt or early-return as appropriate. Per-pass: chain D-passes serially with disk flush between. Post-pipeline: compute `output_dist_hash`, run verify subroutine, emit summary + manifest. Top-level catch: rename `dist/` to `dist.failed.<ISO-timestamp>/`, emit failure, exit `PIPELINE_FAILED`.

### E. Subroutines
- [ ] Fill `subroutines/validation/post-anonymization.md` with the pinned check set per brief item L1.
- [ ] Fill `subroutines/phases/full-pipeline.md` to invoke `scripts/run-pipeline.ts`.
- [ ] Fill `subroutines/targeted/css-classes-only-diagnostic.md` to run only `scripts/hash-css-classes.ts` plus reversibility-map emission.

### F. Test harness — fixtures
- [ ] Author `test/_fixtures/build-dist-fixture.ts`: programmatic Astro-shaped `dist/` builder parameterised by site-seed.
- [ ] Author `test/_fixtures/idempotency-snapshot.ts`: tree-hash snapshot helper.
- [ ] Capture one real-Astro-build snapshot at `test/_fixtures/real-astro-dist/` (committed).

### G. Test harness — cases (in dependency order)
- [ ] `test/parse5-roundtrip-stability.test.ts`: parse-and-serialise representative Astro HTML; assert byte-identical output.
- [ ] `test/babel-roundtrip-stability.test.ts`: parse-and-generate JS with class APIs; assert byte-identical output under pinned generator config.
- [ ] `test/idempotency.test.ts`: run twice, assert byte-identical `dist/` and `ALREADY_ANONYMIZED` second-run exit.
- [ ] `test/drift-detection.test.ts`: mutate one file outside exclusions, assert `DIST_DRIFT_DETECTED`; add to operator exclusions, assert run proceeds.
- [ ] `test/manifest-corrupted-halt.test.ts`: corrupt the manifest, assert `MANIFEST_CORRUPTED` halt (NOT silent first-run fallthrough).
- [ ] `test/per-site-determinism.test.ts`: 10-site fixture-driven simulation; assert deterministic output per seed AND distinctness across seeds for asset-dir-prefix, class-name-prefix, inner-filename-hashes; emit `dom_shape_hash` + `class_token_snapshot` per site.
- [ ] `test/generator-strip-completeness.test.ts`: every fingerprint stripped; safe-listed meta tags preserved.
- [ ] `test/css-class-rewrite-correctness.test.ts`: every HTML/SVG class resolves to a CSS rule post-rewrite; coverage includes escaped Tailwind, arbitrary values, pseudo-selectors, `@media`, `@supports`, comma-selectors, SVG `class`, SVG `<style>`, external JS class APIs.
- [ ] `test/asset-rename-completeness.test.ts`: zero residual `_astro/`; every inner filename's hash IS a real `sha8(post-mutation-bytes + site-seed)` (recompute and compare).
- [ ] `test/inner-content-hash-uniqueness.test.ts`: across 10-site fixture, no inner-filename collisions.
- [ ] `test/dom-permutation-semantic-safety.test.ts`: `:first-child` fixture halts with `PERMUTATION_BREAKS_SEMANTIC`; opt-in-with-zero-targets emits `DOM_PERMUTATION_NO_TARGETS`.
- [ ] `test/manifest-schema.test.ts`: emitted summary + manifest + failure validate against schemas; malformed fixtures rejected.
- [ ] `test/reversibility-map-default-off.test.ts`: default no map; opt-in writes map with "DO NOT DEPLOY" header.
- [ ] `test/network-filename-ledger-atomicity.test.ts`: synthetic parallel collision halts deterministically (`NETWORK_FILENAME_COLLISION`).
- [ ] `test/failure-artifact-separation.test.ts`: mid-pipeline failure writes `anonymizer-failure.json` at distinct path, NOT success artifacts; `dist/` renamed to `dist.failed.<ISO-timestamp>/`.
- [ ] `test/js-rewriting-boundary.test.ts`: safe-set rewrites correctly (literal `classList.add`, `className =`, `setAttribute("class", literal)`); ambiguous-set halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` plus location.

### H. Cross-leaf coordination
- [ ] Direct-edit Leaf 1's network-config schema to add `structural_similarity_threshold`, `class_hash_length`, `asset_dir_prefix_format`, `reversibility_map_emit`, `dom_permutation_enabled`, `network_filename_ledger_path`, `idempotency_exclusion_extra`. Coordinate with Leaf 1 implementation.
- [ ] Document orchestrator (Leaf 17) ledger-file ownership in the anonymizer's quickref (orchestrator owns the file's existence; anonymizer atomically reads/appends/writes it).
- [ ] Document Leaf 9 audit consumption contract in the quickref (path-existence + schema-validate against published schemas).
- [ ] Document Leaf 11 deployer block-on-failure-artifact contract in the quickref.

### I. Quickref body
- [ ] Per-site invocation example.
- [ ] Halt-on-failure recovery procedure (inspect `dist.failed.<timestamp>/`, re-run `dev-build-astro` to restore pristine input).
- [ ] Idempotency-exclusion override semantics (when to extend `idempotency_exclusion_extra`).
- [ ] Two-hash drift-vs-already-anonymized resolution guidance.
- [ ] Reversibility-map opt-in warning ("DO NOT DEPLOY" notice; map at `07-build/class-name-map.json`).
- [ ] Parser dependency setup (`bun install` resolves all).
- [ ] Network filename ledger configuration (orchestrator-owned; this skill atomically updates).
- [ ] `dom_shape_hash` vs `class_token_snapshot` handoff to Leaf 9.

### J. Framework verification
- [ ] Run `bun run skills:scan --json`; address any findings on the new skill.
- [ ] Run `bun run hooks:typecheck`; address any TS errors in the new scripts.
- [ ] Run `bun run framework:verify` (full verification chain).
- [ ] Confirm all tests pass under `bun test`.

## Rebuttal Addendum

Read against Codex's independent implementation position only (not Codex's pending rebuttal). Codex caught one process-level defect this position glossed over and three implementation defects worth conceding. This position carries five sharper-where-Codex-was-vague items. Net: substantial agreement; one process gate must be added at the top of the execution path; one atomic-replace primitive must be tightened; folder convention shifts to match framework standard.

### Concessions (Codex is right)

1. **`implementation/plan.md` must be promoted from placeholder during synthesis BEFORE execution begins.** Codex's lead point. This position implicitly treated `planning/plan.md` as the execution plan and walked straight into milestones — but the workflow's mental model is that `implementation/plan.md` is the canonical execution brief, not `planning/plan.md`. Synthesis must rewrite the placeholder `implementation/plan.md` with: an inherited intent snapshot derived from `planning/plan.md`, the ordered execution structure (milestones with sub-checklists), the regression checklist, the rollout notes, and the done-means. Otherwise `implement-issue` runs against a placeholder and implementers fall back to consultant prose, which is not the canonical contract. Concession: synthesis pass owns this promotion as its first deliverable; this position's milestone walkthrough is the execution input, not the execution brief.

2. **Atomic ledger primitive should be write-temp-then-rename, not in-place read-merge-write.** This position specified `O_EXCL` lock + read-merge-write + fsync + release. Codex correctly tightens this: under hold of the lock, read current ledger → write a temp file with the appended filenames → fsync the temp → atomically `rename(temp, ledger)` → release the lock. The in-place write between fsync and release leaves a window where a process kill mid-write produces a half-written ledger; the rename primitive is atomic on POSIX (`rename(2)`) and on Windows (`MoveFileEx` with `MOVEFILE_REPLACE_EXISTING`), so the ledger is observably either old or new, never half. Concession: `scripts/_lib/atomic-ledger.ts` uses temp-write + rename-replace under exclusive lock.

3. **Shared helpers belong under `libraries/`, not `scripts/_lib/`.** Codex's framing aligns with framework convention: `meta-create-skill`, `dev-build-astro`, and other production skills place shared pure helpers under `libraries/`. My `scripts/_lib/` was an invented sub-convention. Concession: move `site-prng.ts`, `tree-hash.ts`, `atomic-ledger.ts`, `halt.ts`, `version.ts`, and `babel-config.ts` to `.claude/skills/dev-anonymize-dom/libraries/`. The `scripts/` folder holds only the per-pass CLIs and the orchestrator.

4. **Test fixture must run actual parallel writers, not just a synthetic-collision sequential check.** This position's `network-filename-ledger-atomicity.test.ts` was framed as "synthetic parallel collision fixture asserts the ledger update is atomic and collision halts are deterministic" — but in implementation that easily collapses to a sequential simulation. Codex's risk #8 sharpens: the test must spawn N concurrent writers (Bun subprocesses or worker threads) racing on the same ledger and assert (a) no half-written ledger states observable post-run, (b) collision halts are deterministic, (c) successful writers' filenames are all present in the final ledger with no losses. Concession: rewrite the test to use Bun subprocesses with shared ledger path, ≥4 concurrent workers, ≥3 iteration rounds. Without real concurrency, the atomic primitive is untested.

5. **Strict typed handoff/config parser at the boundary.** Codex's checklist item adds a piece this position missed: the skill receives a handoff JSON (per the meta-create-skill contract) and consumes operator network config; both must be parsed and validated against schemas at the boundary, then trusted as fully-typed values within the skill. This aligns with the global rule about validating external data exactly once at the boundary with a schema parser. Concession: add `libraries/parse-handoff.ts` and `libraries/parse-network-config.ts` as the only two AJV-validated entry points; everything inside operates on parsed types with no defensive null-checking.

### Refinements where this position is sharper than Codex's

1. **Library choices must be named with version pins, not described as adjectives.** Codex says "a real HTML parser with serialization support" and "an ESTree parser and walker" without naming libraries or pinning versions. That posture leaks the hardest implementation decision (HTML parser choice) to the implementer at execution time, where it is the highest-leverage decision in the skill (parse5 vs node-html-parser vs jsdom each have different determinism properties). Synthesis should adopt this position's pins: `parse5@^7.2.1`, `postcss@^8.4.49`, `postcss-selector-parser@^7.0.0`, `@babel/parser@^7.26.0`, `@babel/traverse@^7.26.0`, `@babel/generator@^7.26.0`. Specifically reject `node-html-parser` because its serialiser normalises whitespace and attribute quoting, busting byte-determinism. Reject `acorn` because @babel/parser handles wider syntax (TS, JSX, ES2024) and only @babel/generator round-trips safely.

2. **Build-order dependency: schemas FIRST, scripts SECOND, tests THIRD.** Codex's recommended direction interleaves twelve sequential pipeline-execution steps (load → hash → strip → enumerate → ...). That is the runtime order, not the implementation order. The implementation order this position pinned — schemas + data files first because scripts validate against them during development; shared libraries second because per-pass scripts depend on them; per-pass scripts third; fixtures and tests fourth — minimises rework. If you author scripts before schemas, you discover schema constraints late and re-edit emit-summary / emit-manifest / emit-failure. Synthesis should adopt this position's milestone structure as the implementation-time ordering, with Codex's twelve-step orchestrator as the runtime ordering inside `scripts/run-pipeline.ts`.

3. **Disk-flush-between-passes invariant must be pinned explicitly.** Codex's twelve-step orchestrator implies sequential execution but does not say "each pass must flush its mutations to disk before the next pass enumerates files." The CSS class hash pass mutates CSS bytes, the directory rename pass renames the parent, the inner content-hash re-salt pass reads the post-mutation post-rename file bytes — if any pass returns control to the next pass with stale OS file-buffer state, the inner re-salt could compute hashes against pre-mutation bytes. Synthesis should adopt this position's invariant: each pass completes, calls `fsync` on its mutations, then returns; the orchestrator does not start the next pass until the previous returns.

4. **Coordinated single-rewrite-per-file in passes E and F.** Codex's twelve-step orchestrator lists the directory rename and the inner re-salt as separate steps with separate "rewrite references" sub-steps. This position pins a tighter rule: open each affected HTML file once, apply BOTH the directory-name substitution AND the inner-filename substitution against the same parsed AST, then serialise once. Two sequential parse-rewrite-serialise cycles per file double parse cost and risk drift between the two parses (parse5's tree-builder may not be perfectly idempotent across re-parse cycles even on its own output). Synthesis should adopt the single-rewrite-per-file rule.

5. **`_anonymizer_version` derivation must be pinned explicitly to a constant in `libraries/version.ts`, not derived from `package.json#version`.** This position pinned this; Codex did not address it. The version must bump when CSS-hash algorithm, inner-resalt formula, or any deterministic-output-affecting code changes — independent of repo version. Synthesis should adopt the constant-with-bump-policy approach.

### One legitimate concern Codex raised that needs synthesis attention

- **Risk #7 — raw hash vs graded similarity semantics.** Codex correctly observes that `dom_shape_hash` is binary (match / no-match), not a graded similarity metric, so Leaf 9's "pairwise similarity below threshold" gate cannot work directly on raw `dom_shape_hash` values — it would only ever produce "1.0 (identical)" or "0.0 (different)". This is a real semantic gap inherited from the planning brief, not a defect in either implementation position. The anonymizer's correct behaviour is unchanged — emit per-site `dom_shape_hash` and `class_token_snapshot`, stay out of comparison. But synthesis should flag this as an open question for Leaf 9's planning: either (a) Leaf 9 derives a graded similarity from a per-element shape token sequence with edit-distance or shingled n-gram comparison (the anonymizer would then need to emit the token sequence, not just the digest), or (b) Leaf 9 redefines its threshold semantics as binary match-rate across the network (e.g., "no more than X% of site pairs share `dom_shape_hash`"). Either way, the anonymizer's implementation is unchanged at this leaf — but synthesis should not let this gap silently propagate. Recommend implementation `plan.md` carries a note flagging it for Leaf 9 coordination.

### Already-converged points (no debate)

- meta-create-skill generation first; framework-standard generated skill shape (`_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, `output-type: artifact`).
- Post-generation enrichment limited to scripts, schemas, data files, tests, libraries, quickref body.
- Parser-backed transforms (CSS via PostCSS + selector parser, HTML/SVG via real HTML parser, JS via ESTree-compatible AST). Regex reserved for verifier scans only.
- JS rewriting boundary pinned by case list (`classList.*` literal args, `className = "literal"`, `setAttribute("class", "literal")`); ambiguous halts.
- Two-hash idempotency state model with operator-extensible exclusion list; halt with `DIST_DRIFT_DETECTED` on neither-match; early-return `ALREADY_ANONYMIZED` on output-hash match.
- Atomic ledger contract is anonymizer-internal, not orchestrator-dependent.
- Failure artifact at distinct path; success artifacts written only after verify subroutine passes.
- DOM permutation OFF by default; allow-listed contexts only; `:first-child` dependency halt.
- No broad try/catch in passes; structured named errors raised with full context; only the orchestrator's top-level catch handles the `dist.failed.<timestamp>/` quarantine + failure-artifact write.
- AJV reused from existing `package.json` dep; new parser deps pinned in `package.json`.
- Cross-site pairwise similarity stays in Leaf 9.
- Reversibility map opt-in with "DO NOT DEPLOY" notice.

### Net for synthesis

The positions agree on the substantive contract. Three concrete things synthesis should do:

1. Add as the first execution gate: synthesis must rewrite `implementation/plan.md` from placeholder into an execution-grade brief BEFORE `implement-issue` runs. This is process-level and Codex's main catch.
2. Adopt the tighter atomic-ledger primitive (write-temp + rename-replace under exclusive lock; ≥4 concurrent-writer test fixture).
3. Move shared helpers from `scripts/_lib/` to `libraries/` to align with framework convention.

Adopt this position's library version pins, milestone-driven implementation ordering, disk-flush-between-passes invariant, single-rewrite-per-file rule for passes E + F, and `_anonymizer_version` constant + bump policy. Carry forward Codex's strict-typed handoff/config parser at the boundary as a new library entry point. Flag the raw-hash-vs-graded-similarity gap as an open question for Leaf 9 coordination.

## Rebuttal-of-Rebuttal Addendum

Written at user request for a deeper debate round. Codex's rebuttal is mostly a tightening pass on this position — substantive-but-non-contradictory refinements to JS rewriting, parser test framing, error handling, scope discipline, and fixture bounds. Six of its ten points warrant concession; two are already-aligned clarifications; none are real disagreements. One downstream implication of the JS-rewriting concession is significant enough to surface for synthesis: the dependency tree shrinks by one library and a test class disappears.

### Concessions (Codex is right)

1. **JS rewriting should use AST-backed range replacement, not whole-file regeneration via @babel/generator.** Codex's third point is the highest-leverage correction in either rebuttal round. My approach used @babel/parser + @babel/traverse for detection and @babel/generator for rewriting. The generator reformats untouched code (re-indentation, quote normalisation, statement wrapping) — exactly the byte-determinism hazard my own risk #2 was about. The correct approach: parse with @babel/parser to get AST nodes with `node.start` / `node.end` byte ranges, traverse to find literal-string nodes inside the safe class APIs (`classList.*`, `className =`, `setAttribute("class", literal)`), then for each match perform a string-slice + replace at the original byte range against the source bytes. This is parser-backed (the AST gives precise locations) AND byte-conservative (untouched bytes pass through verbatim). Concession with downstream implications:
   - Drop `@babel/generator` from the dep list; keep only `@babel/parser` + `@babel/traverse`.
   - Drop `libraries/babel-config.ts` (no generator config needed).
   - Drop `test/babel-roundtrip-stability.test.ts` (no generator round-trip to stabilise).
   - Add `libraries/js-source-replace.ts`: pure function `replaceClassLiterals(source, replacements) -> rewrittenSource` that takes the source bytes plus a sorted list of `{start, end, newValue}` tuples and performs the slice-and-splice in one pass.
   - Risk #2 in my position is now obsolete; the new dependency is on @babel/parser AST stability across versions, which is much weaker (parser only — no generator state to drift).

2. **Parser round-trip stability test should assert two-anonymizer-runs byte identity, not parse-and-serialise byte identity to input.** Codex's fourth point is a correct reframe. My `parse5-roundtrip-stability.test.ts` was framed as "parse-and-serialise representative Astro HTML; assert byte-identical output" — meaning input bytes vs serialised bytes. But parse5 is allowed to normalise harmless syntax (HTML attribute order is not spec-guaranteed to round-trip; quote style for attribute values may flip). The contract the anonymizer needs is determinism across runs, not transparency to input. The right test: run the full anonymizer pipeline twice on the same input + seed + config + version; assert the two output `dist/` trees are byte-identical. That contract holds regardless of whether parse5 normalises something on first parse, because the same normalisation happens in both runs. Concession:
   - Rename `test/parse5-roundtrip-stability.test.ts` to `test/output-determinism.test.ts`.
   - Reframe the assertion: byte-identical tree-hash across two consecutive runs against the same input + seed.
   - This subsumes (and replaces) the second-run check in `test/idempotency.test.ts` — separate concern: idempotency tests the `ALREADY_ANONYMIZED` early-return state machine; output-determinism tests pre-state-machine byte-stability.

3. **Top-level orchestrator catch must be typed-error-only; programming errors bubble up unmangled.** Codex's sixth point sharpens my "the orchestrator's only catch is at the top level" framing. The catch must specifically catch `AnonymizerHaltError` (the typed error class from `libraries/halt.ts`) and convert it into the `dist.failed.<timestamp>/` quarantine + failure-artifact write. Unknown thrown values (TypeError from a programming bug, ReferenceError from a typo, etc.) MUST NOT be wrapped into a polished `anonymizer-failure.json` because that produces success-shaped error handling for non-anonymizer errors — the operator would see an `anonymizer-failure.json` with the wrong error context and chase the wrong root cause. Concession:
   - `libraries/halt.ts` exports a single `class AnonymizerHaltError extends Error` with required fields `errorCode`, `errorContext`, `failedPass`.
   - All halt helpers (`haltDriftDetected`, `haltCollision`, `haltAmbiguousJS`, etc.) throw instances of this class.
   - `scripts/run-pipeline.ts` top-level catch matches `instanceof AnonymizerHaltError` only; all other errors propagate unmodified to the process exit code.
   - Add `test/programming-error-bubbles.test.ts`: inject a synthetic TypeError mid-pipeline; assert it propagates as a non-zero exit without writing `anonymizer-failure.json`.

4. **`network_filename_ledger_lock_timeout_seconds` is scope creep — keep timeout as implementation constant.** Codex's seventh point is correct. The planning brief committed seven Leaf 1 network-config fields; introducing an eighth during implementation widens the contract. Concession:
   - Drop `network_filename_ledger_lock_timeout_seconds` from the cross-leaf coordination checklist.
   - Hard-code 30s in `libraries/atomic-ledger.ts` as a constant `LEDGER_LOCK_TIMEOUT_SECONDS = 30`.
   - If operators report timeout issues in production, that becomes a follow-up issue; this leaf does not pre-commit a tunability surface for a hypothetical problem.

5. **Direct Leaf 1 schema edit should not be automatic; defer to synthesis.** Codex's eighth point is a legitimate scope-control catch. My checklist had an unconditional "Direct-edit Leaf 1's network-config schema." But the planning brief said "coordinate at implementation," not "edit Leaf 1's schema in this issue." Two cleaner options synthesis can choose between:
   - (a) Publish the seven-field contract as `data/network-config-coordination.json` inside `dev-anonymize-dom`, and leave the actual Leaf 1 schema edit to Leaf 1's own implementation. The anonymizer's quickref documents what fields it needs and where they live in network config.
   - (b) Edit Leaf 1's schema directly here, but ONLY if Leaf 1 is already in `I-ready` or beyond — to avoid editing a sibling's planning artifacts mid-flight.
   - Concession: drop the unconditional direct-edit checklist item; replace with "Publish coordination contract at `data/network-config-coordination.json`; synthesis decides whether to also direct-edit Leaf 1 here or defer."

6. **Real-Astro-dist fixture must be bounded.** Codex's tenth point is correct. A full production `dist/` snapshot would balloon the repo, create asset churn, and bring in a body of bytes irrelevant to the anonymizer's specific test cases. Concession:
   - Cap `test/_fixtures/real-astro-dist/` at ~50KB total committed size.
   - Hand-prune to one minimal page that exercises the cases programmatic fixtures might miss: framework-injected attributes Astro currently emits, Tailwind atomic class strings, one inline JSON-LD payload (preservation check), one inline JS with safe class API (rewrite check), one inline JS with ambiguous construct (halt check), one SVG with `class=""` and `<style>` block, one `_astro/`-referenced CSS and one referenced JS.
   - Document the fixture's bounded scope in `test/_fixtures/README.md`; refresh procedure when Astro version bumps.

### Already-aligned (no debate, surfaced for clarity)

- **(Codex point 9) `_schema_version: "1.0.0"` for emitted artifact schemas only; generated `SKILL.md` carries `_schema_version: "3.0.0"`.** This position already pinned this distinction (artifact schemas under `schemas/` are versioned independently from the framework's skill-shape schema). Codex's point is confirmation, not correction.

- **(Codex point 1, second sentence) Phase brief is not execution-ready.** This was already conceded in this position's first rebuttal — `implementation/plan.md` placeholder must be promoted during synthesis as the first execution gate. Codex restated the same concession.

- **(Codex point 5) Single-rewrite-per-file refinement.** Codex tightens this position's "single coordinated rewrite per file" rule into "compute both mappings first, then parse-rewrite-serialise once for both substitutions." The two framings agree; Codex's wording is sharper. Synthesis adopts the sharper wording.

### Push-back (one minor, non-substantive)

- **(Codex point 2) Package manager reconciliation.** Codex correctly observes the repo has both `package.json` and `package-lock.json`, while planning says `bun install`. This is a legitimate observation but the resolution is one line, not a synthesis decision: `bun install` reads `package.json` and writes `bun.lockb` (Bun's binary lockfile); the existing `package-lock.json` is npm's artifact. The framework's `package.json` `engines` field declares `"bun": ">=1.3.4"` and the repo's `bun.lockb` (if present) is the canonical lockfile for the bun runtime. Either: (a) the repo standardised on bun and `package-lock.json` is stale (delete it as cleanup, follow-up issue), or (b) the repo intentionally maintains both for tooling compat (document and keep both in sync). Concession: surface the question for synthesis rather than presume an answer; recommended resolution is (a) but it is a one-line decision, not a multi-fork debate.

### Net for synthesis (updated from first rebuttal)

The first-rebuttal "three concrete things synthesis should do" list expands to seven, all in agreement between the two positions after this round:

1. (First-rebuttal carry) Synthesis rewrites `implementation/plan.md` from placeholder before `implement-issue` runs.
2. (First-rebuttal carry) Atomic ledger uses write-temp + rename-replace under exclusive lock; real concurrent-writer test fixture.
3. (First-rebuttal carry) Shared helpers under `libraries/`, not `scripts/_lib/`.
4. **(New)** JS rewriting via AST-backed range replacement; drop `@babel/generator` dependency, drop `babel-config.ts`, drop `babel-roundtrip-stability.test.ts`; add `libraries/js-source-replace.ts` and `test/js-source-range-replacement.test.ts`.
5. **(New)** Determinism test framed as two-anonymizer-runs byte identity (rename `parse5-roundtrip-stability.test.ts` → `output-determinism.test.ts`).
6. **(New)** Typed-error-only top-level catch; `class AnonymizerHaltError` from `libraries/halt.ts`; programming errors bubble up unmangled; `test/programming-error-bubbles.test.ts` asserts.
7. **(New)** Drop the speculative `network_filename_ledger_lock_timeout_seconds` field; hard-code 30s constant.
8. **(New)** Drop unconditional Leaf 1 direct-edit; publish `data/network-config-coordination.json` contract; synthesis decides whether to direct-edit Leaf 1 here or defer.
9. **(New)** Bound `test/_fixtures/real-astro-dist/` to ~50KB representative scope.
10. **(New, surface only)** Synthesis confirms package-manager canonical: `bun install` writes `bun.lockb`; `package-lock.json` cleanup is follow-up.

The remaining open boundary inherited from the planning rebuttal — Leaf 9's `dom_shape_hash` as binary-vs-graded similarity — is unchanged by this round and still needs forward coordination (this leaf's implementation is unchanged either way).

## Addendum Log

- Independent implementation position written from `planning/plan.md` (synthesised, approved) and `implementation/plan.md` (pending placeholder). Did NOT read `implementation/codex.md` per workflow rules. Pinned: library choices and version pins, meta-create-skill handoff JSON shape, five-milestone execution path, eight implementation invariants the planning brief implies but does not spell out for execution, ten implementation-specific risks (parse5 + babel round-trip stability the highest-leverage), and one rejected simpler alternative (dropping DOM permutation). Recommended path: schemas + data first, shared libs second, per-pass scripts third, fixtures + tests fourth, cross-leaf coordination + verification last.
- Rebuttal addendum written against Codex's independent implementation position only (Codex's rebuttal not read). Concedes: `implementation/plan.md` placeholder must be promoted during synthesis as the first execution gate; atomic ledger primitive should use write-temp-then-rename under exclusive lock; shared helpers belong under `libraries/` not `scripts/_lib/`; test fixture must run real parallel writers; strict-typed handoff/config parser at the boundary. Refines: library choices need named version pins not adjectives; build-order is schemas-first then scripts then tests; disk-flush-between-passes invariant explicit; coordinated single-rewrite-per-file in passes E + F; `_anonymizer_version` from `libraries/version.ts` constant with bump policy. Flags Codex's raw-hash-vs-graded-similarity observation as a legitimate open question for Leaf 9 coordination, not a defect at this leaf.
- Rebuttal-of-rebuttal addendum written at user request for deeper debate. Concedes six of Codex's ten rebuttal points: AST-backed range replacement for JS rewriting (drops `@babel/generator` dep, drops `babel-config.ts`, drops `babel-roundtrip-stability.test.ts`, adds `libraries/js-source-replace.ts`); determinism test reframed as two-anonymizer-runs byte identity (renames `parse5-roundtrip-stability.test.ts` → `output-determinism.test.ts`); typed-error-only top-level catch via `class AnonymizerHaltError`; drop speculative `network_filename_ledger_lock_timeout_seconds` config field, hard-code 30s constant; drop unconditional Leaf 1 direct-edit, replace with `data/network-config-coordination.json` published contract; bound `test/_fixtures/real-astro-dist/` to ~50KB. Identifies two already-aligned clarifications (artifact `_schema_version` distinction, single-rewrite-per-file refinement). Surfaces one minor question for synthesis (package-manager canonical: `bun.lockb` vs `package-lock.json`). Net for synthesis expands from three to ten action items, all in agreement between the two positions.
