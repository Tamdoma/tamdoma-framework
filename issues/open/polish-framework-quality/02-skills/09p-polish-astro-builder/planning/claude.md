# Position

Independent planning position for `polish-astro-builder`, written from `planning/plan.md` plus a live scan of `.claude/skills/dev-build-astro/`. The peer consultant file was not read.

Measured inventory: `scripts/` holds 22 CommonJS `.js` files totalling ~7,700 lines, dominated by `verify-astro-architecture.js` (2,661 lines, 25 checks, a ~540-line `main`, plus the exported `checkInlineUrlSynthesis`) and `verify-composition-coverage.js` (1,752 lines, ~640-line `main`, the only scripts using `@babel/parser`/`@babel/traverse`); `phases/` is 4,278 markdown lines with `whole-skill-default.md` at 1,500 (deliberately monolithic — its own header documents it as a "leaf-static executable subroutine" at `:58`, so it must be polished in place, not split) and `verification-gates.md` at 503; `libraries/` is 15 files / 5,152 lines (performance-checklist 901, content-separation-patterns 669, tailwind-integration 613); `kit/` is 24 files (~2,600 lines) including 19 `pattern-*` emission templates and `nonindexable-archetypes.json`; SKILL.md is 333 lines; `verification-gates.json` registers 11 blocking gates in the development phase (`.claude/skills/dev-build-astro/`).

The frozen-surface map, confirmed live:

- Gate IDs (11): `default-404`, `composition-coverage`, `data-granularity`, `architecture-compliance`, `markdown-leak-dist`, `h1-meta-content`, `sitemap-shape`, `archetype-intent`, `consent-lifecycle`, `analytics-id-presence`, `schema-conformance` (`.claude/skills/dev-build-astro/verification-gates.json`).
- ~25 HALT codes across scripts and phase prose (`MISSING_INPUT`, `INVALID_HANDOFF`, `PHASE_GATE_FAILED`, the `NAV_*`, `CANONICAL_*`, `N1_*`, `IMAGE_PROP_*`, `PAGE_ASSEMBLY_FIDELITY_*` families, `COMPOSITION_IGNORED`, `NAV_COVERAGE_FAILED`, `NEEDS_CLARIFICATION`).
- `test/*/expected.txt` fixtures freeze **byte-exact stdout** for the canonical-data-source lane — every error-message string on that path is frozen down to whitespace, which is stricter than "assertion strings frozen" and the plan must say so (`.claude/skills/dev-build-astro/test/`).
- Fixture runners registered in package.json: `test:canonical-data-sources`, `test:section-required-fields`, `test:analytics-id-gate`, `test:schema-conformance`, `test:sitemap-shape`, `test:nonindexable-archetypes`, `test:image-prop-wiring` (which participates in the `hooks:verify` chain), `test:n1-content-source`; plus `--self-test` lanes in four gate scripts (`package.json`).
- Inbound cross-leaf references: design-create-components' SKILL cites this skill's phases (`.claude/skills/design-create-components/SKILL.md:134`), composition-validator.md cites it at five points, and `verify-composition-coverage.js:87` loads `_shared/schemas/section-shape-contract.ts` (leaf 05 surface) at runtime.
- `kit/contracts.md` (330 lines) freezes `composition-data-v1`, the parser registry, the `<content_source>--<slug>` key-derivation rule, and `_vocabulary-manifest.json` precedence — the §C sentences quoted identically by extraction prose and verifier are frozen tokens per the brief, confirmed live.
- Template↔verifier lockstep: architecture checks 22/23/25 assert exact patterns emitted by `pattern-layout-template.astro`, `pattern-motion-observer.js`, and `pattern-motion-styles.css` (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:1623`, `:1812`, `:1858`, `:1891`). One consequence the plan must record: annotating those templates with constraint comments is NOT an option — comments in kit templates are emitted into deliverables, so any comment changes output bytes and trips Decision 12. The lockstep gets documented in the plan/parity notes instead, and the templates stay untouched.

On the brief's Decision-Framing question — decomposition boundaries — my position from the actual check clusters:

- `verify-astro-architecture.js` splits by check family into modules behind the existing CLI entry: file-walking + component-map loading as a shared util module first (see duplication below), then check clusters roughly as (a) structure/layout checks including the template-lockstep trio, (b) URL/nav checks including the exported `checkInlineUrlSynthesis` (export name preserved — a sibling fixture runner imports it), (c) content/data-source checks. The 540-line `main` shrinks to orchestration over a check registry, preserving check numbering and verdict output byte-for-byte on the canonical-data-source path.
- `verify-composition-coverage.js` splits as (a) composition/section-shape coverage, (b) dataSource/N:1 derived-key checks, (c) image-prop wiring — matching how its fixture runners partition (`test:image-prop-wiring`, `test:n1-content-source` exercise distinct lanes).
- JS→TS during this restructuring is authorized by Decision 10 and net-positive **for the split modules only**: the two giants are being substantially restructured anyway, and typing the component-map/composition shapes eliminates whole classes of the silent catches below. The other 20 scripts are not being restructured; they stay `.js` with format/comment polish and a no-conversion justification each.

Duplication evidence (the leaf's strongest Decision-4 case): `walkFiles` is copy-pasted ×5 (`verify-astro-architecture.js:68`, `verify-composition-coverage.js:581`, `verify-mockup-fidelity.js:44`, `verify-metadata-boundary.js:20`, `verify-astro-data-granularity.js:14`); `loadComponentMap` is reimplemented ×2 with different return shapes plus three more independent load paths inside architecture checks 16/17/18 (`verify-astro-architecture.js:102`, `:963`, `:1309`). A within-leaf `scripts/lib/` util module consolidates these; every consuming gate's runner is the acceptance instrument. Perf falls out for free: `main()` currently performs ~15 separate directory walks and `checkCompositionParity`/`checkOverflowCompliance` call `walkFiles` inside loops (`:1107`/`:1189`, `:1353`/`:1454`) — a single-walk file inventory passed to checks is a measurable warm-path win (Decision 6: record before/after runtimes with throwaway benchmarks).

Deferred-defect ledger (log, don't fix — each changes gate outcomes): silent catches at `verify-composition-coverage.js:1037`, `:1252`, `:1440`, `:1459`, `:1574` and `verify-astro-architecture.js:104`, `:963`, `:986`, `:1001`, `:1309`, `:1328` (several are `catch(_){return p}` on component-map reads — an unreadable map silently passes); `extractTsCompositionSections` uses a regex heuristic flagged `ambiguous=true` even though babel is already a dependency of the same file (`verify-composition-coverage.js:176`) — switching to AST extraction changes verdicts on edge cases, so it is a deferred proposal, not a polish item.

Prose findings:

- The POST-EXECUTION VERIFICATION REPORT checklist exists twice with **live drift**: `whole-skill-default.md:1415` is a subset of `verification-gates.md:226`, which adds Font Loading and Composition Fidelity items. Reconciling content is a behavior question (which checklist do agents execute?); my position: make `verification-gates.md` canonical and have whole-skill-default reference it *only if* the injected/executed contexts allow the reference to resolve at runtime — verify how whole-skill-default is consumed first; otherwise sync the subset verbatim and log the dual-maintenance burden.
- Phase 18's command list duplicates Gate 3 with a **different** markdown-leak check (a manual grep at `whole-skill-default.md:1400` vs `verify-markdown-leak.js`) — a real divergence where prose and gate can disagree; reconciliation direction changes behavior, so escalate to the operator or defer with the divergence documented.
- The `verify-astro-architecture` invocation is repeated ×7 across prose; parsing pseudo-code in `whole-skill-default.md:360` duplicates `content-extraction.md`'s authoritative spec — pointer replacements where the executed context permits.
- Cosmetics: Step "3A" vs "3b" casing (`:427`/`:435`), heading-inside-emphasis (`:125`), 36 uppercase emphasis tokens — Part II §4 pass with HALT-adjacent wording untouched.

# Recommended Direction

1. Workstream A enumerates all 22 scripts with exports and self-test lanes; the frozen map distinguishes three freeze strengths: byte-exact stdout (canonical-data-source lane), assertion-matched strings (fixture runners), and prose-cited contract sentences (`kit/contracts.md` §C). Baseline the full runner family and record per-gate runtimes.
2. Workstream B starts with the shared util module (`walkFiles`, `loadComponentMap` unified to one loader with both return shapes reconciled behind typed accessors), converts consumers one gate at a time with that gate's runner green before the next, then splits the two giants along the check-cluster boundaries above — TS for the newly split modules, CLI entry points and stdout byte-stable, `checkInlineUrlSynthesis` export preserved. The single-walk inventory refactor rides the split with before/after runtimes.
3. Workstream C sequences prose: libraries (free prose) → SKILL.md → phase subroutines last, with `whole-skill-default.md` polished in place (its monolithic shape is documented intent), the two checklist/command divergences resolved per the escalation above, and every contract sentence and HALT-adjacent line frozen.
4. Templates: untouched, with the comment-emission reasoning recorded; the check-22/23/25 lockstep is documented in the plan and parity notes.
5. Everything lands within the leaf; the `section-shape-contract.ts` runtime load is pinned in the frozen map as a leaf-05 coupling with a re-run trigger if leaf 05 lands first.

# Risks

- Byte-exact `expected.txt` stdout is the sharpest constraint: any refactor that touches error-message construction on the canonical-data-source path — even changing string concatenation to a template literal that alters whitespace — reddens fixtures. Mitigation: the frozen map marks those code paths; the split keeps message-building lines verbatim.
- The silent-catch cluster means the current verifiers can *pass* on broken inputs; a naive TS conversion that surfaces those errors (e.g., typed JSON parsing that throws) would change gate outcomes on real-world messy inputs. The split must preserve the buggy lenient semantics byte-for-byte and log them (Part III), exactly like leaf 02's YAML-fallback precedent.
- Check 16/17/18's three *different* component-map load paths may differ deliberately (different tolerance per check); unification must first prove the three behaviors identical on the fixture corpus, or keep three thin wrappers over one reader with the differences explicit.
- `test:image-prop-wiring` sits inside the `hooks:verify` chain — a regression here breaks the leaf-01/02/03 verification loop, not just this skill. Run `hooks:verify` at every Workstream-B checkpoint, not only at the end.
- The two prose divergences (report checklist, markdown-leak check) are pre-existing behavior forks; fixing them silently in the "obvious" direction is exactly what Decision 16 forbids. They ship as documented divergences or operator escalations.

# Simpler Alternative

Polish-in-place: full Part I/II pass with no decomposition — format, comments, naming, dedup of nothing, both giants left whole. This avoids all restructuring risk but leaves 2,661- and 1,752-line files with five duplicated walkers and ~15 redundant directory scans, which is the leaf's headline debt and the brief's explicitly requested outcome ("decomposed oversized scripts"). Rejected as the primary path; retained as the fallback posture per-script if any split's runner cannot be stabilized quickly.

# Checklist

- [ ] Workstream A: 22-script inventory with exports/self-tests; three-strength frozen map (byte-exact stdout, assertion strings, cited contract sentences); full runner family baselined with runtimes.
- [ ] Workstream B: shared util module (walkFiles ×5, loadComponentMap ×5 paths) with per-gate runner green; two giants split along check clusters with check numbers, verdicts, stdout, and `checkInlineUrlSynthesis` preserved; TS for split modules only with parity notes; single-walk inventory with before/after runtimes; silent-catch semantics preserved and logged.
- [ ] Workstream C: libraries → SKILL.md → phases prose to Part II; whole-skill-default polished in place; report-checklist and markdown-leak divergences escalated or documented; ×7 command repetition and pseudo-code duplication pointerized where the executed context permits; casing/emphasis cleanup.
- [ ] Workstream D: full test:* family + all repo gates + `hooks:verify` green; frozen-token grep-diff empty; template bytes unchanged; gate runtimes equal or better; parity notes complete; deferred ledger recorded (silent catches, regex-vs-babel extraction, checklist drift).

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of dev-build-astro (2026-07-01); rebuttal pending Codex's independent position.
