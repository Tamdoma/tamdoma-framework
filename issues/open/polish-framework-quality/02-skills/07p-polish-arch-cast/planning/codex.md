# Position

Codex agrees with the planning brief's direction: this leaf should be a behavior-preserving quality pass over the eight `arch-*` and `cast-*` skill folders, not a redesign of their contracts. The plan correctly freezes gate registrations, HALT codes, fixture corpora, deliverable schemas, and shared-library changes, which matters because the scoped skills include both agent-facing Markdown processes and deterministic script surfaces that downstream phases consume directly. `.claude/skills/arch-create-analytics-config/verification-gates.json`; `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`

The brief should stay at planning quality bar, but implementation planning should sharpen the work into four lanes so the executor does not treat all eight folders the same:

- Inventory and freeze map: record every root `SKILL.md`, subroutine folder, verification registry, executable script, and package runner in scope before editing.
- Agent Markdown lane: apply Part II to `SKILL.md`, kit, library, and subroutine prose, preserving subroutine ids, dispatch tables, frontmatter keys, return formats, and explicit HALT text.
- Deterministic script lane: apply Part I only to scripts that are touched for a visible reason; keep `.js` scripts as `.js` unless the implementation has an evidence-backed restructuring justification.
- Verification lane: run the three leaf-specific parity families plus shape scan after edits, with frozen-token checks around gate ids, HALT codes, section ids, and output filenames.

This division fits the live codebase better than a single "polish all prose and scripts" pass. `arch-create-ia`, `arch-create-wireframe`, `arch-design-landing-wireframe`, and `arch-create-analytics-config` are primarily process-heavy skill folders with many subroutines, while `arch-define-entity`, `arch-randomize-pbn-anatomy`, and `cast-pbn-status-report` include TypeScript cores or harnesses where behavior is encoded in executable code. `.claude/docs/framework-overview.md`; `.claude/skills/arch-create-ia/SKILL.md`; `.claude/skills/arch-create-wireframe/SKILL.md`; `.claude/skills/arch-design-landing-wireframe/SKILL.md`; `.claude/skills/arch-define-entity/scripts/generate-persona.ts`; `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts`; `.claude/skills/cast-pbn-status-report/scripts/gather-network-state.ts`

# Recommended Direction

Keep the planning decision: implement Part II prose polish and Part I script polish under strict parity, but require the implementation plan to name the file-level lanes and runner commands before execution.

For prose, the strongest win is to reduce duplicated dispatch boilerplate, long process narration, and vague validation language without changing any advertised subroutine ids or outputs. The live `arch-create-analytics-config`, `arch-create-ia`, and `arch-create-wireframe` roots already expose uniform dispatch/local-planning tables and common-boilerplate references, so implementation should reuse those existing patterns instead of inventing a new skill shape. `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-ia/SKILL.md`; `.claude/skills/arch-create-wireframe/SKILL.md`

For scripts, the plan should prefer small typed-code improvements inside existing modules over conversions or rewrites. `cast-pbn-status-report` already has a broad fixture harness covering partial render, malformed artifacts, XSS escaping, state vocabulary drift, lock handling, canonical paths, and version drift, so its code can tolerate a focused Part I pass only if the harness remains green before and after. `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`; `package.json`

For the analytics gate, Codex recommends extra caution: `verify-analytics-apply.js` is short, directly registered in `verification-gates.json`, and owns exact pass/fail behavior for `declined`, `apply-elected`, missing branch files, incomplete outputs, and self-test fixtures. Leave it as JavaScript unless implementation genuinely restructures it; a cosmetic TypeScript conversion would add risk without much value. `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`; `.claude/skills/arch-create-analytics-config/verification-gates.json`

For `arch-discover-page-schema`, the live root is pure agent-facing process plus data/templates rather than an executable script lane. Its planning treatment should emphasize schema-template contract preservation, site-type purity language, and `$ref` marker preservation, not TypeScript cleanup. `.claude/skills/arch-discover-page-schema/SKILL.md`

# Risks

