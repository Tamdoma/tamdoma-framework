# Position

The synthesized planning brief is execution-grade on **what** to build (one new sibling `verify/image-coverage` subroutine plus a shared `image-slot-coverage` library, four blueprint manifest edits plus the global template, three reference-index rows plus a phase-lifecycle line, BLOCKER severity, `.render-coverage-report.json` as primary source with a four-step precedence chain, narrowed v1 `data-slot="image"` markup fallback, strict data-URI handling, full HTML enumeration, `dist_path` resolution mirroring `verify/css-output-coverage`). My independent implementation position does not relitigate any of that.

It does push hard on three things the planning brief left implicit and that will determine whether the implementation lands clean or thrashes:

1. **A `run-coverage.ts` runtime entrypoint is missing from the deliverables list.** The brief lists `scripts/verify-fixtures.ts` (the test-fixture driver) but not the runtime entry the subroutine actually invokes when `test-verify` dispatches `verify/image-coverage` in production. The mockup-paragraph-coverage precedent (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts`) is a separate entry consumed by the subroutine via a handoff path argument. The CSS-output-coverage precedent (`.claude/skills/test-verify/scripts/extract-css-classes.js`) is the same shape one layer up. Either we declare that the subroutine inlines the algorithm in markdown (which is impossible for HTML parsing + multi-source precedence + asset resolution — the algorithm needs a Bun process), or we add `run-coverage.ts` as a deliverable. I recommend the latter. Without it, the subroutine has no executable path.

2. **The library directory layout in the brief diverges from the precedent.** The brief lists `image-slot-coverage/INDEX.md`, four top-level algorithm-doc files (`extract-image-slots.md`, `extract-rendered-images.md`, `resolve-src.md`, `severity-rules.md`), `fixtures/`, and `scripts/verify-fixtures.ts`. The mockup-paragraph-coverage precedent is `INDEX.md` only at the top level, `scripts/run-coverage.ts` + `scripts/verify-fixtures.ts` + `scripts/lib/` (TS implementation modules), and `kit/fixtures/` (not top-level `fixtures/`). Two divergence points: (a) top-level doc files vs INDEX.md alone, (b) `fixtures/` vs `kit/fixtures/`. I recommend keeping the four algorithm-doc files (the multi-source-precedence algorithm has five real steps that benefit from grep-discoverable specs), but moving fixtures under `kit/fixtures/` and implementation modules under `scripts/lib/` to match the precedent. This is a layout choice the implementation must make once and cannot easily reverse.

3. **The brief does not touch the per-blueprint Phase Contracts table.** Every website-producing blueprint declares its `verify/render-coverage` enforcement as a `test-verify` row in the `## Phase Contracts ### Blocking` table (e.g., `PCC-LBW-904` in `local-business-website.md` line 1124, pointing at `.claude/skills/test-verify/subroutines/verify/render-coverage.md`). Adding `verify/image-coverage` to the `subroutines:` array without adding the parallel contract row leaves the new subroutine outside the blueprint's enforcement registry. The brief's "Decision 6" treats blueprint wiring as a one-line `subroutines:` edit per blueprint, but the live blueprint shape requires a paired contract-row edit. Concretely: four new rows (`PCC-LBW-911`, `PCC-NBW-???`, `PCC-EW-???`, `PCC-ALP-???` or whatever IDs each blueprint uses) plus the cross-row alignment in the global template if it carries a contracts table. The pre-merge reference-index audit will surface the row drift if we ship without these.

Net: three additive implementation gaps to absorb, plus a file-by-file ordering that protects `framework:verify` from going red mid-execution. The structural decisions stand.

The implementation should also bias toward the lowest net complexity — for the v1 markup fallback, `data-slot="image"` is a single attribute check, not a class-signature engine; for the HTML parse, `node-html-parser` (already in `package.json` deps line 60) is sufficient and does not need `parse5`'s full parse tree; for the resolver, an early-exit precedence chain (allowlist -> absolute -> relative -> FAIL) avoids a heavyweight path-resolution library. The brief is consistent with this posture; my checklist preserves it.

# Recommended Direction

**A. Library layout aligned to the mockup-paragraph-coverage precedent, with the algorithm-spec doc files preserved.**

Final tree under `.claude/skills/_shared/libraries/image-slot-coverage/`:

```
image-slot-coverage/
├── INDEX.md
├── extract-image-slots.md
├── extract-rendered-images.md
├── resolve-src.md
├── severity-rules.md
├── kit/
│   └── fixtures/
│       ├── all-resolved-pass/
│       ├── missing-required-slot-fail/
│       ├── broken-src-fail/
│       ├── known-external-host-honored/
│       ├── known-external-prefix-honored/
│       ├── unlisted-external-fail/
│       ├── data-uri-blocked-fail/
│       ├── data-uri-allowed-via-handoff/
│       ├── partial-evidence-markup-fallback/
│       ├── multi-page-aggregation/
│       ├── render-coverage-report-consumed/
│       ├── render-coverage-report-divergent/
│       └── no-dist-fail/
└── scripts/
    ├── run-coverage.ts        # runtime entry invoked by subroutine
    ├── verify-fixtures.ts     # fixture driver invoked by package.json script
    └── lib/
        ├── types.ts            # SlotEvidence, SlotClassification, etc.
        ├── slot-discovery.ts   # source-precedence chain
        ├── image-extractor.ts  # node-html-parser + <img>/data-slot
        ├── src-resolver.ts     # allowlist + path resolution
        ├── classifier.ts       # severity rules
        └── coverage-core.ts    # orchestrator entry consumed by both scripts
```

Each algorithm-doc file is the canonical spec; each `lib/*.ts` module is the implementation honoring that spec. INDEX.md remains the algorithm-flow overview and the contract surface (precedence rules, severity table, allowlist contract, satellite-network exclusion rationale, pure-consumer-with-build-fallback contract). The four algorithm-spec doc files give grep-discoverable specs per step that INDEX.md alone would force into one long document.

**B. Runtime entrypoint contract.**

`scripts/run-coverage.ts` is invoked by the subroutine as:

```bash
bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>
```

The handoff path is the `test-verify` verifier handoff (not the producer handoff), matching the mockup-paragraph-coverage contract verbatim. The script reads `inputs.phase_handoff_path` and `inputs.previous_phase_handoff_path` from the verifier handoff, resolves `dist_path`, runs the slot-discovery precedence chain, parses each rendered HTML file, classifies, and writes a JSON coverage report to `outputs.log_path`. Exit codes: `0` PASS, `1` FAIL, `2` HALT (`IMAGE_COVERAGE_NO_DIST` is the one HALT condition; everything else is FAIL with per-page citations).

`scripts/verify-fixtures.ts` reuses `coverage-core` directly (not via subprocess), iterates `kit/fixtures/<name>/expected.json`, materializes the fixture project tree under a tmpdir per fixture, invokes the algorithm core, and compares against the expected verdict + classification + citation shape. Driver exits non-zero on any fixture mismatch.

**C. HTML parser choice: `node-html-parser`.**

`node-html-parser` (already in `package.json` line 60 deps) handles `<img>` enumeration and `data-slot="image"` attribute extraction in a single pass. The library is non-strict, fast, and the algorithm does not need `parse5`'s full DOM tree. If a future fixture forces `<picture>`/`<source>` parsing, the choice can be revisited; for v1 (literal `<img src>` only per planning Decision and the seed-report failure mode), `node-html-parser` is the right call. Document this in `extract-rendered-images.md`.

**D. package.json script naming aligned to the validators namespace.**

The brief mentioned `test:image-slot-coverage`. The closer precedent is `validators:verify-mockup-coverage-fixtures` (`package.json` line 31). Recommend `validators:verify-image-slot-coverage-fixtures`. The naming difference matters because the precedent chains via the `validators:` namespace into `framework:verify` (line 33). Match the precedent:

```json
"validators:verify-image-slot-coverage-fixtures": "bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts",
```

Add to the `framework:verify` chain immediately after `validators:verify-mockup-coverage-fixtures`:

```json
"framework:verify": "bun run hooks:verify && bun .claude/hooks/tests/test-workspace-paths.ts && bun run contracts:verify && bun run skills:scan && bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run validators:verify-mockup-coverage-fixtures && bun run validators:verify-image-slot-coverage-fixtures && bun run test:content-quality && bun run test:local-business-coverage && bun run test:canonical-section-coherence && bun run integrations:verify && bun run test:audit-design-impeccable && bun run test:satellite-network-blueprint"
```

`hooks:verify` (line 51) already chains `test:image-prop-wiring` for the build-time half; the new validators chain covers the verifier half. Both halves run on every `framework:verify` pass.

**E. test-verify subroutine 4-line-stanza shape, anchored on `verify/css-output-coverage` Step 1.**

`.claude/skills/test-verify/subroutines/verify/image-coverage.md`:

```markdown
# Image Coverage

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when needed for upstream `_component-map.json`, post-wiring data-file paths, `.render-coverage-report.json` path, and (when applicable) the satellite `image_slots_path`
- the built output directory (`dist/` for Astro builds, blueprint-declared otherwise) referenced by the handoff
- optional `known_external_allowlist` array of `{type: "host" | "prefix", value: string}` entries on the handoff

Cross-reference:
1. Resolve `dist_path`. When `phase_handoff_path` carries a fresh `dist_path` from a sibling build-producing phase, read it directly. Otherwise run the project build command declared by the phase contract. If neither is available, HALT `IMAGE_COVERAGE_NO_DIST`.
2. Invoke `bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <handoff-path>` to execute slot discovery, HTML enumeration, src resolution, and per-page classification.
3. Read the JSON coverage report from `outputs.log_path` for the per-page citations and the aggregated verdict.

PASS threshold:
- PASS only if every detected image-bearing slot across every rendered page is `RESOLVED` or `KNOWN_EXTERNAL`.

FAIL threshold:
- FAIL if any slot is `EMPTY` or `BROKEN_SRC`, or HALT `IMAGE_COVERAGE_NO_DIST` if no `dist_path` is available. Each FAIL citation has shape `FAIL: <classification>: <page_route>: <component_or_section_id>: <slot_id>: <broken_or_empty_src>: <remediation_hint>`.
```

Update `.claude/skills/test-verify/SKILL.md`:

- `## Subroutines` table — add one row with id `verify/image-coverage`, purpose `Verify every image-bearing component slot resolves to a real image asset in the build output and every rendered <img src> resolves to a real file (or is known-external)`, use-when `After rendered page assembly when image-bearing components are part of the design system.`, multi-fit `yes`, key inputs `phase_handoff_path, previous_phase_handoff_path`, key outputs `verdict + per-page citations`.
- `description` field — add `image-slot resolution coverage` to the enumeration of cross-references.

**F. Blueprint wiring — paired edits per blueprint.**

Each website-producing blueprint takes two edits, not one:

1. Add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array. For `local-business-website.md` this is line 139 (after `verify/render-coverage`, `verify/meta-content-coverage`, `verify/nav-render-coverage`).
2. Add a `Phase Contracts ### Blocking` row that enforces the new subroutine at the `development-render-verify` verification-phase, mirroring `PCC-LBW-904` (the existing `verify/render-coverage` row, line 1124).

For `local-business-website.md` the new contract row is:

```
| `local-business-image-coverage` | development-page-assembly | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-LBW-911 | .claude/skills/test-verify/subroutines/verify/image-coverage.md |
```

The brief lists `PCC-LBW-001` through `PCC-LBW-910` already in use; `PCC-LBW-911` is the next available ID. Repeat the pattern for `national-brand-website.md` (`PCC-NBW-???`), `ecommerce-website.md` (`PCC-EW-???`), and `advertising-landing-page.md` (`PCC-ALP-???`) — read each blueprint's existing contract-row ID series to pick the next free number. The global template (`_template.md`) does not currently carry a contracts table per se; if it advertises a contract pattern, append the equivalent template row.

The `## Skill Assignments` table and `## Handoffs` section do not need edits — `development-render-verify` already exists as a phase; the new subroutine runs inside it.

**G. Documentation alignment — three reference-index rows plus one phase-lifecycle line.**

`.claude/docs/reference-index.md`:

- Add one new row under the `## Shared` table for the `image-slot-coverage` library, with `Related Docs` cross-referencing the four algorithm-spec doc files and the `test-verify/subroutines/verify/image-coverage.md` consumer.
- Update the `test-verify` row purpose column to include `image-slot resolution coverage` in its enumeration.
- Update the `dev-build-astro/subroutines/phases/image-prop-wiring.md` row's `Related Docs` column to add `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` (the verifier consumes its `.render-coverage-report.json` witness output).
- Update the `dev-build-astro/subroutines/phases/media-asset-integration.md` row's `Related Docs` column for the same reason (the verifier consumes manifest-staged assets).
- Update the `design-bootstrap-image-slots/SKILL.md` row's `Related Docs` column (the verifier consumes its `image-manifest.json` in the satellite-conditional source).

`.claude/docs/phase-lifecycle.md` — under the existing "after rendered page assembly" placement, add one bullet naming `verify/image-coverage` alongside `verify/render-coverage`.

**H. Ordered execution sequence that protects `framework:verify`.**

The fixture-driver script is the long-pole risk: it is the gate on `framework:verify` and adding it before the implementation modules exist would red the whole chain. Order:

1. Create `image-slot-coverage/` directory + `INDEX.md` skeleton + four algorithm-spec doc files (markdown only, no code yet).
2. Create `scripts/lib/types.ts` first (the type contract everything depends on).
3. Create `scripts/lib/{slot-discovery,image-extractor,src-resolver,classifier,coverage-core}.ts` against the doc-spec.
4. Create `scripts/run-coverage.ts` (runtime entry consuming `coverage-core`).
5. Build the fixture corpus under `kit/fixtures/<name>/` with `fixture.json` (input) and `expected.json` (verdict + classification + citation shape) per fixture.
6. Create `scripts/verify-fixtures.ts` (fixture driver consuming `coverage-core`).
7. Run `bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` directly (not yet via `framework:verify`) to confirm the corpus passes.
8. Add `validators:verify-image-slot-coverage-fixtures` to `package.json` scripts.
9. Add it to the `framework:verify` chain.
10. Run `bun run framework:verify` to confirm chain integrity.
11. Create `.claude/skills/test-verify/subroutines/verify/image-coverage.md`.
12. Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` table and `description` field.
13. Run `bun run skills:scan --json` to confirm shape conformance.
14. Run `bun run hooks:typecheck` to confirm TS compiles cleanly.
15. For each of the four blueprints + `_template.md`: add `verify/image-coverage` to the `subroutines:` array AND add the paired Phase Contracts row.
16. Update `.claude/docs/reference-index.md` (five row edits).
17. Update `.claude/docs/phase-lifecycle.md` (one bullet).
18. Run `bun run framework:verify` end-to-end.
19. Run `tamdoma-check-issue` (the standard QA reviewer-agent pass per implement-issue workflow).

Each step is reversible without un-doing the prior step. Step 7 isolates the fixture validation before the chain gates rest; step 14 catches TS surface issues before blueprint churn; step 18 is the final integration gate.

# Risks

**R1. `dist_path` handoff plumbing assumption.** The brief and my Cross-reference step 1 assume `phase_handoff_path` carries a `dist_path` field. Looking at `local-business-website.md` line 1130 the `design-system-motion` contract references `verify-astro-architecture`, but I do not see an explicit `dist_path` carrier on the `local-business-page-render-handoff` (line 1115). The brief asserts `verify/css-output-coverage` already consumes a fresh `dist_path` from the handoff, and the planning plan cites this verbatim — but the actual handoff JSON schema for `development-page-assembly -> development-render-verify` needs to be confirmed to carry `dist_path`. If it does not, either: (a) the verifier always runs the build (matching the existing `verify/render-coverage.md` Step 1 wording), or (b) we add `dist_path` as a required output on the page-assembly phase handoff schema. Recommendation: confirm with a `Grep` against `.claude/hooks/schemas/handoffs/` for the page-render handoff schema before implementing; if `dist_path` is not present, the default-fallback-to-build path is fine for v1 and the `IMAGE_COVERAGE_NO_DIST` HALT only fires when the phase contract has no build command either. Document the actual observed handoff shape in `INDEX.md`. Mitigation: low risk because the verifier-runs-the-build fallback covers the gap.

**R2. Blueprint contract-row ID collision.** Different blueprints use different ID prefixes (`PCC-LBW-`, `PCC-NBW-`, `PCC-EW-`, `PCC-ALP-`). Reading the next-free integer per blueprint requires four separate greps. Mitigation: do the greps in step 15 before writing any contract row; never reuse an ID. The `contracts:verify` script (`package.json` line 11) should catch any collision.

**R3. Idempotency on re-run.** The fixture corpus must produce byte-identical JSON coverage reports across runs. The `image-prop-wiring` fixture-runner enforces this via `runTwice` (line 128 of `verify-image-prop-wiring-fixtures.js`). The new fixture runner should adopt the same pattern for at least one fixture. Mitigation: include `runTwice: true` on `all-resolved-pass/` and `render-coverage-report-consumed/`.

**R4. `node-html-parser` text-node and attribute extraction edge cases.** Self-closing tags, malformed HTML, and `<img>` elements inside `<noscript>` blocks. The Astro build emits well-formed HTML so this is low risk in practice. Mitigation: a fixture that includes an `<img>` inside `<noscript>` to confirm intended behavior (treat it as a real `<img>` for asset-resolution purposes, since it would render under no-JS), and a fixture with a self-closing `<img/>` to confirm the parser handles both shapes.

**R5. Full-enumeration runtime cost.** Parsing every rendered HTML page per `framework:verify` run on a multi-fixture corpus is non-trivial. A 10-fixture corpus with 3-5 pages each is 30-50 HTML parses; under `node-html-parser` this is well sub-second total. Cost concern is real only if fixtures balloon. Mitigation: keep fixtures minimal (one page per fixture except `multi-page-aggregation/`), document the per-fixture page count in `INDEX.md`.

**R6. Concurrent rebuild risk in production.** If a blueprint runs `verify/css-output-coverage` (which can trigger a build) and then `verify/image-coverage` (which can also trigger a build) in sequence, both subroutines may rebuild the project. Both subroutines follow the `prefer fresh dist_path` rule, so the second build is suppressed when the first wrote a `dist_path` on the handoff. Mitigation: confirm `verify/css-output-coverage` writes a `dist_path` back into the handoff outputs when it ran the build; if not, the production cost is "build twice." This is a phase-orchestration risk, not a verifier risk. Document the assumption in `INDEX.md` and defer the orchestrator-side coordination to a follow-up if it manifests.

**R7. Reference-index drift across the five row edits.** Five row edits on `.claude/docs/reference-index.md` is grep-driven churn that the `tamdoma-merge-issue` pre-merge audit catches, but if any row points at a now-renamed file or missing related-docs entry the merge will halt. Mitigation: do the reference-index edits in step 16 (after all files exist), then `bun run skills:scan --json` once before submitting for check-issue.

**R8. `data-slot="image"` markup convention adoption.** v1 markup fallback fires only when upstream evidence is fully absent AND the rendered HTML carries `data-slot="image"` attributes. If consumer-project component templates do not emit `data-slot="image"`, the verifier finds no slots in the markup-fallback case and PASSes with zero detections — silently. This is the correct v1 behavior (no slots declared = nothing to verify) but it lets a consumer with broken `_component-map.json` evade detection if the markup is also bare. Mitigation: document explicitly in `INDEX.md` that markup-fallback PASS-with-zero-detections requires `requiresImage: true` discipline at the component-library authoring surface. The `## Doc/Code Tensions` entry in the planning plan already records this as a future `design-create-components` validator concern; the verifier does not need to solve the authoring-surface gap.

**R9. Phase-contracts upkeep ownership.** The existing `Upkeep owner` annotations under each blueprint's Phase Contracts table (e.g., `local-business-website.md` line 1132 `Upkeep owner for the canonical data-source and nav render coverage rows: meta-update-skill-subroutines`) imply that contract rows have a named owner skill. The new image-coverage row should declare `meta-update-skill-subroutines` as its upkeep owner too. Mitigation: when adding the new row in step 15, also extend the existing `Upkeep owner` annotation line to mention the image-coverage row.

**R10. Brief's deliverable count vs implementation delta.** The brief lists 12 deliverables. My recommendation adds: `run-coverage.ts` (runtime entry), `scripts/lib/types.ts` and four lib modules, paired Phase Contracts rows per blueprint, and the validators-namespace package.json script. Net: ~10 additional concrete file-or-row touches not enumerated in the brief. These are implementation details that flow from the brief's intent, not scope expansion. Mitigation: enumerate them in my checklist so check-issue sees them as expected.

# Simpler Alternative

**Ship the rule as a doc-spec subroutine only, with the run-time invocation being a one-file ~150-line Bun script and no fixture corpus.**

Concretely: skip `scripts/lib/` decomposition, skip `kit/fixtures/`, skip `verify-fixtures.ts`, skip the package.json validators-namespace wiring. Author one `scripts/run-coverage.ts` that inlines all five algorithm steps. Author the subroutine markdown. Wire into the four blueprints. Update docs. Done in roughly half the file count.

**Why I would not choose this.** Two grounds.

First, **BLOCKER severity without a fixture corpus is unsafe.** The verifier FAILs a phase and forces an operator override at the checkpoint. If the algorithm has a bug, every blueprint regresses simultaneously and there is no test corpus to bisect against. The mockup-paragraph-coverage precedent ships with `kit/fixtures/` for exactly this reason. The fixture corpus is the safety net the BLOCKER severity demands.

Second, **the algorithm has real complexity that benefits from decomposition.** Five sources of slot evidence (post-wiring `images[]`, `_component-map.json`, satellite manifest, markup convention, plus the freshness witness), four resolution lanes (allowlist host, allowlist prefix, absolute path, relative path), four classifications (RESOLVED, EMPTY, BROKEN_SRC, KNOWN_EXTERNAL), plus the `IMAGE_COVERAGE_NO_DIST` HALT — inlining all of that into one file is the same shape of "looks simple but is a mess to debug six months in" mistake the framework's coverage subroutines deliberately avoid.

**Where the simpler alternative is the right call.** If the operator decides v1 must ship without fixture coverage (e.g., because the consumer-project regression is recurring and a stopgap is more valuable than a complete framework change), the simpler alternative is the sensible stopgap. The fixture corpus and lib/ decomposition land as a follow-up implementation issue. The framework would carry a `## Doc/Code Tensions` entry recording the missing corpus until the follow-up lands.

# Checklist

This checklist is **additive to** the planning brief's detailed checklist — it captures the ordering, the missing deliverables (`run-coverage.ts`, lib modules, paired contract rows, validators-namespace script), and the verification gates that protect `framework:verify`. It does not re-list deliverables the planning checklist already covers.

### Phase 1: Library scaffold and specs (no behavior yet)

- [ ] Create directory `.claude/skills/_shared/libraries/image-slot-coverage/`.
- [ ] Author `INDEX.md` documenting: algorithm flow, source-evidence precedence (`.render-coverage-report.json` witness + post-wiring `images[]` data files as source 1, `_component-map.json` `requiresImage: true` cross-referenced against composition as source 2, satellite `image-manifest-v1` when handoff names path as source 3, rendered-HTML `data-slot="image"` as source 4), severity classification table, typed known-external-allowlist contract (`{type: "host" | "prefix", value: string}` entries with prefix-match semantics), satellite-network exclusion rationale citing `test-audit-pbn-network/subroutines/validation/check-image-slots-and-exif.md`, pure-consumer-with-build-fallback contract, runtime entrypoint contract (`bun scripts/run-coverage.ts --handoff <verifier-handoff-path>`), HTML-parser choice (`node-html-parser`), known limitations (literal `<img src>` only; no `<picture>`/`<source>`/CSS-background v1).
- [ ] Author `extract-image-slots.md` per the four-source precedence chain.
- [ ] Author `extract-rendered-images.md` documenting `node-html-parser` usage, `<img>` enumeration, `src`/`alt`/`data-component`/`data-slot` capture, `<noscript>` handling, self-closing handling, src normalization.
- [ ] Author `resolve-src.md` documenting allowlist precedence (host-match -> prefix-match -> absolute under build root -> relative under page directory -> unresolved FAIL), no implicit data-URI pass.
- [ ] Author `severity-rules.md` with the four-classification table plus `IMAGE_COVERAGE_NO_DIST` HALT row.

### Phase 2: Library implementation under scripts/lib/

- [ ] Create `scripts/lib/types.ts` with `SlotEvidence`, `RenderedImage`, `SlotClassification` (`'RESOLVED' | 'EMPTY' | 'BROKEN_SRC' | 'KNOWN_EXTERNAL'`), `AllowlistEntry` (`{type: 'host' | 'prefix', value: string}`), `Citation`, `CoverageReport`, `CoverageHalt` (extends Error with `code: 'IMAGE_COVERAGE_NO_DIST'`).
- [ ] Create `scripts/lib/slot-discovery.ts` honoring the four-source precedence chain from `extract-image-slots.md`.
- [ ] Create `scripts/lib/image-extractor.ts` using `node-html-parser` per `extract-rendered-images.md`.
- [ ] Create `scripts/lib/src-resolver.ts` per `resolve-src.md`.
- [ ] Create `scripts/lib/classifier.ts` per `severity-rules.md`.
- [ ] Create `scripts/lib/coverage-core.ts` exporting `runCoverage(handoffPath: string): CoverageReport` orchestrating discovery → extraction → resolution → classification → report.

### Phase 3: Runtime and fixture entrypoints

- [ ] Create `scripts/run-coverage.ts` as the runtime entry: reads `--handoff` arg, calls `coverage-core.runCoverage()`, writes JSON report to the handoff's `outputs.log_path`, exits 0/1/2.
- [ ] Build the 13 fixtures under `kit/fixtures/` per the planning brief enumeration. Each fixture directory contains:
  - `fixture.json` describing the project tree (data files, `_component-map.json`, `.render-coverage-report.json`, rendered HTML pages, optional satellite manifest, optional allowlist)
  - `expected.json` describing the expected verdict (`pass`/`fail`/`halt`), expected classifications, expected failed-page citations, optional `runTwice: true` for idempotency check, optional `halt_code: "IMAGE_COVERAGE_NO_DIST"`.
- [ ] Create `scripts/verify-fixtures.ts` materializing each fixture under `os.tmpdir()`, invoking `coverage-core.runCoverage()` directly, comparing actual vs expected, exiting non-zero on any mismatch.
- [ ] Run `bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` directly (not yet chained); confirm all 13 fixtures pass.

### Phase 4: package.json wiring

- [ ] Add `validators:verify-image-slot-coverage-fixtures` script line under the existing `validators:verify-mockup-coverage-fixtures` line (`package.json` line 31).
- [ ] Chain the new script into `framework:verify` immediately after `validators:verify-mockup-coverage-fixtures` (line 33).
- [ ] Run `bun run framework:verify` end-to-end; confirm green.

### Phase 5: test-verify subroutine

- [ ] Author `.claude/skills/test-verify/subroutines/verify/image-coverage.md` in the 4-line-stanza shape per `## Recommended Direction E`.
- [ ] Update `.claude/skills/test-verify/SKILL.md` `## Subroutines` catalog with the new row.
- [ ] Update the SKILL.md `description` field to advertise image-slot resolution coverage.
- [ ] Run `bun run skills:scan --json`; confirm shape conformance.
- [ ] Run `bun run hooks:typecheck`; confirm TS compiles cleanly.

### Phase 6: Blueprint wiring (paired edits per blueprint)

- [ ] `.claude/workspaces/website/blueprints/local-business-website.md`:
  - Add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array (line 139 area).
  - Add a Phase Contracts blocking row `PCC-LBW-911` (next free ID; verify via grep on the file) mirroring `PCC-LBW-904`, pointing at the new subroutine.
  - Update the `Upkeep owner` annotation (line 1132 area) to include the new contract row.
- [ ] `.claude/workspaces/website/blueprints/national-brand-website.md`:
  - Add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array.
  - Add a Phase Contracts blocking row using the next free `PCC-NBW-???` ID (read the file's existing IDs to pick).
  - Update Upkeep owner annotation as applicable.
- [ ] `.claude/workspaces/website/blueprints/ecommerce-website.md`:
  - Add `verify/image-coverage` to the `development-render-verify` phase's `subroutines:` array.
  - Add a Phase Contracts blocking row with next free `PCC-EW-???` ID.
  - Update Upkeep owner annotation as applicable.
- [ ] `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`:
  - Add `verify/image-coverage` to the `development-render-verify` (or equivalent post-assembly verifier) phase's `subroutines:` array.
  - Add a Phase Contracts blocking row with next free `PCC-ALP-???` ID.
  - Update Upkeep owner annotation as applicable.
- [ ] `.claude/workspaces/global/blueprints/_template.md`:
  - Add `verify/image-coverage` to the advertised subroutine list under the rendered-page-assembly placement.
  - If the template carries a Phase Contracts row template, mirror it.
- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md`:
  - Confirm no edit (existing `test-audit-pbn-network` lane covers the surface).
  - Reflect the exclusion rationale in the shared library's `INDEX.md`.

### Phase 7: Documentation alignment

- [ ] `.claude/docs/reference-index.md`:
  - Add new row under `## Shared` for `_shared/libraries/image-slot-coverage/INDEX.md` with `Related Docs` pointing at the four algorithm-spec doc files and the `test-verify/verify/image-coverage.md` consumer.
  - Update the `test-verify` row purpose column to include image-slot coverage.
  - Update `dev-build-astro/subroutines/phases/image-prop-wiring.md` row's Related Docs.
  - Update `dev-build-astro/subroutines/phases/media-asset-integration.md` row's Related Docs.
  - Update `design-bootstrap-image-slots/SKILL.md` row's Related Docs.
- [ ] `.claude/docs/phase-lifecycle.md`:
  - Under the "after rendered page assembly" placement, add one bullet naming `verify/image-coverage` alongside `verify/render-coverage`.

### Phase 8: Final verification

- [ ] `bun run skills:scan --json` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run contracts:verify` passes (catches contract-row ID collisions and other registry issues).
- [ ] `bun run validators:verify-image-slot-coverage-fixtures` passes standalone.
- [ ] `bun run framework:verify` passes end-to-end.
- [ ] Manual smoke (out-of-corpus): run a known-pass and known-fail fixture-shaped scenario through the subroutine directly with a real handoff JSON; confirm log shape conformance and exit-code correctness.
- [ ] Manual smoke: re-run an existing `development-render-verify` fixture (where present in any blueprint) and confirm `verify/render-coverage` still passes (no regression on the existing sibling).
- [ ] Manual smoke: simulate the seed-report failure mode (component declares image slot but `image` prop is null in the data file, OR component lacks `requiresImage: true` and the rendered HTML shows `data-slot="image"` on a dark-rectangle fallback) and confirm the verifier catches it via Source 2 or Source 4 fallback with a citation naming page + component + slot.
- [ ] Update the issue's `implementation/plan.md` `## Inputs Reviewed` and `## Addendum Log` with the actual files touched and any deviations from the planned scope.
- [ ] Run `tamdoma-check-issue` (the standard implement-issue QA reviewer-agent pass).

## Rebuttal Addendum

Read Codex's independent position only (not its rebuttal, which is still pending). The two positions converge on every structural decision; the rebuttal narrows to four endorsements, two pushbacks, and three risks Codex did not surface.

### Convergence (no fork)

Codex and I land on the same answer for: sibling `verify/image-coverage` subroutine (not extending `verify/render-coverage`); shared library at `.claude/skills/_shared/libraries/image-slot-coverage/`; TypeScript implementation under `scripts/lib/` (not markdown-only); `node-html-parser` as the parser; `INDEX.md` + `scripts/run-coverage.ts` + `scripts/verify-fixtures.ts` precedent layout; full HTML enumeration; the four-source slot-discovery precedence chain; strict src-resolution precedence (allowlist → absolute → relative → FAIL); BLOCKER severity with checkpoint operator override only; the four-blueprint + `_template.md` wiring set with satellite-network excluded; `framework:verify` chaining of the new fixture runner; reference-index + phase-lifecycle edits in the same implementation pass; `IMAGE_COVERAGE_NO_DIST` HALT/FAIL semantics; per-page citation shape.

Most importantly, Codex's Risk #4 ("Blueprint drift risk") and Direction step 10 independently corroborate my Position gap #3: every blueprint's `## Phase Contracts` table needs a paired enforcement row alongside the `subroutines:` array edit. Both positions converge that frontmatter-only wiring leaves the new BLOCKER outside the contract registry. The synthesis can treat this as a settled requirement.

### Endorsements of Codex-specific observations I missed

**E1. Route derivation via `extract-meta-slice.js` convention** (Codex Direction step 5). Codex names the existing `.claude/skills/test-verify/scripts/extract-meta-slice.js` route convention as the source of truth for HTML-file → stable-route mapping. I did not surface this. It is the right host-codebase fit — the verifier should not invent its own path-to-route convention. Add a `scripts/lib/route-derivation.ts` (or reuse the existing helper directly via a small import wrapper) that honors the `extract-meta-slice.js` convention. The synthesis should write this into the execution brief.

**E2. `javascript:` URL handling in the resolution precedence** (Codex Direction step 6). Codex explicitly enumerates `javascript:` alongside `data:` and protocol-relative URLs as forms that must not implicitly pass. I only enumerated `data:`. `javascript:` is an XSS surface and the same strict-treatment rule applies. Add `javascript:` to the unsafe-form list in `resolve-src.md` and in the corresponding `severity-rules.md` BROKEN_SRC classification. Mitigation cost: zero — it is a one-line addition to the resolver's reject list.

**E3. Module split with `handoff.ts`, `html-files.ts`, and `report-emitter.ts` as separate `scripts/lib/` modules** (Codex Direction Checklist B). My library decomposition consolidated handoff parsing and report emission into `coverage-core.ts`. Codex's split is cleaner: `handoff.ts` isolates the boundary parse (one schema-validated read at the boundary, matching the global rule "Validate external data exactly once at the boundary with a schema parser"), `html-files.ts` isolates the route-derivation concern Codex correctly anchored on `extract-meta-slice.js`, and `report-emitter.ts` isolates the citation-formatting surface that the test fixtures will assert on. Adopt Codex's eight-module split. The synthesis should write the merged module list: `types.ts`, `handoff.ts`, `html-files.ts`, `rendered-images.ts`, `slot-discovery.ts`, `src-resolution.ts`, `classifier.ts`, `report-emitter.ts`, plus `coverage-core.ts` as the orchestrator.

**E4. Codex's `## A. Promote the implementation plan before execution` checklist section** (Codex Checklist A). This is the right workflow-shape observation: the implementation synthesis pass must rewrite `implementation/plan.md` from placeholder to execution-grade brief before `implement-issue` runs. My checklist deferred this to the implicit "after synthesis lands" pre-step; Codex makes it the first explicit checklist item. The synthesizer should adopt Codex's framing — `## Promote the implementation plan` becomes the literal first work item in the synthesized execution brief.

### Pushbacks where the positions diverge

**P1. Package.json script naming: `validators:verify-image-slot-coverage-fixtures` vs `test:image-slot-coverage`** (Codex Direction step 11). Codex matches the planning brief's `test:image-slot-coverage` naming verbatim. I argued for `validators:verify-image-slot-coverage-fixtures`. The host-codebase precedent supports my naming: `package.json` line 31 is `"validators:verify-mockup-coverage-fixtures": "bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts"` — the exact same script-pointing-at-a-shared-library-fixture-verifier pattern that this new entry mirrors. Three live `validators:*` entries (`validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:rule-consistency`) bracket the `framework:verify` chain on either side of where the new script lands (line 33). The `test:*` namespace, in contrast, is reserved in this repo for skill-internal test-fixture runners (`test:audit-design-impeccable`, `test:content-quality`, `test:image-prop-wiring`) that do not point at `_shared/libraries/`. Choosing `test:` would silently break the host-codebase's existing semantic split between the two namespaces. The synthesis should adopt `validators:verify-image-slot-coverage-fixtures` and update the planning-brief script-name reference in the same pass.

**P2. Algorithm-spec doc-file count: INDEX.md only vs INDEX.md + four algorithm-spec docs** (Codex Direction step 1; my Direction A). Codex's recommendation is INDEX.md alone, matching `mockup-paragraph-coverage`. I recommended INDEX.md plus `extract-image-slots.md`, `extract-rendered-images.md`, `resolve-src.md`, `severity-rules.md`. Codex's case is the stricter host-codebase-fit reading — `mockup-paragraph-coverage` ships with INDEX.md only and that precedent is the closest one. My case is that the image-slot-coverage algorithm has more independent surfaces than mockup-paragraph-coverage (five sources, four classifications, two allowlist-entry types, the build-artifact resolution lane) and that grep-discoverable per-step specs help maintenance. This is a genuine fork without a clear winner.

  Soft-resolution proposal for the synthesizer: keep INDEX.md as the single canonical algorithm document; if any section grows past ~40 lines during implementation, the implementer extracts it into a sibling spec doc and INDEX.md cross-references it. This honors Codex's precedent-first posture while leaving room for the larger algorithm surface to grow without forcing one giant document. If the implementer hits no section > 40 lines, the library ships INDEX-only and matches `mockup-paragraph-coverage` exactly. The synthesis can record this as the decision shape.

### Risks Codex did not surface

**R1 (carried from my Position). `dist_path` handoff plumbing assumption.** The Cross-reference step assumes `phase_handoff_path` carries `dist_path` from a sibling build-producing phase. The actual handoff JSON schema for `development-page-assembly -> development-render-verify` needs to be confirmed to carry that field. If it does not, the verifier always runs the build via the phase-contract-declared command (already the fallback per the `verify/css-output-coverage` Step 1 pattern), and `IMAGE_COVERAGE_NO_DIST` HALT fires only when both paths are absent. The synthesizer should require a `Grep` against `.claude/hooks/schemas/handoffs/` for the page-render handoff schema as a Phase 1 work item — confirming whether `dist_path` is present-or-absent on the handoff determines the documentation accuracy in INDEX.md, even if it does not change the verifier behavior. Low risk to functionality, real risk to documentation accuracy.

**R3 (carried from my Position). `runTwice` idempotency precedent.** `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` line 128 establishes the `runTwice: true` per-fixture flag that asserts byte-identical output across two runs. Codex's Checklist line "Ensure all file IO is deterministic and sorted for stable fixture output" gestures at this concern but does not name the existing host-codebase mechanism. The new fixture runner should adopt the `runTwice: true` field on at least `all-resolved-pass/` and `render-coverage-report-consumed/` to assert idempotency the way the precedent does. The synthesizer should write `runTwice` semantics into the fixture-corpus section of the execution brief.

**R8 (carried from my Position). Markup-fallback silent-PASS surface.** The v1 `data-slot="image"` markup fallback (Source 4) fires only when upstream evidence is fully absent. If consumer-project component templates do not emit `data-slot="image"` attributes AND the `_component-map.json` lacks `requiresImage: true` markers, the verifier finds zero slots and PASSes silently. This is the correct v1 behavior (nothing declared = nothing to verify) but it leaves a real coverage gap that the verifier alone cannot close. The seed-report failure mode is grounded-consistent with this exact shape: a component visually image-bearing whose component-map entry lacks `requiresImage`. INDEX.md should explicitly document the PASS-with-zero-detections case as a known limitation and name the upstream remediation surface (`design-create-components` `requiresImage` discipline at the component-library authoring surface) as the durable closure path. The planning brief's `## Doc/Code Tensions` entry already captures this as a future `design-create-components` validator concern; the synthesizer should carry that traceability into the implementation brief's `## Doc/Code Tensions` section explicitly.

### Workflow-state note (not an implementation fork)

Codex's Risk #1 ("Plan-shape risk: `implementation/plan.md` is still a scaffold even though the issue root is already `I-draft`") is an accurate observation about issue-state but is not an implementation-decision fork. Per the issue-state-prefix rule, `I-draft` means at least one implementation consultant file is still missing a substantive independent position or rebuttal addendum — which is the current state, because Codex's rebuttal addendum is still pending and Claude's rebuttal addendum is being written in this turn. The `implementation/plan.md` placeholder is the expected pre-synthesis shape; planning synthesis lives in `planning/plan.md` and the implementation brief inherits from it. The implementation synthesis pass (next pass after both rebuttal addendums land) is what will rewrite `implementation/plan.md` from placeholder into the execution-grade brief Codex correctly demands. The synthesizer should write that promotion as the literal first ordered-execution work item per Codex's Checklist A — endorsed above as E4.

### Net effect on the synthesis

- Adopt Codex's eight-module `scripts/lib/` split (E3).
- Adopt Codex's `extract-meta-slice.js` route convention (E1).
- Adopt Codex's `javascript:` URL strict-reject (E2).
- Adopt Codex's "Promote the implementation plan before execution" as Checklist item 1 (E4).
- Adopt my `validators:verify-image-slot-coverage-fixtures` package.json naming (P1) — clear host-codebase precedent wins.
- Adopt the INDEX-only-with-spillover-rule compromise for algorithm docs (P2).
- Carry my R1 (`dist_path` schema confirmation), R3 (`runTwice` idempotency), R8 (markup-fallback silent-PASS) into the merged execution brief's Risks section.
- Carry my Position's three implementation gaps (run-coverage.ts runtime entrypoint, kit/fixtures/ + scripts/lib/ decomposition, paired Phase Contracts rows) — Codex independently endorsed all three.

The merged execution brief should land at ~8 ordered phases that protect `framework:verify` from going red mid-execution, an eight-module `scripts/lib/` decomposition, INDEX-only documentation (with spillover allowed), the `validators:` namespace package.json wiring, and paired contract-row + subroutines-array blueprint edits across the four non-satellite website blueprints plus the global template.

## Addendum Log

- 2026-05-24: Implementation rebuttal addendum written. Read `implementation/plan.md`, sibling `planning/plan.md` as inherited decision context, own `implementation/claude.md`, and `implementation/codex.md`'s independent position only (per workflow rule did not read or answer Codex's rebuttal addendum, which is still pending). The two positions converge on every structural decision (sibling subroutine, shared library at `_shared/libraries/image-slot-coverage/`, TypeScript implementation, `node-html-parser`, full enumeration, BLOCKER severity, four-blueprint wiring set, framework-verify chaining). The rebuttal narrowed to: four endorsements of Codex-specific observations Claude missed (route derivation via `extract-meta-slice.js`, `javascript:` URL strict-reject, eight-module `scripts/lib/` split including `handoff.ts`/`html-files.ts`/`report-emitter.ts` as separate modules, "Promote the implementation plan before execution" as Checklist item 1); two pushbacks where the positions diverge (package.json script naming `validators:verify-image-slot-coverage-fixtures` per the established `validators:*` precedent vs Codex's `test:image-slot-coverage` per the planning brief; INDEX.md + four algorithm-spec docs vs Codex's INDEX.md alone, soft-resolved via a 40-line spillover rule); three risks Codex did not surface (`dist_path` handoff schema confirmation as Phase 1 grep work, `runTwice` idempotency precedent from `verify-image-prop-wiring-fixtures.js` line 128, markup-fallback silent-PASS surface when `data-slot="image"` is absent AND `_component-map.json` lacks `requiresImage`); and a workflow-state note clarifying that Codex's Risk #1 ("plan-shape risk") is correctly diagnosed as an `I-draft` state observation, not an implementation-decision fork, since the implementation synthesis pass will rewrite `implementation/plan.md` from placeholder into the execution brief.
- 2026-05-24: Initial independent implementation position drafted from `implementation/plan.md` (which inherits intent from synthesized `planning/plan.md`) and the planning brief's full synthesized scope, deliverables, and ten resolved decisions. Re-grounded against `.claude/docs/reference-index.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md` (the `dist_path` resolution pattern + sibling shape), `.claude/skills/test-verify/subroutines/verify/render-coverage.md` (the existing 4-line-stanza pattern), `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` (the upstream `.render-coverage-report.json` + canonical `SectionImage[]` writer and HALT codes), `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` plus its `scripts/verify-fixtures.ts` (the directory-layout precedent), `.claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` (the `runTwice` idempotency precedent), `package.json` (the validators-namespace chaining precedent + `node-html-parser` dep availability), and `.claude/workspaces/website/blueprints/local-business-website.md` (the Phase Contracts row shape + upkeep-owner annotation pattern + existing `development-render-verify` subroutines array). Did not read `implementation/codex.md`. Surfaced three additive implementation gaps the planning brief left implicit: (1) `run-coverage.ts` runtime entrypoint missing from deliverables; (2) library directory layout divergence from `mockup-paragraph-coverage` precedent (recommend `kit/fixtures/` + `scripts/lib/` decomposition); (3) blueprint Phase Contracts table edits required as paired edits with the `subroutines:` array additions (four new contract rows plus upkeep-owner annotation updates). Recommended `node-html-parser` for the HTML parse, `validators:verify-image-slot-coverage-fixtures` for the package.json script naming, and an 8-phase ordered execution sequence that protects `framework:verify` from going red mid-execution.
