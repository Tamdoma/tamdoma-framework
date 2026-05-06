# Planning — DOM Anonymizer

## User Intent Snapshot

- **Requested change**: Define the post-build sanitizer skill that runs after `dev-build-astro` produces `07-build/dist/`, strips Astro fingerprints, hashes Tailwind class names per site, mangles asset filenames per site (directory rename plus inner content-hash re-salt), and emits per-site evidence — so identical-template-produced sites within one network do not share DOM/CSS/asset fingerprints that allow Google's footprint detectors to cluster them.
- **Outcome sought**: A new sibling skill (`dev-anonymize-dom`, sibling to `dev-build-astro`) that, given a built `dist/` directory plus a per-site seed, transforms `dist/` in place and writes a slim `07-build/anonymizer-summary.json` plus a forensic `07-build/anonymizer-report.json` describing every change. Output is byte-deterministic on the same `dist/` content + same seed + same config + same anonymizer version; resume reproduces identical sanitized output. Failure writes `07-build/anonymizer-failure.json` at a distinct path so downstream consumers cannot mistake failure for success.
- **Why this matters now**: The seed's footprint risk register (lines 280-294) lists three risks this skill mitigates: generator metadata (line 284), identical asset filenames (line 286), and identical DOM trees (line 285 — partially, working in concert with Leaves 6+7). Without this skill, every site in a 10-site network ships `<meta name="generator" content="Astro">`, identical Tailwind atomic class names (`bg-blue-500 text-white px-4`), and predictable `_astro/index.abc123.css` paths. Two of those three are detectable by automated scrapers; the third is detectable by manual review. Leaf 11 (cf-pages-deployer) is downstream and the orchestrator (Leaf 17) requires this skill to run between build and deploy. Pinning the transformation contract, the hash strategy, the manifest schema, and the verification boundary in planning prevents downstream rebuilds across Leaves 1, 9, 11, and 17.
- **Constraints and exclusions**: No section reordering (Leaf 7's layout-plan owns structural variance — anonymizer must not override it). No content edits (Leaf 10 owns content). No image transformations (Leaf 6 owns images). No JSON-LD edits (Leaf 3 owns schema payloads — anonymizer preserves them verbatim). No semantic HTML changes (h1 ordering, list nesting, ARIA roles preserved). Rendered HTML, including `dist/index.html`, IS in scope for mechanical fingerprint stripping and reference/class rewrites. Robots and sitemap remain out of scope because they are SEO/build surfaces, not DOM/CSS/asset fingerprint surfaces.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Per-site execution must be isolated and deterministic for the same built input, seed, config, and anonymizer version. Hashing and rewrite passes should be linear over built file size where possible.
- **Decision trigger**: Synthesis approves the transformation set, the class-name hash strategy, the two-hash idempotency model, the structural-hash split, the inner-asset re-salt fingerprint contract, the failure-artifact separation, the atomic ledger contract, the parser-dependency ownership, the manifest schemas, and the verification boundary between this skill and Leaf 9's audit.

## Scope

**In scope:**

1. New skill folder `.claude/skills/dev-anonymize-dom/` created through `meta-create-skill`, with generated `SKILL.md`, initial scaffold, subroutine tree, and quickref stub. Generated skill shape follows current framework standards: `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, `output-type: artifact`. Post-generation direct edits are limited to transformer scripts, manifest/summary emitters, schemas, data files, tests, shared anonymizer libraries, and the quickref body.
2. **Generator-fingerprint strip**: remove `<meta name="generator">`, `<meta name="astro-*">`, `data-astro-cid-*` attributes, `data-astro-source-*` attributes, `<!-- Astro -->` comments, any framework-injected attributes (`data-svelte-*`, `data-vite-*`). Pattern list externalized at `data/generator-fingerprint-patterns.json`.
3. **CSS class-name hash (parser-backed)**: enumerate all class names from `dist/_astro/*.css` and `dist/**/*.svg` using a strict CSS parser (PostCSS plus a selector parser); count occurrence frequency; build a deterministic per-site mapping where most-frequent classes get shortest mangled suffixes (Huffman-style anti-recovery), with ties broken by `sha256(class-name + site-seed)`; mangled output `_<site-hash-8-hex>_<base36-seq>` starting at `a`; apply mapping to all CSS rules, all `class=""` attributes in `dist/**/*.html` and `dist/**/*.svg`, all SVG `<style>` blocks, and inline JS that references class names through known class APIs only.
4. **CSS/JS asset filename mangling (two-pass)**: rename `_astro/` directory to `_a-<site-hash-8-hex>/` (or operator-configured prefix), then re-compute every inner asset filename's hash component as `<basename>.<sha8(post-mutation-bytes + site-seed)>.<ext>`. The re-salt happens AFTER content-mutating passes (CSS class hash mutates CSS bytes), so the new filename is a real fingerprint of the post-mutation bytes salted per site, not an opaque tag. Update all `<link>`, `<script>`, `<img>`, CSS `url()`, and JS dynamic-import references in lockstep.
5. **Optional non-semantic DOM permutation**: hash-seeded reorder of sibling elements that share role and have no meaningful order. OFF by default. Operator opts in via network config flag `dom_permutation_enabled`. Allow-list narrow: only permutable contexts tagged `[data-permutable="true"]` or recognized roles (`[data-role="service-grid"]`, `[data-role="testimonial-deck"]`).
6. **Slim summary emitter** at `07-build/anonymizer-summary.json` (success only, after verify subroutine passes): `{_schema_version, site_id, dom_shape_hash, asset_dir_prefix, class_hash_prefix, inner_filename_count, status: "ok"}`. Stable known path. Leaf 9 reads this for fast cross-site comparison.
7. **Forensic manifest emitter** at `07-build/anonymizer-report.json` (success only, after verify subroutine passes): full transformation evidence including generator-strip counts, class mapping count + sample, asset directory rename, inner filename mapping count, DOM permutation counts, `dom_shape_hash` (pre and post within a single site for shape preservation), `class_token_snapshot` (pre-mangling canonical class token set, sorted, JSON-stable), `source_dist_hash`, `output_dist_hash`, `seed_fingerprint`, `config_fingerprint`, `_anonymizer_version`, idempotency exclusion list applied.
8. **Failure artifact emitter** at `07-build/anonymizer-failure.json` (failure only): records the failed pass identifier, error code, error context, and the path of the renamed `dist.failed.<ISO-timestamp>/` directory. Distinct path from success artifacts so downstream consumers cannot path-existence-confuse failure with success.
9. **Reversibility map** at `07-build/class-name-map.json` (operator-opt-in via `reversibility_map_emit: true`): full mapping `original → mangled` for debugging. Default OFF (footprint defense — leaving the map in `dist/` would defeat the purpose; even at `07-build/` operator must remember to scrub before deploy). File header carries an explicit "DO NOT DEPLOY" notice.
10. **Per-site PRNG**: `sha256(persona.id|niche|geography|seed)` consistent with batch-02 leaves; per-build subkey (`...:dom-anonymizer:v1`) so per-site mappings are stable across resume but distinct per site. Subkey allows future versions to bump without breaking existing sites' resume contracts.
11. **Two-hash idempotency state model**: manifest records `source_dist_hash` (pristine input fingerprint), `output_dist_hash` (post-anonymization fingerprint), `seed_fingerprint`, `config_fingerprint`, `_anonymizer_version`. On startup: if current `dist/` hash equals `output_dist_hash` with matching seed/config/version, return `ALREADY_ANONYMIZED` and exit clean; if it equals `source_dist_hash`, run; if it matches neither, halt with `DIST_DRIFT_DETECTED`. Both hashes apply the exclusion list at `data/idempotency-exclusions.json` (defaults `.DS_Store`, `.git*`, `_anonymizer_*`; operator-extensible). Exclusion list itself is recorded in the manifest so Leaf 9 can warn on operator-weakened exclusions.
12. **Atomic cross-site network filename ledger**: anonymizer reads ledger from `network_config.network_filename_ledger_path`, computes its own filename set, refuses to write if any inner filename collides with a prior site's filenames, halts with `NETWORK_FILENAME_COLLISION` plus operator-actionable resolution steps. After successful write, atomically appends its filenames to the ledger. Atomic read/append/write is a hard contract that holds under both sequential and parallel per-site execution — not a downstream-orchestrator-choice optimization.
13. **`dom_shape_hash` (value-free)**: digest of normalized DOM tree (tag names + attribute keys + child counts; values, classes, and asset paths excluded). Computed pre-anonymization and post-anonymization; pre = post within a single site asserts anonymization did not break shape. Cross-site `dom_shape_hash` similarity is the metric Leaf 9's `structural_similarity_threshold` gates on.
14. **`class_token_snapshot`**: pre-mangling canonical class token set per site, sorted, JSON-stable, recorded in the full manifest only. Leaf 9 reads this forensically to verify template-clustering risk is what they expected. The post-mangling token set is per-site-unique by construction and is NOT a useful similarity signal in either direction.
15. **Acceptance harness** at `.claude/skills/dev-anonymize-dom/test/`: golden-file fixtures, per-site deterministic simulation showing zero generator metadata, distinct class/asset fingerprints per site seed, atomic filename-ledger collision handling, idempotency check (running anonymizer twice on same input + seed produces identical output and `ALREADY_ANONYMIZED` exit on the second run). The 10-site multi-seed test is a fixture-driven distinctness simulation, not a runtime cross-site check; cross-site pairwise similarity comparison belongs to Leaf 9's audit.
16. **Subroutine surface**: `validation/post-anonymization` (re-checks a sanitized `dist/` for completeness; emits `verification-report.json`), `phases/full-pipeline` (full re-run; the default invocation path), `targeted/css-classes-only-diagnostic` (only runs CSS class hash + reversibility map; useful for debugging style breaks).

**Out of scope:**

- Section-order shuffling (Leaf 7's layout-plan owns; anonymizer must NOT override).
- Content edits or rewrites (Leaf 10 owns content).
- Image transformations or SVG bytes mangling (Leaf 6 owns images; SVG `class=""` and `<style>` references ARE rewritten as part of the CSS class-name hash, but SVG content otherwise untouched).
- JSON-LD payload edits (Leaf 3 owns schema; preserved verbatim).
- Sitemap/robots edits (build-phase output).
- Semantic HTML restructuring (no h1→h2 reorder, no list reflow).
- HTML/CSS minification (separate build concern; if `dev-build-astro` minifies, anonymizer operates on minified output).
- Cross-site pairwise similarity computation in the per-site hot path (Leaf 9's audit owns; anonymizer emits `dom_shape_hash` and `class_token_snapshot` per site for Leaf 9 to compare).
- EXIF strip (Leaf 6 manifest contracts the requirement; Leaf 9 audit verifies on operator-dropped rasters; no EXIF handling here because `dist/` images are operator-prepared and pass through).
- Inline `style=""` attribute mangling (no class names to mangle; presence is included in `dom_shape_hash` at attribute-key level only; operators concerned about inline-style overlap configure `dev-build-astro` to disable critical-CSS inlining for satellite networks).

## Non-Goals

- Do not extend `dev-build-astro` with anonymization. Its surface is build orchestration; post-build sanitization is a separate concern with different invariants (no semantic edits) and different invocation context (per-site, post-build).
- Do not LLM-emit class-name mappings or DOM permutation choices. Hash-seeded mapping only. Resume byte-determinism is mandatory.
- Do not attempt to disguise that the site is Astro-built by *editorial* changes (e.g., rewriting copy to sound less templated). That is content-weaver territory and out of scope here.
- Do not write the reversibility map by default — leaving `class-name-map.json` deployable defeats the footprint defense. Reversibility is operator-opt-in for debugging only.
- Do not couple the anonymizer to a specific Tailwind version. Class-name enumeration is parsed from generated CSS, not from a Tailwind-specific source. Works for any CSS framework that emits atomic classes.
- Do not run a separate CSS minifier or JS minifier. The anonymizer is class-rewriting plus filename mangling only.
- Do not reorder sections, swap component variants, or change the layout-plan output. Leaf 7 owns those decisions.
- Do not use regex as the transformation engine for CSS/HTML/JS rewrites. Parser-backed transforms only. Regex is allowed only for verification scans and simple residual string checks (verifier sweeps, not rewrites).
- Do not write a success-shaped manifest on failure. Failure writes `anonymizer-failure.json` at a distinct path; success-only `anonymizer-report.json` and `anonymizer-summary.json` are written only after the verify subroutine passes.
- Do not declare PostCSS or other parsers as ambient peer dependencies. Project-managed, version-pinned dependencies in `package.json` only.

## Deliverables

1. **Generated skill folder** at `.claude/skills/dev-anonymize-dom/` created by `meta-create-skill`; generated `SKILL.md`, initial scaffold, subroutine tree, and `kit/quickref.md` stub follow current framework standards (`_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, `output-type: artifact`). Manual implementation edits enrich only scripts, schemas, data files, tests, shared anonymizer libraries, and the quickref body.
2. **Generator-strip pass** at `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` removing meta tags, attributes, comments listed in scope item 2 using parser-backed HTML traversal.
3. **CSS class-name hasher** at `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`: PostCSS-backed enumeration; frequency-then-hash mapping; rewrites CSS rules, HTML `class=""`, SVG `class=""` and `<style>` blocks, inline JS through known class APIs only.
4. **Asset filename mangler** at `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts`: parent-directory rename plus inner content-hash re-salt on post-mutation bytes; parser-backed reference rewriting in HTML, CSS, JS.
5. **Inner content-hash re-salter** at `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`: walks renamed asset directory after CSS class hash has mutated CSS bytes; computes `<basename>.<sha8(post-mutation-bytes + site-seed)>.<ext>`; updates references in lockstep.
6. **Optional DOM permuter** at `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`: OFF by default; operator-opt-in; allow-listed contexts only; halts with `PERMUTATION_BREAKS_SEMANTIC` if `:first-child`/`:last-child` style dependencies are detected on the permutable context.
7. **Slim summary emitter** at `.claude/skills/dev-anonymize-dom/scripts/emit-summary.ts`: writes `07-build/anonymizer-summary.json` per scope item 6.
8. **Forensic manifest emitter** at `.claude/skills/dev-anonymize-dom/scripts/emit-manifest.ts`: writes `07-build/anonymizer-report.json` per scope item 7.
9. **Failure artifact emitter** at `.claude/skills/dev-anonymize-dom/scripts/emit-failure.ts`: writes `07-build/anonymizer-failure.json` per scope item 8.
10. **Pipeline orchestrator** at `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`: chains generator-strip → CSS class hash → asset directory rename → inner content-hash re-salt → optional DOM permute → verify → emit summary + manifest. Halt-on-error semantics: any pass failure renames `dist/` to `dist.failed.<ISO-timestamp>/`, writes `anonymizer-failure.json`, exits with `PIPELINE_FAILED`.
11. **JSON Schemas** at `.claude/skills/dev-anonymize-dom/schemas/`: `anonymizer-summary.schema.json`, `anonymizer-report.schema.json`, `anonymizer-failure.schema.json`, `class-name-map.schema.json`. All draft 2020-12, `additionalProperties: false`, `_schema_version`.
12. **Pattern data** at `.claude/skills/dev-anonymize-dom/data/`: `generator-fingerprint-patterns.json` (externalized strip patterns for auditability and easy extension), `idempotency-exclusions.json` (defaults plus operator-extension semantics).
13. **Validation subroutine** at `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`: re-scans sanitized `dist/` for residual generator fingerprints, residual `_astro/` references, residual Tailwind primitives in HTML class attributes, unsalted Astro-default content-hashes, and cross-site filename collisions against ledger. Pinned check set; emits `verification-report.json`.
14. **Full-pipeline phase subroutine** at `.claude/skills/dev-anonymize-dom/subroutines/phases/full-pipeline.md`: invokes the full pipeline; primary entry point.
15. **Diagnostic subroutine** at `.claude/skills/dev-anonymize-dom/subroutines/targeted/css-classes-only-diagnostic.md`: only runs CSS class hash + reversibility map emission; for diagnostic use when operator wants to inspect mappings without rewriting HTML.
16. **Acceptance harness** at `.claude/skills/dev-anonymize-dom/test/` with: 10-site fixture-driven distinctness simulation, idempotency (second run returns `ALREADY_ANONYMIZED`), generator-strip completeness, CSS rewrite correctness (no orphan classes), asset rename completeness (no residual `_astro/`), inner content-hash uniqueness across sites, DOM permutation semantic safety, manifest/summary/failure schema validation, reversibility default-off, network filename ledger atomicity (synthetic parallel/collision fixture), drift detection (`DIST_DRIFT_DETECTED` halt fires correctly).
17. **Project dependencies in `package.json`**: PostCSS, a CSS selector parser, a real HTML parser, a JS AST parser, plus AJV (already in repo) for schema validation. Version-pinned, installed at framework setup.