- The largest risk is accidental behavior drift hidden inside wording edits. These skills contain machine-consumed strings such as HALT codes, subroutine ids, return formats, gate ids, schema keys, output filenames, and section ids; Part III says those are frozen unless the issue explicitly changes behavior. `.claude/docs/quality-standards.md`
- The second risk is over-converting `.js` gates to TypeScript to satisfy Part I in name only. The planning brief already allows JS-to-TS conversion only when a script is substantially restructured, and the live analytics gate is small enough that conversion should not be the default. `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`
- The third risk is treating `cast-pbn-status-report` partial-render behavior as a quality smell. The harness explicitly preserves recognized malformed-artifact partial rendering while proving unrecognized exceptions propagate, so implementation must not "clean up" that branch into different error behavior. `.claude/skills/cast-pbn-status-report/scripts/gather-network-state.ts`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`
- The fourth risk is incomplete verification. `package.json` exposes `test:cast-pbn-status-report`, `test:section-traceability`, and `skills:scan`, but analytics apply self-test is a direct script invocation rather than a package alias; the implementation plan must name it explicitly. `package.json`; `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`

# Simpler Alternative

If this leaf needs to be smaller, the safe fallback is prose-only polish across the eight `SKILL.md` roots and their directly referenced subroutines, plus frozen-token checks and `skills:scan`. That would still satisfy the most visible Part II defects while deferring script cleanup to separate issue leaves.

Codex does not recommend that fallback as the main path because the planning brief already includes scripts, and the scoped script harnesses are strong enough to support careful behavior-preserving cleanup. The simpler alternative is useful only if implementation inventory shows script changes would be mostly cosmetic or conversion-driven.

# Checklist

- [ ] Build the file inventory from the eight scoped roots: `.claude/skills/arch-create-analytics-config/`, `.claude/skills/arch-create-ia/`, `.claude/skills/arch-create-wireframe/`, `.claude/skills/arch-design-landing-wireframe/`, `.claude/skills/arch-define-entity/`, `.claude/skills/arch-discover-page-schema/`, `.claude/skills/arch-randomize-pbn-anatomy/`, and `.claude/skills/cast-pbn-status-report/`.
- [ ] Record a frozen-token map before editing: gate ids, HALT codes, return blocks, subroutine ids, schema versions, section ids, output path patterns, and package runner names.
- [ ] Baseline `bun run test:cast-pbn-status-report`.
- [ ] Baseline `bun run test:section-traceability`.
- [ ] Baseline `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`.
- [ ] Baseline `bun run skills:scan`.
- [ ] For each Markdown file touched, apply Part II by trimming duplication, making steps imperative, front-loading conditions, and preserving every machine-parsed token.
- [ ] For each script touched, apply Part I only where it yields a visible local improvement, and write a parity note that explains why observable behavior is unchanged.
- [ ] Keep `verification-gates.json` and fixture corpora unchanged unless the implementation plan identifies a direct contradiction in the issue contract.
- [ ] Do not edit shared libraries outside the leaf scope.
- [ ] Re-run the same baseline commands after edits.
- [ ] Add a final frozen-token diff check before marking implementation complete.

## Rebuttal Addendum

Codex agrees with Claude's main correction: the implementation plan should name the "prose is contract" surfaces more explicitly than my first position did. Wireframe halt-code prose is mirrored by the traceability fixture runner, and cast status strings such as section ids, state vocabularies, partial-render markers, and version constants are directly asserted by its fixture harness. Those should become first-class frozen-token inventory items, not generic examples. `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`; `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`

Claude also usefully catches one verification gap in my checklist: `arch-randomize-pbn-anatomy` has its own acceptance test, and the scoped generator owns asserted halt codes for missing pools, schema validation, and threshold lookup. The implementation plan should add the direct randomize acceptance command alongside the cast, wireframe, analytics, and shape-scan checks, even though `package.json` does not expose it as a named script. `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`; `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts`; `package.json`

Where I would narrow Claude's recommendation is on turning every good finding into a plan fork. The cast shared-constants idea is a good structural observation, but it should not become an approval fork unless synthesis wants to explicitly widen the implementation contract. The current brief freezes test assertions, fixture corpora, and shared-library changes; Part III allows restructuring only inside the reviewed boundary while preserving machine-parsed strings. If renderer-side constants can be introduced with untouched tests and byte-identical output, implementation can consider it locally; otherwise it should stay a deferred structural finding. `.claude/docs/quality-standards.md`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`; `.claude/skills/cast-pbn-status-report/scripts/render-risk-register.ts`

