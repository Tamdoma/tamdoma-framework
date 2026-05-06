# Position

Codex's implementation position is that execution should not start from the current `implementation/plan.md` as written, because it is still a placeholder. The inherited planning brief is substantive and approved enough to guide this pass, but the implementation synthesis must first convert those planning decisions into an execution-grade `implementation/plan.md` before `implement-issue` runs. Treating the placeholder implementation plan as sufficient would be the main process risk.

The implementation itself should be conservative and framework-standard:

1. Generate `.claude/skills/dev-anonymize-dom/` through `meta-create-skill` first.
2. Verify the generated `SKILL.md`, scaffold, subroutine tree, and `kit/quickref.md` stub before any enrichment edits.
3. Limit direct edits after generation to scripts, schemas, data files, tests, skill-local libraries, and the quickref body.
4. Preserve the generated current skill shape: `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, and `output-type: artifact`.

Implementation should treat the anonymizer as a deterministic post-build transformer, not as a creative or structural generation skill. It should operate per site on one built `07-build/dist/`, produce success artifacts only after verification passes, and produce a distinct failure artifact plus failed dist quarantine on error. Cross-site pairwise similarity must remain outside the anonymizer hot path; this skill emits per-site evidence for Leaf 9 to compare.

# Recommended Direction

Start by preparing a `meta-create-skill` handoff JSON for `dev-anonymize-dom` with the planned description, `output-type: artifact`, the full-pipeline process steps, validation checks, and the required subroutine targets:

- `phases/full-pipeline`
- `validation/post-anonymization`
- `targeted/css-classes-only-diagnostic`

Run `meta-create-skill`, then verify the generated folder and generated shape before enriching files. If the generated output differs from the current framework standard, stop and fix the handoff or generator path instead of hand-authoring around it.

After generation, implement the transformer as a small TypeScript/Bun toolset under the skill:

- Keep CLIs in `.claude/skills/dev-anonymize-dom/scripts/`.
- Put shared pure helpers under `.claude/skills/dev-anonymize-dom/libraries/` so hashing, tree walking, manifest building, parser adapters, and ledger locking are not duplicated across scripts.
- Keep schemas in `.claude/skills/dev-anonymize-dom/schemas/`.
- Keep operator data in `.claude/skills/dev-anonymize-dom/data/`.
- Keep fixtures and tests in `.claude/skills/dev-anonymize-dom/test/`.

Use parser-backed transformations throughout:

- CSS: `postcss` plus `postcss-selector-parser`.
- HTML/SVG: a real HTML parser with serialization support; prefer a single parser stack that can preserve enough document structure for deterministic rewrites.
- JS: an ESTree parser and walker for the pinned safe set only.
- Schemas: use the repo's existing AJV dependency where possible.

The JS rewrite boundary should be strict. Rewrite only literal class strings in:

- `classList.add/remove/toggle/contains`
- `className = "literal"`
- `setAttribute("class", "literal")`

Any template literal, variable, concatenation, conditional, computed access, helper-returned string, or unknown class API should halt with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` and file plus source location. This is the right failure mode because a missed class rewrite can silently break styling or leave a shared fingerprint.

The pipeline should be implemented as a single ordered orchestrator with small pure passes:

1. Load and validate handoff/config.
2. Compute `source_dist_hash` using the pinned tree-hash exclusion list.
3. Run the two-hash idempotency check.
4. Strip generator fingerprints with HTML traversal.
5. Enumerate and map class tokens from built CSS/SVG.
6. Rewrite CSS, HTML, SVG, and safe JS class references.
7. Rename `_astro/` to the site-specific asset directory.
8. Re-salt inner asset filename hashes from post-mutation bytes plus site seed.
9. Rewrite references in HTML/CSS/JS/SVG in lockstep.
10. Skip DOM permutation unless `dom_permutation_enabled` is true.
11. Verify residual fingerprints, references, orphan classes, schemas, idempotency fields, and filename ledger state.
12. Emit `anonymizer-summary.json` and `anonymizer-report.json` only after verification succeeds.