## Inputs Reviewed

1. Seed parent issue at `issues/P-draft-seo-satellite-network-blueprint.md` lines 489-498 (Leaf 8 spec) and lines 284-286 (footprint risk register entries this skill mitigates: generator metadata, identical DOM trees, identical asset filenames) and line 383-384 (quality gate: DOM uniqueness + generator metadata absent).
2. Per-site filesystem at seed lines 230-241 — `07-build/dist/` is the input, transformed in place.
3. Sibling Leaf 11 (`P-draft-cf-pages-deployer`) seed spec at lines ~510-520: deployer consumes the sanitized `dist/` directly. No intermediate format.
4. Sibling Leaf 9 (`P-draft-pbn-quality-audit`) seed spec at lines 500-508: audit verifies "DOM uniqueness pairwise structural-hash similarity below configured threshold" and "Generator metadata absent" — the audit consumes both `dist/` and `anonymizer-summary.json` (fast) plus `anonymizer-report.json` (forensic).
5. Sibling Leaf 7 (`P-draft-design-system-picker-from-pool`) plan: layout-plan owns section-level ordering and `network_structural_variance_hash`. Anonymizer must not override this; anonymizer's `dom_shape_hash` is at the *post-anonymization* DOM level (different scope: after Leaf 7's layout decisions are baked into HTML).
6. Sibling Leaf 1 (`P-draft-foundation-workspace-and-config`) plan: network config schema includes anonymizer thresholds and behavior flags.
7. Sibling Leaf 17 (orchestrator) seed spec: orchestrator runs anonymizer between `dev-build-astro` success and `cf-pages-deployer` invocation. Orchestrator owns the network filename ledger file's existence; this skill atomically reads/appends/writes it.
8. Existing skill `dev-build-astro` at `.claude/skills/dev-build-astro/SKILL.md` lines 1-50 — confirms it owns build orchestration with `output-type: log`, `workspace: development`, complex variant tables; sibling-skill placement for anonymizer is consistent.
9. Framework Skill Creation Standard in `issues/satellite-network/SERIES.md` and the local meta-create-skill templates: dictate the generated skill shape and the post-generation enrichment boundary.