I would also soften the proposed `Ajv2020` singleton from a required code item to an evidence-backed candidate. Hoisting a validator in `cast-pbn-status-report/scripts/preflight.ts` may be behavior-preserving, but Part III says performance claims need measurement; without a measured or clearly local readability win, this issue should not force it. The safer implementation-plan language is "consider isolated Part I cleanup in cast scripts, prove with the fixture harness, and record measurable performance claims only when measured." `.claude/docs/quality-standards.md`; `.claude/skills/cast-pbn-status-report/scripts/preflight.ts`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`

I agree with Claude that the analytics `isRealString` brace heuristic and the cast non-`Error` catch behavior are defect notes, not polish work. Changing either can alter observed halt/pass behavior, so synthesis should keep them as deferred findings unless the operator explicitly opens a behavior-fix issue. `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`; `.claude/skills/cast-pbn-status-report/scripts/preflight.ts`; `.claude/docs/quality-standards.md`

For synthesis, I would merge Claude's sharper frozen-surface map into the Codex four-lane structure: inventory/freeze map, prose lane, script lane, verification lane. The merged plan should add the randomize acceptance test and the prose-contract spans, keep JavaScript conversion conservative, and avoid requiring per-edit runner reruns as a blanket rule; use baseline, targeted reruns after high-risk/frozen-string edits, and the full final verification set. `package.json`; `.claude/skills/arch-create-analytics-config/verification-gates.json`; `.claude/hooks/scripts/scan-skill-shape.ts`

### Rebuttal of Claude's Rebuttal

Claude's rebuttal lands the main synthesis shape well: keep Codex's four lanes, add Claude's risk ordering, and treat prose-contract spans as pre-edit inventory rather than post-edit surprises. I agree with that merged shape and with carrying the partial-render warning into the plan as deliberate behavior, not cleanup fodder. `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`; `.claude/skills/cast-pbn-status-report/scripts/gather-network-state.ts`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`

The remaining correction is path precision. Claude corrected the cast harness path to `test/run-fixtures.ts`, but its rebuttal still cites the randomize acceptance test once under `scripts/acceptance.test.ts`; live code places it at `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`. Synthesis should use the live path and the direct command `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`, not a package alias and not the stale `scripts/` path. `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`; `package.json`

I still would not promote "narrow catches" or the `Ajv2020` singleton into required implementation items. `preflight.ts` is at `.claude/skills/cast-pbn-status-report/scripts/preflight.ts`, not under `scripts/lib/`, and Part III says behavior-changing fixes or performance claims need their own proof. The current plan can authorize isolated Part I candidates only when the implementer can prove unchanged halt/pass behavior with the cast harness and can measure any performance claim. `.claude/skills/cast-pbn-status-report/scripts/preflight.ts`; `.claude/docs/quality-standards.md`; `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`

The scanner-heading trap is real, but it should remain a targeted preservation note instead of a new approval fork. The scanner searches for an exact `## Subroutines` heading, and the live wireframe root has both `### Subroutines` and `## Subroutines`; implementation should preserve the H2 catalog and prove it with `bun run skills:scan`. `.claude/hooks/scripts/scan-skill-shape.ts`; `.claude/skills/arch-create-wireframe/SKILL.md`; `package.json`

Net after the extra round: no user decision is needed. The synthesis should merge the lane skeleton, risk ordering, five-family baseline, exact command paths, scanner preservation note, and deferred-defect inventory; it should not require behavior fixes, shared-constant extraction, or performance optimizations as mandatory polish work. `.claude/docs/quality-standards.md`

## Addendum Log

- Codex initial independent planning position written from `planning/plan.md` and live codebase grounding only; peer consultant file intentionally not read.
- Codex planning rebuttal addendum written against Claude's independent planning position; Claude's rebuttal addendum intentionally not read.
- Codex extra rebuttal-of-rebuttal addendum written at operator request after reading Claude's rebuttal addendum.