Ledger handling should be anonymizer-owned and atomic. Use a lock-file protocol with exclusive create semantics, read the current ledger while holding the lock, detect collisions, write a temp ledger with the appended filenames, atomically replace the ledger, then release the lock. Do not rely on Leaf 17 scheduling to make this safe.

Failure handling should be explicit and non-success-shaped. On pass failure, compute the failed dist quarantine path, rename `dist/` to `dist.failed.<ISO-timestamp>/`, write `07-build/anonymizer-failure.json` with the failed pass, error code, context, and final failed dist path, and leave success artifacts absent. Do not catch broadly; each pass should raise named errors with structured context.

The implementation plan synthesis should also decide whether to add any tiny schema coordination notes for Leaves 1, 9, 11, and 17. Do not implement those sibling leaves here.

# Risks

1. **Process drift from meta-create-skill**: The planning contract is explicit that `dev-anonymize-dom` must be generated. Hand-authoring `SKILL.md` or the subroutine tree would violate the issue even if the final files look plausible.

2. **Placeholder implementation plan**: The current implementation brief has only pending sections. Before execution, synthesis must promote the planning contract into concrete ordered implementation steps. Otherwise implementers will be relying on consultant prose instead of the canonical execution plan.

3. **Parser/serializer churn**: HTML and SVG parser choices can produce noisy output rewrites. Tests need fixture assertions for semantic preservation and deterministic serialization, not just absence of old strings.

4. **CSS selector edge cases**: Tailwind arbitrary values, escaped selectors, pseudo-selectors, grouped selectors, and at-rules can break naive class mapping. The CSS pass should be built around parser tokens and golden fixtures.

5. **JS under-rewrite or over-rewrite**: Conservative safe-list rewriting is correct, but it will halt on dynamic class construction. That may expose existing build patterns that need upstream cleanup. Do not expand the JS rewrite surface casually.

6. **Failure ordering ambiguity**: The inherited plan requires failure artifacts to include the quarantined dist path and no success artifacts. The execution plan should pin the rename/write order so partial failure cannot leave confusing state.

7. **Raw hash versus similarity semantics**: The planning brief says Leaf 9 gates pairwise similarity using `dom_shape_hash`. A raw hash is strong equality evidence, not a graded similarity metric. This anonymizer should not add pairwise comparison to compensate; it should emit the agreed per-site evidence and leave any richer similarity payload to Leaf 9 planning if needed.

8. **Atomicity on Windows**: Ledger locking and atomic replace must be implemented using Node filesystem primitives that are actually atomic on the target filesystem. The test fixture should run parallel writers, not only sequential collision checks.

9. **Success artifact confusion**: If summary or report is written before all verification passes, downstream deploy/audit can mistake a failed run for a successful run. Success artifacts must be final writes.

# Simpler Alternative

The smallest acceptable implementation is still the generated skill plus deterministic transformer, but the optional and diagnostic surfaces can stay minimal:

- Keep DOM permutation implemented as a default-off pass with narrow fixtures, or defer its body behind an explicit `dom_permutation_enabled` gate if synthesis accepts that no-op default path.
- Emit the reversibility map only behind the planned opt-in flag.
- Keep `css-classes-only-diagnostic` thin: run the class mapping pass on fixtures or a target dist and emit the opt-in map, without adding extra diagnostic modes.

What cannot be simplified away:

- `meta-create-skill` generation.
- Parser-backed CSS/HTML/SVG/JS rewrites.
- Two-hash idempotency.
- Post-mutation inner filename re-salt.
- Atomic filename ledger.
- Distinct failure artifact.
- Acceptance tests for deterministic multi-site behavior, idempotency, collision handling, safe JS rewrites, and schema validation.

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it is no longer placeholder text.
- [ ] Include an inherited intent snapshot derived from `planning/plan.md`.
- [ ] Include an ordered generation-first workstream for `meta-create-skill`.
- [ ] Create a checked-in handoff JSON or documented handoff payload for `meta-create-skill`.
- [ ] Run `meta-create-skill` to generate `.claude/skills/dev-anonymize-dom/`.
- [ ] Verify generated `SKILL.md`, initial scaffold, subroutine tree, and `kit/quickref.md` stub exist.
- [ ] Verify generated skill frontmatter includes `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, and `output-type: artifact`.
- [ ] Enrich only scripts, schemas, data files, tests, skill-local libraries, and quickref body after generation.
- [ ] Add version-pinned parser dependencies to `package.json` and lockfile through the project package manager.
- [ ] Implement a strict typed handoff/config parser at the boundary.
- [ ] Implement deterministic tree hashing with recorded exclusions.
- [ ] Implement two-hash idempotency with `ALREADY_ANONYMIZED` and `DIST_DRIFT_DETECTED`.
- [ ] Implement parser-backed generator fingerprint stripping.
- [ ] Implement PostCSS-backed class enumeration and deterministic frequency-plus-seed mapping.
- [ ] Implement parser-backed CSS/HTML/SVG class rewrites.
- [ ] Implement AST-backed JS safe-list class rewrites and ambiguity halts.
- [ ] Implement asset directory rename and parser-backed reference rewrites.
- [ ] Implement post-mutation inner filename re-salt and reference rewrites.
- [ ] Implement atomic network filename ledger locking, collision detection, and replace.
- [ ] Keep cross-site pairwise similarity out of the anonymizer runtime.
- [ ] Keep DOM permutation off by default and constrained to the inherited allow-list.
- [ ] Emit success summary/report only after verification succeeds.
- [ ] Emit failure artifact only on failure, at the distinct failure path, with no success artifacts.
- [ ] Validate every emitted artifact against schemas.
- [ ] Add acceptance fixtures for generator stripping, class rewrite correctness, asset rename completeness, inner hash recompute, idempotency, drift detection, failure artifact separation, JS boundaries, reversibility default-off, DOM permutation safety, and ledger atomicity.
- [ ] Run `bun install` after dependency changes.
- [ ] Run skill-local tests.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is strong on concrete execution mechanics. I would carry forward several of its details into synthesis:

- The dependency family is directionally right: PostCSS, a selector parser, parse5 or an equivalent HTML parser, an ESTree/Babel-class JS parser, and AJV.
- The pass-order warning is important. CSS class hashing mutates CSS bytes before inner asset hashes are computed, so the implementation cannot stream or parallelize those passes inside a single site.
- The idempotency check must happen before the first write.
- Schemas and data files should be authored before scripts so emitters and tests can validate against real contracts.
- Shared helpers for site seed derivation, tree hashing, atomic ledger writes, typed halt errors, and versioning are the right DRY boundary.
- The corrupted-manifest halt and parser round-trip tests are useful additions to the acceptance harness.
- The DOM permutation simpler alternative should be recorded and rejected, because the planning brief kept it as an opt-in pass.

The synthesis should still correct several points before execution.

First, the phase brief is not execution-ready yet. Claude says the planning brief is execution-ready, and the planning brief is indeed detailed enough to inherit from. But the consult workflow treats `implementation/plan.md` as the canonical execution plan, and that file still contains only `Pending` sections. Implementation synthesis must rewrite it before `implement-issue` runs. Otherwise the issue would execute from consultant files instead of the judge file.

Second, dependency choices should be pinned by implementation synthesis, not by unilateral consultant assertion. Claude's proposed packages are sensible, but exact versions must be verified against the current framework package manager and lockfile behavior. The repo currently has `package.json` and `package-lock.json`, while the planning brief says dependencies are resolved by `bun install`. The synthesized plan should state the package-manager action explicitly and keep lockfile churn intentional.

Third, the parser-backed JS strategy should avoid whole-file JS regeneration where possible. Babel parser/traverse is fine for detection, but using `@babel/generator` to rewrite entire JS files can reformat untouched code and create noisy deterministic-output problems. A better implementation path is AST-backed detection with source-location/range replacement for the literal class strings in the known safe APIs. If a file lacks stable ranges or contains ambiguous constructs, halt with `JS_AMBIGUOUS_CLASS_CONSTRUCTION`. This satisfies the parser-backed requirement while minimizing byte churn.

Fourth, the HTML/parser stability test should not require raw parse-and-serialize byte identity for every representative Astro file. Some parser serializers normalize harmless syntax. The requirement should be deterministic serialization after transformation plus semantic preservation of non-targeted content. Golden fixtures should assert exactly what the anonymizer owns: stripped generator fingerprints, rewritten class tokens, rewritten asset references, preserved JSON-LD payloads, preserved content text, stable output on second run, and no success artifact before verification.

Fifth, Claude's "single coordinated rewrite per file" idea is good, but it needs precise staging. The asset directory mapping and inner filename mapping can both be computed before rewriting references, then each HTML/CSS/JS/SVG file can be parsed once and serialized once for both substitutions. That keeps the planning brief's logical two-pass asset contract while avoiding two parser round trips per file.

Sixth, top-level failure handling should be typed, not a broad catch-all. The implementation needs a single controlled boundary that catches known anonymizer halt errors, quarantines `dist/`, emits `anonymizer-failure.json`, and exits `PIPELINE_FAILED`. Programming errors or unexpected thrown values should not be converted into polished operator failures unless they carry the required structured context. This keeps the planned failure artifact without introducing success-shaped error handling.

Seventh, the proposed `network_filename_ledger_lock_timeout_seconds` field is scope creep. The planning brief names the network config fields to coordinate with Leaf 1, and adding an eighth field during this issue widens the contract. Keep the atomic lock timeout as an implementation constant unless implementation synthesis explicitly decides that Leaf 1 owns a new config field.

Eighth, the Leaf 1 edit should remain a synthesis decision, not an automatic implementation step. The planning brief says the network config fields live in Leaf 1 and must be coordinated at implementation. That does not necessarily mean this Leaf 8 issue should directly edit the sibling Leaf 1 schema. If synthesis includes a direct Leaf 1 schema edit, it must name the exact file and keep it to the seven already-agreed fields. Otherwise this issue should publish the contract in `dev-anonymize-dom` schemas/quickref and leave the sibling edit to Leaf 1.

Ninth, artifact `_schema_version: "1.0.0"` is acceptable only for the anonymizer's emitted JSON artifacts if synthesis wants artifact schemas to start at v1. It must not leak into generated `SKILL.md`; the generated skill shape remains `_schema_version: "3.0.0"` per the planning decision and user steering.

Tenth, a committed "real Astro dist" fixture should be bounded. A small captured fixture is useful; a full build snapshot could create noise, large diffs, and asset churn outside the issue's purpose. The synthesis should require a minimal representative fixture, not a broad committed production `dist/`.

My merged recommendation for synthesis: keep Claude's milestone structure and concrete helper/test additions, but make implementation synthesis the gate, keep generation-first meta-create-skill as the first durable action, prefer targeted source-range JS rewrites over whole-file generation, avoid new config fields, keep Leaf 1 edits tightly scoped or coordination-only, and preserve the default-off DOM permutation pass required by planning.

### Rebuttal of Claude's Rebuttal Addendum

Claude's rebuttal lands in a productive place. It concedes the important process gate, tightens the ledger primitive, moves shared helpers to the framework-standard `libraries/` location, upgrades the ledger test to real concurrency, and accepts strict typed boundary parsing. Those concessions should go straight into synthesis.

I would sharpen the remaining synthesis boundary this way:

1. **Version pins need verification, not blind adoption.** Claude is right that implementation synthesis should name concrete parser packages instead of leaving "real parser" as an adjective. But exact semver pins should be verified against the repo's package-manager reality at execution time. The worktree has `package.json` and `package-lock.json`, while the planning brief says `bun install`; synthesis should require one intentional package-manager path, lockfile update, and smoke import. It should not canonize potentially stale versions from consultant prose without install evidence.

2. **Babel parser/traverse can be adopted without making Babel generator the default writer.** Claude's rebuttal still treats `@babel/generator` as the round-trip-safe writer. I disagree with that default. The safer execution rule is: parse with Babel-class tooling, locate the known safe literal class strings, replace only those source ranges, and preserve all other JS bytes. Use a generator only for tiny fixture-controlled JS or if source ranges are unavailable and the file is already within the known safe set. Whole-file generation should not be the normal path because it creates formatter churn the anonymizer does not own.

3. **Parser stability tests should prove owned invariants, not universal byte identity.** Claude's byte-identical parse5 and Babel round-trip tests are too strict as acceptance gates. The anonymizer's contract is deterministic output, semantic preservation outside owned rewrites, no residual fingerprints, no orphan class references, stable second-run behavior, and success artifacts only after verification. A parser can normalize harmless syntax and still be acceptable if the transformed output is deterministic and the preserved payloads, especially JSON-LD and content text, remain intact.

4. **The disk-flush invariant should be scoped to durable stage completion.** Claude is right that pass boundaries cannot overlap and that later passes must see completed prior mutations. Synthesis should say each pass writes through its own staged file operations and completes before the next pass enumerates files. Requiring blanket fsync after every touched file may make tests and local runs painfully slow on Windows. The hard fsync requirement belongs to the ledger and any temp-then-rename artifact commit; normal dist rewrites need deterministic stage completion, not necessarily per-file durability semantics.

5. **Single parse per reference-bearing file is best framed as a combined asset-reference rewrite stage.** Claude's "passes E and F single rewrite per file" rule is right in spirit, but the implementation plan should make it explicit: compute both directory mapping and inner filename mapping first, then run one parser-backed reference rewrite per affected file. That preserves the planning brief's two-pass asset fingerprint contract while avoiding duplicate serialization.

6. **Leaf 1 direct edits remain unresolved until synthesis names the file.** Claude's rebuttal concedes the issue, but still wants the implementation plan to possibly include direct Leaf 1 edits. I would keep this stricter: if the implementation synthesis cannot name the exact Leaf 1 network-config schema file and prove the edit is limited to the seven already-agreed fields, do not put the edit in this issue. Publish the contract in the anonymizer schemas and quickref, then leave the sibling schema change to Leaf 1.

7. **The `dom_shape_hash` gap should become a coordination note, not a new anonymizer payload.** Claude correctly recognizes the raw-hash-versus-graded-similarity problem. The anonymizer should still emit exactly the agreed per-site evidence unless Leaf 9 planning asks for a token sequence or profile payload. Do not add `dom_shape_profile`, shingles, edit-distance inputs, or pairwise math to this implementation plan. That belongs to Leaf 9 synthesis.

8. **DOM permutation remains implemented but boring by default.** Claude and Codex now agree not to drop it. Synthesis should keep the pass default-off, allow-listed, test-covered, and small. No extra operator modes, no broad semantic inference, and no attempt to compensate for Leaf 7 variance from inside the anonymizer.

The final synthesis should therefore merge the debate into a clean implementation plan with these decisions:

- Rewrite `implementation/plan.md` first; consultant files are inputs, not the execution contract.
- Generate `dev-anonymize-dom` through `meta-create-skill`; direct edits only after scaffold verification.
- Use `libraries/` for shared helpers and `scripts/` for CLIs.
- Adopt named parser packages after package-manager verification and smoke imports.
- Prefer source-range JS literal rewrites over whole-file JS generation.
- Implement ledger updates with exclusive lock plus temp-write, fsync, and atomic replace.
- Use real concurrent ledger tests.
- Use combined asset reference rewriting after both asset mappings are known.
- Keep Leaf 1 edits out unless synthesis can name and tightly bound the target file.
- Flag Leaf 9's graded-similarity semantics without expanding this leaf's runtime scope.

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live repo skill/package context. Claude's implementation position was not read.
- Codex rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
- Codex rebuttal-of-rebuttal addendum written after the user explicitly requested a deeper implementation debate; Claude's rebuttal addendum was read for this second-round response.