## Findings

1. **Sibling skill placement, not subroutine on `dev-build-astro`.** `dev-build-astro` is a heavyweight production skill owning build orchestration with workspace `development` and an extensive variant table. Bolting per-site footprint sanitization onto it pollutes its surface (different invariants, different invocation context, different workspace alignment — `seo` for the satellite-network use, not `development`). A sibling skill at `.claude/skills/dev-anonymize-dom/` is the consistent pattern with prior leaves.
2. **Section-order shuffling must NOT live in the anonymizer.** Leaf 7's layout-plan generator owns section-level ordering and produces `network_structural_variance_hash`. If the anonymizer also reorders sections, the rendered output diverges from the layout-plan, breaking dev-build-astro's source-of-truth model and potentially breaking content-weaver's per-section content placement (Leaf 10). Section reorder is layout-plan responsibility; anonymizer operates one level below at non-semantic DOM siblings within sections.
3. **Class-name hashing must rewrite consistently across CSS, HTML, SVG, and inline JS, or styles break.** Tailwind's atomic-class system ships full classes in HTML (`class="bg-blue-500 text-white px-4"`) referencing rules in the generated CSS (`.bg-blue-500 { ... }`). Renaming the HTML attribute without renaming the CSS rule kills the style. The transform must be a single coordinated mapping pass: enumerate all class names from CSS and SVG `<style>` blocks first (the source of truth), build the mapping by frequency-then-hash, then rewrite CSS + HTML + SVG `class=""` + SVG `<style>` + inline JS in lockstep. Parser-backed only; regex is verification-only.
4. **Frequency-then-hash class enumeration is the right anti-recovery contract.** Alphabetical-sort enumeration produces a recoverable mapping (adversaries who know Tailwind's class set can sort and compare positions to mangled output). Frequency-descending assignment with `sha256(class-name + site-seed)` tie-breaker doubles as Huffman-style compression and adversarial-recovery defense: an adversary cannot pre-compute the mapping without the per-site seed, AND most-used classes get shortest codes. Algorithm is deterministic from parsed CSS plus per-site seed only — no cross-site information needed.
5. **Hash output naming.** Hash output `_<site-hash-8-hex>_<base36-seq>` is safe (leading underscore is a valid CSS identifier; alphanumeric body avoids special chars; sequential suffix is collision-free within a site). Site-hash prefix at 8 hex chars (32 bits) gives ~1 in 4 billion collision probability between any two sites in a network — well under any realistic network size. Sequential suffix is 1-3 chars (alphanumeric base-36) so total mangled class is `_abc12345_a` to `_abc12345_zzz` (~46k distinct classes per site, more than any realistic Tailwind output). Per-site prefix is defensive — even if two sites accidentally share a CDN edge cache, their classes do not collide.
6. **Asset filename mangling: directory rename PLUS inner content-hash re-salt on post-mutation bytes.** Astro emits content-hashed filenames in `_astro/` (`_astro/index.abc123.css`). Two sites built from the same template produce identical content-hashes → identical inner filenames. Renaming only the parent directory (`_astro/` → `_a-<site-hash>/`) leaves the inner-file basenames identical — `_a-abc123/index.abc123.css` and `_a-def456/index.abc123.css` are still trivially correlatable by `md5(content) → known fingerprint`. The full defense renames the directory AND re-computes the inner hash on the *post-mutation* bytes (CSS bytes change after class hashing) salted with site-seed: `<basename>.<sha8(post-mutation-bytes + site-seed)>.<ext>`. This honors the "filename hash = real content fingerprint" contract that Astro, operators, debuggers, and the verifier all assume, while making the per-site filename unique. Cost is identical to a deterministic-tag approach (one walk to compute, one walk to rewrite references) but preserves a meaningful invariant for free.
7. **Reversibility map default OFF; operator-opt-in for debugging only.** Emitting `class-name-map.json` deployable is a footprint vulnerability — anyone fetching the site can recover the original Tailwind classes and reverse-fingerprint. Default behavior emits no mapping; operator opts in via `reversibility_map_emit: true` and gets the map at `07-build/class-name-map.json` with explicit "DO NOT DEPLOY" header. Deploy step (Leaf 11) does not read this path.
8. **Two-hash idempotency state model is necessary and sufficient.** A single `input_dist_hash` cannot distinguish pristine, already-anonymized, and operator-edited `dist/` states. The right model records `source_dist_hash` (pristine input) AND `output_dist_hash` (post-anonymization) plus `seed_fingerprint`, `config_fingerprint`, `_anonymizer_version`. On startup: match `output_dist_hash` → exit `ALREADY_ANONYMIZED`; match `source_dist_hash` → run; match neither → halt `DIST_DRIFT_DETECTED`. Both hashes apply the operator-extensible exclusion list at `data/idempotency-exclusions.json` so legitimate operator pre-process drops (custom `_robots-staging.txt`, etc.) are not mistaken for drift. Exclusion list itself is recorded in the manifest so Leaf 9 can warn on operator-weakened exclusions.
9. **Structural-hash split is mandatory.** A value-free hash (tag names + attribute keys + child counts, values excluded) cannot move under class-hashing or asset-rewriting because those rewrite attribute *values*, not structure. Two identical-template sites end up with identical such hashes after the full pipeline runs. The fix: split into two metrics. (a) `dom_shape_hash` — value-free, identical across template-sharing sites by design, used to assert anonymization did not break shape (pre = post within a single site) AND consumed by Leaf 9 as the cross-site similarity threshold input (high cross-site `dom_shape_hash` similarity signals template-clustering risk that Leaf 7's variance failed to break). (b) `class_token_snapshot` — pre-mangling canonical class token set, sorted, JSON-stable, recorded forensically only. Post-mangling token set is per-site-unique by construction and is NOT a useful similarity signal in either direction.
10. **What Leaf 9's `structural_similarity_threshold` compares against = `dom_shape_hash`.** The footprint risk after the anonymizer runs is residual DOM structural similarity (attack vectors 1-3 — class strings, asset paths, generator metadata — are all defeated by the anonymizer). DOM shape is the only attack surface the anonymizer cannot defeat alone (it depends on Leaf 7's section-level variance and the optional DOM permutation pass). Pairwise `dom_shape_hash` across the network is therefore the right Leaf 9 gate. `class_token_snapshot` is exposed for forensic cross-site analysis but is not the threshold metric (it would always overlap heavily within a single network using one theme pack — useless as a gate).
11. **Per-site PRNG is identical-pattern to batch-02 leaves.** `sha256(persona.id|niche|geography|seed)` with subkey `:dom-anonymizer:v1`. Identical inputs → identical mangled output. Resume reproduces. Subkey allows future versions of the anonymizer to bump without breaking existing sites' resume contracts.
12. **DOM permutation default OFF.** Layout-plan + class-name hashing + asset re-salt + generator strip should produce sufficient structural variance for Leaf 9's threshold. DOM permutation (reordering sibling elements within sections) is operator-opt-in for paranoid networks. Defaulting it ON would risk semantic breakage (some "siblings" actually have implicit order — first/last child CSS pseudo-classes, Schema.org `position` properties).
13. **Generator-strip set must be exhaustive but conservative.** Strip `<meta name="generator">`, `<meta name="astro-*">`, `data-astro-cid-*`, `data-astro-source-*`, Astro identifying comments, framework-injected attributes (`data-svelte-*`, `data-vite-*`). Do NOT strip `<meta name="viewport">`, `<meta charset>`, semantic meta (description, og:*, twitter:*), `<link rel="canonical">`, or any user-facing content. Strip list lives in `data/generator-fingerprint-patterns.json` for auditability and easy extension when Astro adds new fingerprints.
14. **CSS class enumeration must handle media queries, pseudo-selectors, comma-separated selectors, `@supports` blocks, and escaped Tailwind classes.** A class can appear in multiple rules: `.bg-blue-500 { ... }`, `@media (...) { .bg-blue-500 { ... } }`, `.bg-blue-500:hover { ... }`, `.foo, .bg-blue-500 { ... }`, `@supports (...) { .bg-blue-500 { ... } }`. The enumerator must collect all unique class names regardless of where they appear; the rewriter must update every occurrence in every selector context. PostCSS plus a selector parser handles all of these; regex misses several. Fixture coverage must include all of them.
15. **JS rewriting boundary is pinned by case, not by adjective.** Rewrite literal strings inside `classList.add/remove/toggle/contains`, `className = "literal"`, and `setAttribute("class", "literal")`. Anything else — template literals, variables, function call returns, conditional expressions, computed property access — halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` plus the file path and AST node location. Conservative-by-default; operator can fix the source to use literal class APIs if they need rewrite coverage.
16. **Atomic ledger contract is anonymizer-internal, not orchestrator-dependent.** Atomic read/append/write is a hard requirement of the anonymizer that holds under both sequential and parallel per-site execution. The contract does not lean on the orchestrator's current sequential-per-site scheduling; future orchestrators may run sites in parallel and the ledger must remain safe.
17. **Failure artifact at distinct path prevents downstream path-existence confusion.** A success-shaped manifest at the success-shaped path with a `pipeline_status: failed` field is a footgun — Leaf 9 audit and Leaf 11 deployer might consume by path-existence check and never inspect the status field. Failure writes `anonymizer-failure.json` at a distinct path; success-only `anonymizer-report.json` and `anonymizer-summary.json` are written ONLY after the verify subroutine passes. Leaf 9 and Leaf 11 contract on path-existence + schema-validate.
18. **Parser dependencies are project-managed and version-pinned, not peer dependencies.** PostCSS, a CSS selector parser, a real HTML parser, a JS AST parser, plus AJV (already in repo) belong in `package.json`, installed at framework setup. Operator-installed peer-dep posture leaks installation responsibility outside the framework and breaks the `bun`-runs-everything contract.
19. **Parser-for-transform / regex-for-verify split is the explicit rule.** All CSS/HTML/SVG/JS rewrites use parsers (PostCSS, a selector parser, a real HTML parser, a JS AST parser). Regex is allowed only for verification scans (residual-pattern sweeps in the verify subroutine) and simple residual string checks. This is written into the brief so future implementers do not relitigate it.
20. **Inline-style policy.** `style=""` attributes are NOT mangled (no class names to mangle); presence of a `style` attribute is included in `dom_shape_hash` at the attribute-key level only (digest counts presence, not value). Operators concerned about inline-style overlap configure `dev-build-astro` to disable critical-CSS inlining for satellite networks (operator-side knob, not anonymizer-side).

## Judge Synthesis

Both consultant positions converged on the high-level shape (sibling skill, four-pass pipeline with optional fifth, parser-backed transforms, atomic ledger, Leaf 9 owns pairwise comparison, DOM permutation OFF by default, reversibility map OFF by default). The substantive forks resolved during the rebuttal rounds:

- **Codex won** on the structural-hash split (a single value-free hash cannot move under value-only rewrites — Claude missed this), the two-hash idempotency state model (single-hash gate cannot distinguish pristine from already-anonymized), the failure-artifact separation (success-shaped failures are a downstream footgun), and the project-managed parser dependencies (peer-dep posture leaks installation responsibility).
- **Claude won** on the inner-asset-hash being a real fingerprint of post-mutation bytes salted per site (not an opaque deterministic tag), preserving the operator-load-bearing "filename hash = content fingerprint" contract that Astro, debuggers, CDN logic, and the verifier all assume. Cost is identical; meaningful invariant is preserved for free.
- **Merged** on the JS rewriting boundary (Codex's "halt on ambiguous" framing plus Claude's specific case list of `classList.*`, `className =`, `setAttribute("class", literal)` for the safe set), and on idempotency (Codex's two-hash model PLUS Claude's exclusion-list escape hatch so legitimate operator pre-process drops are not mistaken for drift).
- **Synthesis decision** on the previously-open boundary of what Leaf 9's `structural_similarity_threshold` compares: `dom_shape_hash`. The class_token_snapshot is recorded forensically only because pre-mangling class overlap within a single network using one theme pack is necessarily ~100% and not a useful gate.
- **Codex's round-2 catch** that Claude's atomic-ledger framing leaned on sequential-orchestrator scheduling is conceded: the atomic contract is anonymizer-internal and holds regardless of orchestrator choice.
- **Phantom disagreements** cleared: regex-in-verifier was always verifier-scoped on Claude's side (parser-for-transform / regex-for-verify is the explicit rule); the 10-site harness test is a fixture-driven distinctness simulation, not a runtime cross-site check.

No real fork remains unresolved. The brief is approval-ready.

## Decision

Build `dev-anonymize-dom` as a sibling skill to `dev-build-astro`, generated through `meta-create-skill` with the handoff specified below, post-generation enrichment limited to scripts / schemas / data / tests / quickref body. The pipeline is five passes (generator-strip → CSS class hash → asset directory rename → inner content-hash re-salt on post-mutation bytes → optional DOM permutation) plus verify, then summary + manifest. Failure writes a distinct-path failure artifact and preserves `dist.failed.<timestamp>/` for inspection. Two-hash idempotency state model with operator-extensible exclusion list. `dom_shape_hash` (value-free) is the cross-site similarity metric Leaf 9 gates on; `class_token_snapshot` is forensic-only. Parser dependencies live in `package.json`. Atomic ledger contract is anonymizer-internal. JS rewriting is conservative case-list-driven; ambiguous constructs halt.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `dev-anonymize-dom/SKILL.md`, its initial scaffold, subroutine tree, kit files, or quickref stub. The skill is generated by `meta-create-skill` invoked through a Task subagent. Generated skill shape must follow the current framework standard: `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, and `output-type: artifact`. Direct edits are limited to post-generation enrichment.

### `meta-create-skill` handoff fields

- **name**: `dev-anonymize-dom`
- **description** (40-80 words): "Post-build sanitizer for satellite-network sites. Strips Astro generator fingerprints, hashes Tailwind class names per site (frequency-then-hash anti-recovery), renames `_astro/` directory and re-salts inner content-hashes on post-mutation bytes via per-site seed, optionally permutes non-semantic DOM siblings. Emits slim `anonymizer-summary.json` (audit-readable) and full `anonymizer-report.json` (forensic) on success; distinct-path `anonymizer-failure.json` on failure. Halt-on-failure preserves `dist.failed.<timestamp>/`. Atomic cross-site filename ledger prevents per-network collisions."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs and resolve `dist/` path + per-site seed; isolate the per-site run so output is deterministic for the same built input, seed, config, and anonymizer version; compute `source_dist_hash` per the pinned algorithm with exclusions; check two-hash idempotency state and early-return `ALREADY_ANONYMIZED` or halt `DIST_DRIFT_DETECTED` as appropriate; pass 1 (generator-fingerprint strip per `data/generator-fingerprint-patterns.json`); pass 2 (parser-backed CSS class-name frequency-then-hash enumeration + lockstep rewrite across CSS, HTML, SVG `class=""`, SVG `<style>`, inline JS through known class APIs only); pass 3 (asset directory rename); pass 4 (inner content-hash re-salt on post-mutation bytes + parser-backed reference rewrite); pass 5 optional (DOM permutation only if `dom_permutation_enabled`); atomically read/append/write the network filename ledger; run verify subroutine; on success emit slim summary at `07-build/anonymizer-summary.json` and full manifest at `07-build/anonymizer-report.json`; on any pipeline failure rename `dist/` to `dist.failed.<ISO-timestamp>/`, write `07-build/anonymizer-failure.json`, exit `PIPELINE_FAILED`; write log. Hashing and rewrite passes are linear over built file size where possible.
- **validation-checks** (distilled from Acceptance Criteria): per-site deterministic simulation shows zero generator metadata residue; distinct asset-dir-prefix and inner-filename hashes per site seed; idempotency holds (second run returns `ALREADY_ANONYMIZED`); drift detection halts with `DIST_DRIFT_DETECTED` on neither-hash-matches state; cross-site filename collision halt fires on a synthetic collision fixture through the atomic ledger path; halt-on-failure preserves `dist.failed.<timestamp>/` AND writes `anonymizer-failure.json` AND does NOT write success-shaped artifacts; manifest, summary, and failure schemas validate; `dom_shape_hash` pre = post within a single site (shape preserved); `class_token_snapshot` recorded but not gated. Cross-site pairwise similarity is verified by Leaf 9 audit, not by this skill's hot path.
- **subroutines**: partition on. Mapping using recognized partitions:
  - `validation/post-anonymization` — re-scans sanitized `dist/` for residual fingerprints; emits `verification-report.json`.
  - `phases/full-pipeline` — full re-run; the default invocation path.
  - `targeted/css-classes-only-diagnostic` — only runs CSS class hash + reversibility-map emission; useful for debugging style breaks.

### Direct-authored enrichment files (post-generation edits)

- 9 scripts under `scripts/` (strip-generator-fingerprints, hash-css-classes, hash-asset-filenames, re-salt-inner-content-hashes, permute-non-semantic-dom, emit-summary, emit-manifest, emit-failure, run-pipeline) — TypeScript modules.
- `schemas/anonymizer-summary.schema.json`, `schemas/anonymizer-report.schema.json`, `schemas/anonymizer-failure.schema.json`, `schemas/class-name-map.schema.json` — JSON Schema, draft 2020-12, strict.
- `data/generator-fingerprint-patterns.json` — externalized pattern list for auditability and easy extension.
- `data/idempotency-exclusions.json` — default exclusions (`.DS_Store`, `.git*`, `_anonymizer_*`); operator-extensible.
- Acceptance harness under `test/` — see Deliverables item 16.
- Generated `kit/quickref.md` template-stub filled post-generation with: per-site invocation, halt-on-failure recovery procedure, idempotency-exclusion override semantics, two-hash drift-vs-already-anonymized resolution guidance, reversibility-map opt-in warning, parser dependency setup, network filename ledger configuration, and `dom_shape_hash` vs `class_token_snapshot` handoff to Leaf 9.

### Cross-skill considerations

- **Network-config field additions (Leaf 1)**: `structural_similarity_threshold` (default 0.6, gates on `dom_shape_hash`), `class_hash_length` (default 8 hex), `asset_dir_prefix_format` (default `_a-<site-hash>`), `reversibility_map_emit` (default false), `dom_permutation_enabled` (default false), `network_filename_ledger_path` (path, owned by orchestrator), `idempotency_exclusion_extra` (array, operator-extensible). Direct edits at this leaf's implementation phase, coordinated with Leaf 1.
- **Cross-site filename ledger** lives at the path `network_filename_ledger_path` (Leaf 1 schema field); orchestrator (Leaf 17) owns the file's existence; this skill atomically reads/appends/writes so parallel per-site runs cannot pass a stale collision check.
- **Slim summary artifact** (`anonymizer-summary.json`) is the cheap-fast surface Leaf 9 reads; full manifest is the slow-thorough surface for forensics. Failure artifact (`anonymizer-failure.json`) is at a distinct path so Leaf 9 and Leaf 11 cannot path-existence-confuse failure with success. Leaf 9 also re-scans `dist/` defense-in-depth.
- **Leaf 9's `structural_similarity_threshold`** compares pairwise `dom_shape_hash` across sites in the network. `class_token_snapshot` is forensic-only.
- **Cross-site pairwise similarity** belongs to Leaf 9's audit skill. The anonymizer emits per-site hashes and evidence; it does not compute an N-site pairwise matrix in the per-site hot path. The 10-site harness test is a fixture-driven distinctness simulation, not a runtime cross-site check.
- **Parser dependencies** are project-managed and version-pinned during implementation. CSS/HTML/SVG/JS rewriting uses parser-backed transformations (PostCSS plus a selector parser, a real HTML parser, a JS AST parser, AJV for schemas). Regex is reserved for verification scans or simple residual string checks.
- **No existing-skill extensions**: `dev-build-astro` is left untouched; section-order remains owned by Leaf 7.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: add/assert project-managed parser dependencies in `package.json`; compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned template applies); verify the generated folder, generated `SKILL.md`, generated subroutine tree, generated quickref stub, and current framework skill shape; direct-author the schemas and data files FIRST (scripts depend on them); direct-author scripts and harness; fill the quickref body; coordinate Leaf 1 schema additions; coordinate atomic filename-ledger ownership with Leaf 17; coordinate summary-artifact, failure-artifact, and pairwise-comparison boundaries with Leaf 9; coordinate path-existence + schema-validate consumption contract with Leaf 11; run framework verification.

## Detailed Checklist

### A. Skill scaffolding

- [ ] Compose the `meta-create-skill` handoff for `dev-anonymize-dom`; do not hand-author `SKILL.md`.
- [ ] Generate `.claude/skills/dev-anonymize-dom/` through `meta-create-skill`, including generated `SKILL.md`, initial scaffold, subroutine tree, and `kit/quickref.md` stub.
- [ ] Verify generated skill shape follows current framework standards: `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, and `output-type: artifact`.
- [ ] Limit direct post-generation edits to scripts, schemas, data files, tests, shared anonymizer libraries, and the quickref body.
- [ ] Declare handoff inputs: `dist_path` (the `07-build/dist/`), `persona_path`, `network_config_path`, `output_path` (where summary/manifest/failure are written).
- [ ] Declare handoff outputs: `summary_path` (`07-build/anonymizer-summary.json`), `manifest_path` (`07-build/anonymizer-report.json`), `failure_path` (`07-build/anonymizer-failure.json`), `log_path`.
- [ ] Document the byte-determinism contract, the two-hash idempotency model, the no-section-reorder constraint, the parser-for-transform / regex-for-verify split, and the failure-artifact separation through the meta-skill handoff and generated quickref body.

### B. Project dependencies

- [ ] Add to `package.json` (version-pinned): PostCSS, a CSS selector parser (e.g., `postcss-selector-parser`), a real HTML parser (e.g., `parse5` or `node-html-parser`), a JS AST parser (e.g., `acorn` or `@babel/parser`).
- [ ] Confirm AJV is already in repo for schema validation; if not, add it.
- [ ] Verify `bun install` resolves the new deps cleanly.
- [ ] Document the parser dependencies in the skill's quickref body so operators understand the runtime requirements.

### C. Generator-fingerprint strip

- [ ] Write `data/generator-fingerprint-patterns.json` enumerating: meta tag patterns (`generator`, `astro-*`), attribute prefixes (`data-astro-cid-*`, `data-astro-source-*`, `data-svelte-*`, `data-vite-*`), comment patterns (`<!-- Astro -->`, `<!-- vite-* -->`).
- [ ] Write `scripts/strip-generator-fingerprints.ts`: parser-backed HTML traversal across `dist/**/*.html` (including `dist/index.html`); applies pattern strips; records count per pattern in the manifest.
- [ ] Verify safe-list: do NOT strip `<meta name="viewport">`, `<meta charset>`, `<meta name="description">`, `<meta property="og:*">`, `<meta name="twitter:*">`, `<link rel="canonical">`, semantic ARIA attributes, or any user-facing content.
- [ ] Add per-pattern fixture tests with known-good HTML.

### D. CSS class-name hasher

- [ ] Write `scripts/hash-css-classes.ts`.
- [ ] Step 1: enumerate every unique class name from `dist/_astro/*.css` and `dist/**/*.svg` `<style>` blocks (parse all selectors, all media queries, all pseudo-selector contexts, all comma-separated selectors, all `@supports` blocks, escaped Tailwind class forms). Use PostCSS plus a selector parser — not regex.
- [ ] Keep CSS enumeration and rewrite linear over generated CSS size where possible.
- [ ] Step 2: count occurrence frequency per class. Build deterministic mapping seeded by `sha256(persona.id|niche|geography|seed):dom-anonymizer:v1`. Most-frequent classes get shortest mangled suffixes (Huffman-style); ties broken by `sha256(class-name + site-seed)`. Mangled output `_<site-hash-8-hex>_<base36-seq>` starting at `a` for the most-frequent class.
- [ ] Step 3: apply mapping to every CSS rule (rewrite selectors, preserve property/value pairs, preserve all `@`-rule context).
- [ ] Step 4: apply mapping to every `class=""` attribute in `dist/**/*.html` and `dist/**/*.svg` (parse with strict HTML/SVG parser, do not regex). Handle `class="a b c"` token-split per WHATWG spec. Apply mapping to SVG `<style>` block class selectors the same way.
- [ ] Step 5: apply mapping to inline JS that references class names by string literal — only inside known class APIs: `classList.add/remove/toggle/contains` literal args, `className = "literal"`, `setAttribute("class", "literal")`. Anything else (template literals, variables, function returns, conditional expressions, computed property access) halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` plus the file path and AST node location. Use a JS AST parser, not regex.
- [ ] Step 6: snapshot the pre-mangling canonical class token set as `class_token_snapshot` (sorted, JSON-stable) for the manifest.
- [ ] Step 7: record mapping count, hash-prefix, and sample of 10 mappings in the manifest. Full mapping written to separate file only when reversibility opt-in is true.

### E. Asset filename mangling — directory rename

- [ ] Write `scripts/hash-asset-filenames.ts`.
- [ ] Rename `dist/_astro/` directory to `dist/_a-<site-hash-8-hex>/` (or operator-configured prefix from network config).
- [ ] Walk `dist/**/*.html`, `dist/**/*.css`, `dist/**/*.js` and `dist/**/*.svg` and rewrite every reference to `_astro/` paths with the new prefix. Handle `<link href>`, `<script src>`, `<img src>`, CSS `url()`, JS dynamic imports.
- [ ] Use parser-backed HTML/CSS/JS reference rewriting where structured syntax is involved; do not use regex as the transformation engine.
- [ ] Record old → new directory mapping in the manifest.
- [ ] Verify no residual `_astro/` references in `dist/` after this pass; halt with `RESIDUAL_ASTRO_REFERENCE` if any found.

### F. Asset filename mangling — inner content-hash re-salt

- [ ] Write `scripts/re-salt-inner-content-hashes.ts`. Runs AFTER pass D (CSS class hash mutates CSS bytes) and pass E (directory renamed).
- [ ] Walk every file in the renamed asset directory. For each file with a content-hash component in its name (`<basename>.<hash>.<ext>`), compute the new hash as `sha8(post-mutation-bytes + site-seed)` and rename to `<basename>.<new-hash>.<ext>`.
- [ ] The new hash IS a real fingerprint of the post-mutation bytes salted per site — not an opaque deterministic tag. This honors the operator-load-bearing "filename hash = content fingerprint" contract that Astro, debuggers, CDN cache logic, and the verifier all assume.
- [ ] Update every reference to the old inner filenames in HTML/CSS/JS/SVG in lockstep. Parser-backed rewriting only.
- [ ] Record the inner old → new filename mapping count in the manifest.
- [ ] Verify no residual references to the old inner filenames; halt with `RESIDUAL_INNER_FILENAME_REFERENCE` if any found.

### G. Optional non-semantic DOM permutation

- [ ] Write `scripts/permute-non-semantic-dom.ts`. OFF by default; runs only when network config sets `dom_permutation_enabled: true`.
- [ ] Strict allow-list of permutable contexts: elements tagged `[data-permutable="true"]`, `<li>` siblings inside service grids tagged `[data-role="service-grid"]`, `<div>` siblings inside testimonial decks tagged `[data-role="testimonial-deck"]`. Component authors (theme-pack contributors) opt sections in via the data attribute.
- [ ] Hash-seeded reorder using same per-site PRNG.
- [ ] Halt with `PERMUTATION_BREAKS_SEMANTIC` if a permutable context contains `:first-child`/`:last-child` style dependencies (detected by parsing CSS for those pseudo-selectors against the context's class list).
- [ ] Emit `DOM_PERMUTATION_NO_TARGETS` warning when opt-in is true but zero permutable contexts are found.

### H. Two-hash idempotency state model

- [ ] Pin the hash algorithm: `tree_hash(dist) = sha256(sorted-list-of(<relative-path> || sha256(file-content)))` over every file in `dist/` excluding patterns from `data/idempotency-exclusions.json`.
- [ ] Default exclusions: `.DS_Store`, `.git*`, `_anonymizer_*` (skill's own scratch files).
- [ ] On startup: compute `current_dist_hash`. If existing manifest at `07-build/anonymizer-report.json` has matching `output_dist_hash` AND matching `seed_fingerprint` AND matching `config_fingerprint` AND matching `_anonymizer_version`: log `ALREADY_ANONYMIZED` and exit 0 cleanly.
- [ ] If `current_dist_hash` matches the manifest's `source_dist_hash`: proceed to run the pipeline.
- [ ] If `current_dist_hash` matches neither: halt with `DIST_DRIFT_DETECTED` plus the operator-actionable resolution (re-run `dev-build-astro` to restore pristine input, or extend `idempotency_exclusion_extra` if the drift is a legitimate operator pre-process file).
- [ ] Record the exclusion list applied (defaults + operator extras) in the manifest so Leaf 9 can warn on operator-weakened exclusions.

### I. Slim summary, full manifest, and failure artifact emitters

- [ ] Write `scripts/emit-summary.ts`. On verified success: writes `07-build/anonymizer-summary.json` per scope item 6.
- [ ] Write `scripts/emit-manifest.ts`. On verified success: writes `07-build/anonymizer-report.json` per scope item 7.
- [ ] Write `scripts/emit-failure.ts`. On any pipeline failure: writes `07-build/anonymizer-failure.json` per scope item 8 BEFORE the renamed-failed-dist exit.
- [ ] Validate every emitted artifact against its schema before write; halt with `SUMMARY_INVALID` / `MANIFEST_INVALID` / `FAILURE_INVALID` on validation failure.
- [ ] Confirm the success and failure artifact paths are distinct and that downstream consumers (Leaf 9 audit, Leaf 11 deployer) check by path-existence + schema-validate, not by a status field inside a success-shaped envelope.

### J. Pipeline orchestrator

- [ ] Write `scripts/run-pipeline.ts`: chains generator-strip → CSS class hash → asset directory rename → inner content-hash re-salt → optional DOM permutation → verify subroutine → emit-summary + emit-manifest.
- [ ] Ensure each per-site execution is isolated and deterministic for the same built input, seed, config, and anonymizer version.
- [ ] Halt-on-error: any pass failure renames in-progress `dist/` to `dist.failed.<ISO-timestamp>/`, calls emit-failure, exits with `PIPELINE_FAILED`. Operator must inspect the renamed directory; resume requires explicit acknowledgment.
- [ ] Pre-pipeline: compute `source_dist_hash`; perform two-hash idempotency check.
- [ ] Post-pipeline (before emit): compute `output_dist_hash`; record `seed_fingerprint`, `config_fingerprint`, `_anonymizer_version`.
- [ ] Atomically read/append/write the network filename ledger so parallel per-site runs cannot race. Atomic contract is a hard requirement of the anonymizer; it does not lean on orchestrator scheduling.

### K. JSON schemas

- [ ] Write `schemas/anonymizer-summary.schema.json`: `{_schema_version, site_id, dom_shape_hash, asset_dir_prefix, class_hash_prefix, inner_filename_count, status: "ok"}`. Draft 2020-12, `additionalProperties: false`.
- [ ] Write `schemas/anonymizer-report.schema.json`: full forensic manifest fields per scope item 7. Draft 2020-12, `additionalProperties: false`.
- [ ] Write `schemas/anonymizer-failure.schema.json`: `{_schema_version, site_id, failed_pass, error_code, error_context, failed_dist_path, status: "failed"}`. Draft 2020-12, `additionalProperties: false`.
- [ ] Write `schemas/class-name-map.schema.json` for the optional reversibility map: `{_schema_version, site_id, mapping: {<original>: <mangled>, ...}, deploy_warning: "DO NOT DEPLOY"}`.
- [ ] Add validator tests with malformed manifest fixtures rejected with named errors.

### L. Subroutine surface

- [ ] Write `subroutines/validation/post-anonymization.md` with the pinned check set: residual generator patterns (regex sweep against `data/generator-fingerprint-patterns.json`), residual `_astro/` references (string match), residual Tailwind primitives in HTML/SVG `class=""` (regex `/^(bg|text|p[xytrbl]|m[xytrbl]|flex|grid|w-|h-|rounded|shadow|border)/`), residual content-hashes matching unsalted Astro defaults, cross-site filename collisions against ledger. Emits `verification-report.json` with pass/fail per check. Verifier-scoped regex is the right tool here; transformation regex is not.
- [ ] Write `subroutines/phases/full-pipeline.md`: invokes the full pipeline; primary entry point.
- [ ] Write `subroutines/targeted/css-classes-only-diagnostic.md`: only runs CSS class hash + reversibility map emission; for diagnostic use when operator wants to inspect mappings without rewriting HTML.

### M. Acceptance harness

- [ ] Write `test/idempotency.test.ts`: runs anonymizer twice on same input + seed; asserts byte-identical `dist/`, identical manifest, second run exits `ALREADY_ANONYMIZED`.
- [ ] Write `test/drift-detection.test.ts`: starts from a sanitized `dist/`, mutates one file outside the exclusion list, asserts halt with `DIST_DRIFT_DETECTED`. Then adds the mutated path to operator exclusion extras and asserts the run proceeds.
- [ ] Write `test/per-site-determinism.test.ts`: 10-site fixture-driven simulation with distinct seeds against the same template `dist/`; asserts deterministic output for each site seed, distinct asset directory names, distinct class name prefixes, distinct inner-filename hashes per site, and emitted per-site `dom_shape_hash` + `class_token_snapshot` values for Leaf 9. Note: this is a fixture distinctness simulation, not a runtime cross-site check; pairwise similarity is Leaf 9's responsibility.
- [ ] Write `test/generator-strip-completeness.test.ts`: fixture HTML containing every known generator fingerprint; asserts all are stripped after pipeline run; fixture HTML with safe-listed meta tags asserts none are stripped.
- [ ] Write `test/css-class-rewrite-correctness.test.ts`: fixture with CSS rules + matching HTML + SVG; asserts every class in HTML/SVG resolves to a CSS rule after the rewrite (no orphan classes); fixture coverage includes escaped Tailwind classes, arbitrary values, pseudo-selectors, `@media`/`@supports` blocks, comma-separated selectors, SVG `class=""`, SVG `<style>`, external JS class APIs.
- [ ] Write `test/asset-rename-completeness.test.ts`: asserts no `_astro/` references remain anywhere in `dist/` after the rename pass; asserts every inner filename has been re-salted with `sha8(post-mutation-bytes + site-seed)` and that the new hash IS a real fingerprint of the post-mutation bytes (recompute and compare).
- [ ] Write `test/inner-content-hash-uniqueness.test.ts`: asserts that across the 10-site fixture, no two sites' inner filenames collide.
- [ ] Write `test/dom-permutation-semantic-safety.test.ts`: fixture with `:first-child` styling on a permutable context; asserts pipeline halts with `PERMUTATION_BREAKS_SEMANTIC`. Separate fixture with opt-in true and zero permutable targets; asserts `DOM_PERMUTATION_NO_TARGETS` warning.
- [ ] Write `test/manifest-schema.test.ts`: validates emitted summary, manifest, and failure artifacts against their schemas.
- [ ] Write `test/reversibility-map-default-off.test.ts`: asserts default run does NOT emit `class-name-map.json`; opt-in run does emit it with the "DO NOT DEPLOY" header.
- [ ] Write `test/network-filename-ledger-atomicity.test.ts`: synthetic parallel/collision fixture asserts the ledger update is atomic and collision halts (`NETWORK_FILENAME_COLLISION`) are deterministic regardless of orchestrator scheduling.
- [ ] Write `test/failure-artifact-separation.test.ts`: synthetic mid-pipeline failure asserts `anonymizer-failure.json` is written at its distinct path, `anonymizer-report.json` and `anonymizer-summary.json` are NOT written, and `dist/` is renamed to `dist.failed.<ISO-timestamp>/`.
- [ ] Write `test/js-rewriting-boundary.test.ts`: fixtures covering safe-set rewrites (literal `classList.add("foo")`, `className = "foo"`, `setAttribute("class", "foo")`) AND ambiguous-set halts (template literals, variables, function returns, conditional expressions, computed property access). Asserts safe set rewrites correctly; ambiguous set halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` plus location.

### N. Cross-leaf coordination flags

- [ ] Anonymizer must run AFTER `dev-build-astro` succeeds, BEFORE `cf-pages-deployer` (Leaf 11). Orchestrator (Leaf 17) owns the chain order.
- [ ] Anonymizer summary + manifest are consumed by Leaf 9 audit; failure artifact at distinct path prevents path-existence confusion. Coordinate the schemas once.
- [ ] Cross-site pairwise similarity is computed by Leaf 9 audit, not by this per-site anonymizer hot path. Leaf 9's `structural_similarity_threshold` gates on pairwise `dom_shape_hash` similarity across the network. `class_token_snapshot` is forensic-only.
- [ ] Anonymizer must NOT reorder sections (Leaf 7's layout-plan owns). Cross-cutting test asserts this.
- [ ] Per-site PRNG subkey `:dom-anonymizer:v1` is recorded in manifest; future bumps allowed but must update manifest schema.
- [ ] Network config fields (`structural_similarity_threshold`, `class_hash_length`, `asset_dir_prefix_format`, `reversibility_map_emit`, `dom_permutation_enabled`, `network_filename_ledger_path`, `idempotency_exclusion_extra`) live in Leaf 1's network-config schema. Coordinate at implementation.
- [ ] Leaf 9 audit re-scans `dist/` as defense-in-depth; do not assume manifest alone is the contract.
- [ ] Leaf 11 deployer consumes the success artifacts only (`anonymizer-summary.json` + `anonymizer-report.json`); presence of `anonymizer-failure.json` blocks deploy. Coordinate the path-existence + schema-validate rule with Leaf 11.
- [ ] Atomic ledger contract is anonymizer-internal and holds under both sequential and parallel per-site execution; orchestrator may choose either scheduling without changing the anonymizer's contract.

## Acceptance Criteria

1. Given a built `dist/` directory plus per-site seed, the skill writes sanitized `dist/` in place and emits `07-build/anonymizer-summary.json` plus `07-build/anonymizer-report.json` on success, OR emits `07-build/anonymizer-failure.json` plus renamed `dist.failed.<ISO-timestamp>/` on failure.
2. Re-running the skill on the same `dist/` + same seed + same config + same anonymizer version returns `ALREADY_ANONYMIZED` and exits 0 with no further file writes (idempotent).
3. Re-running the skill against a `dist/` that matches neither `source_dist_hash` nor `output_dist_hash` halts with `DIST_DRIFT_DETECTED` and writes no success-shaped artifact.
4. Zero `<meta name="generator">`, zero `data-astro-cid-*`, zero Astro identifying comments remain in `dist/**/*.html` after the pass.
5. Zero residual `_astro/` references remain in `dist/`; all references point to the renamed `_a-<site-hash>/` directory with re-salted inner filenames.
6. Every inner asset filename's hash component IS a real `sha8(post-mutation-bytes + site-seed)`; recomputing the hash from bytes matches the filename. No opaque tags.
7. Every class name in `dist/**/*.html` and `dist/**/*.svg` `class=""` attributes resolves to a CSS rule in the renamed asset directory (no orphan classes from incomplete rewriting).
8. Class enumeration uses PostCSS plus a selector parser; HTML/SVG rewriting uses a real HTML parser; JS rewriting uses an AST parser. Regex appears only in the verifier subroutine and simple residual string checks.
9. JS rewriting only modifies literal strings inside `classList.add/remove/toggle/contains`, `className = "literal"`, `setAttribute("class", "literal")`. Anything else halts with `JS_AMBIGUOUS_CLASS_CONSTRUCTION` plus file path and AST node location.
10. The skill emits per-site `dom_shape_hash` (value-free, used for pre = post shape preservation AND consumed by Leaf 9's `structural_similarity_threshold`) and `class_token_snapshot` (forensic-only). Pairwise cross-site similarity comparison is performed by Leaf 9 audit, not by the anonymizer hot path.
11. Pairwise asset directory names, class-name prefixes, and inner filename hashes across the 10-site fixture are distinct.
12. Reversibility map is NOT written by default; opt-in flag in network config writes it to `07-build/class-name-map.json` with explicit "DO NOT DEPLOY" header.
13. Summary, manifest, failure, and reversibility-map artifacts validate against their respective schemas.
14. DOM permutation defaults OFF; opt-in produces semantic-safe reordering only on contexts tagged `[data-permutable="true"]` or recognized roles; opt-in with zero targets emits `DOM_PERMUTATION_NO_TARGETS` warning.
15. Network filename ledger updates are atomic; a synthetic parallel collision fixture halts deterministically regardless of orchestrator scheduling.
16. Halt-on-failure: any pipeline failure produces a distinct-path `anonymizer-failure.json`, renames `dist/` to `dist.failed.<ISO-timestamp>/`, and does NOT write `anonymizer-report.json` or `anonymizer-summary.json`.
17. Project dependencies (PostCSS, selector parser, HTML parser, JS AST parser, AJV) are declared in `package.json` and version-pinned.

## Done Means

- The skill folder ships at `.claude/skills/dev-anonymize-dom/`; `SKILL.md`, initial scaffold, subroutine tree, and quickref stub were generated by `meta-create-skill`, and direct edits were limited to post-generation enrichment files.
- The acceptance harness passes end-to-end on fixture `dist/` directories.
- A 10-site fixture simulation produces distinct deterministic sanitized outputs and per-site `dom_shape_hash` + `class_token_snapshot` evidence for Leaf 9; Leaf 9 owns pairwise similarity comparison.
- Project dependencies are added to `package.json` and resolved by `bun install`.
- Synthesis decisions on the transformation set, hash strategy, two-hash idempotency model, structural-hash split, inner-asset re-salt fingerprint contract, failure artifact separation, atomic ledger contract, parser-dependency ownership, manifest schemas, JS rewriting boundary, and verification boundary are reflected in the brief and ready for implementation drafting.
- Leaves 1 (config), 9 (audit), 11 (deploy), and 17 (orchestrator) reference this skill's summary + manifest as the verified contract surface and the failure artifact as the unambiguous failure signal.

## Addendum Log

- User steering added: planning synthesis must favor the framework-standard `meta-create-skill` path, generated current skill shape (`_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, generated `allowed-tools`, `output-type: artifact`), direct edits limited to post-generation enrichment, deterministic isolated per-site execution, parser-backed linear rewrite passes, conservative JS class-API rewrites, atomic network filename ledger updates, Leaf 9-owned pairwise similarity, and DOM permutation OFF by default.
- Planning rebuttal round 1 (both sides) and rebuttal-of-rebuttal round 2 (Claude side, user-requested deeper debate) integrated into this synthesized brief: structural-hash split (`dom_shape_hash` + `class_token_snapshot`), two-hash idempotency state model with operator-extensible exclusion list, post-mutation byte-fingerprint inner re-salt (Claude won — preserves filename-as-fingerprint contract), failure-artifact separation at distinct path, project-managed parser dependencies, JS rewriting boundary pinned by case list, atomic ledger as anonymizer-internal hard contract, Leaf 9's `structural_similarity_threshold` pinned to gate on `dom_shape_hash`, and parser-for-transform / regex-for-verify split written explicitly.
