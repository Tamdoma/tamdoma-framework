# Position

Independent planning position for `polish-design-skills`, written from `planning/plan.md` plus a live scan of the six skill folders. The peer consultant file was not read.

Measured inventory: `design-create-mockup` is the heavyweight — SKILL.md 188 plus `design-dna.md` at 1,800 lines, `gsap-patterns` 640, `motion-patterns` 399, `animation-strategy` 374, and a 224-line kit HTML emission template; `design-create-design-system` (SKILL 403 + three kit templates: `pattern-tokens-template.yaml` 209, `design-system-template.md` 158, `pattern-brief-template.yaml` 82); `design-create-compositions` (SKILL 388 + `composition-validator.md` 288 + a 135-line CJS fixtures verifier); `design-create-components` (SKILL 193 + `kit/contracts.md` 402 + three TS verifiers totalling ~840 lines); `design-bootstrap-image-slots` (SKILL 169 + `build-image-model.mjs` 138); `design-pick-from-pool` (SKILL 79 + 10 `.mjs` files + a 511-line test-case corpus) (`.claude/skills/`).

The frozen-surface map, confirmed live, is dominated by cross-skill contract strings — this leaf's frozen tokens are read by *other leaves' skills*, which raises the stakes above in-leaf breakage:

- `$schema` identifiers: `component-map-v1` (`.claude/skills/design-create-components/kit/contracts.md:166`), `composition-v1`, `template-composition-v1`, `navigation-spec-v1`, `handoff-v1`.
- The 10 taxonomy category slugs (`.claude/skills/design-create-components/kit/component-taxonomy.md:25`) and `consumes_shape` values sourced from `_shared/schemas/section-shape-contract.ts` (leaf 05 owns that file; this leaf only quotes it).
- `markdownFields` semantics are consumed by dev-build-astro's phase prose (`.claude/skills/dev-build-astro/phases/component-build.md:90`), and the verifier-contract HTML comments' column-order strings are matched positionally by two verifiers (`.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts:57`, `verify-local-business-coverage.ts:43`).
- Canonical component names `comp-section-client-gallery`/`comp-section-service-area-grid` appear ×3 locations each including the coherence verifier (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:73`); halt codes `CANONICAL_VARIANT_UNKNOWN`, `SECTION_SHAPE_UNDECLARED`, `COMPONENT_SHAPE_UNDECLARED` are shared verbatim with dev-build-astro (`.claude/skills/design-create-compositions/libraries/composition-validator.md:210`, `.claude/skills/dev-build-astro/phases/content-extraction.md:205`).
- The `county-grouped-cities` projection string appears ×4 locations; composition-validator's Gate numbering (Gates 1–9) is referenced by number from dev-build-astro's media-asset-integration prose (Gate 3 path-safety) — renumbering gates is forbidden even though it looks like free prose.
- The mockup kit template pins `https://cdn.tailwindcss.com/3.4.17?plugins=typography`, cited in lockstep by dev-build-astro's tailwind-integration library (`.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`, `.claude/skills/dev-build-astro/libraries/tailwind-integration.md:7`) — the pin is frozen in two leaves simultaneously.
- One cross-leaf tripwire beyond skills: `verify-canonical-section-coherence-fixtures.js` reads `.claude/docs/canonical-data-sources.md` and asserts its row format (`:122`) — leaf 14 (framework docs) could break this leaf's verifier by reformatting a table row. Both plans must carry this coupling; I flag it here for the synthesis to propagate.

Prose findings worth planning around:

- The dispatch block plus `execution_log_entry` YAML is byte-identical across four SKILL.mds (`design-create-compositions/SKILL.md:94`, `design-create-components/SKILL.md:142`, `design-create-design-system/SKILL.md:185`, `design-create-mockup/SKILL.md:138`) — the canonical form lives in leaf 05's boilerplate; here the choice is pointerize (if an anchor covers it) or leave-and-note. Because the YAML is what spawned agents emit into logs, treat it as frozen-token material (Decision 11): dedup only the surrounding prose.
- `design-create-compositions` and `design-create-design-system` each carry the `## Subroutine Execution Contract` heading twice (`compositions:92`/`:128`, `design-system:183`/`:199`) — within-file dedup, checked against `scan-skill-shape.ts`'s heading expectations before deleting either instance.
- Terminology: "section" means three things in the compositions skill alone — a composition JSON entry, an IA section, and a canonical section (`.claude/skills/design-create-compositions/SKILL.md:373`). A one-term-per-concept pass (Part II §2) is the leaf's highest-value clarity fix, but the canonical-section *names* themselves are frozen; only the surrounding disambiguation prose changes.
- Two stale internal references are fact-fixable with evidence: mockup's `kit/contracts.md:61` cites "SKILL.md:426-438" in a 188-line file, and compositions' `SKILL.md:270` says a check happens "in Step 2.5" when no Step 2.5 exists (the check lives in Step 4.5). Both are exactly the "evidence-backed correction" class Decision 4/16 permits inline with a flag.
- `design-dna.md` embeds "Version: 2.1 / Last Updated: January 2026" (`:4`) — expiring-words hygiene (Part II §6); safe to drop the date, keep the version only if something parses it (grep first).

Code findings: the ecommerce and local-business coverage verifiers share ~44 byte-identical helper lines (`splitMarkdownRow`, `assertArrayEquals`, `uniqueInOrder`, `readJson`) (`.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts:98`, `verify-local-business-coverage.ts:71`) — both files are in the same skill folder, so extraction to a `scripts/lib/` helper is a clean within-skill dedup (Decision 8), with both runners as instruments. The three module systems coexist (`.ts` under bun, `.js` CJS, `.mjs` ESM) — unifying them is conversion work Decision 10 gates on substantial restructuring; nothing here needs it, so record as noted-not-done. `schema-validator.mjs` in design-pick-from-pool is a 226-line hand-rolled JSON Schema validator subset (no `oneOf`/`anyOf`); Ajv is already used elsewhere in the repo (cast's preflight uses Ajv2020), so replacing it is a Decision-9 candidate (stdlib/equivalent adoption deleting substantial code) — but it changes error-message surfaces and is runtime-behavioral, so my position is: record as a deferred Decision-9 proposal for the operator, do not do it in this leaf (`.claude/skills/design-pick-from-pool/scripts/schema-validator.mjs`).

One genuine doc/code tension for the plan's Doc/Code Tensions section: `verify-ecommerce-coverage.ts` is the only design verifier **not wired into package.json** or `framework:verify` — the skill's prose implies gate coverage that CI does not run. Wiring it is a behavior change to the gate suite (new failure surface), so the fix direction is an operator fork: wire it (one-line package.json change, but Decision 19 says nothing live and gate registrations are frozen per this brief) versus document the gap. Default: document and defer (`.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`).

On the brief's first Decision-Framing question (emission-adjacent templates): I concur with the default — leave untouched. The mockup HTML template and the design-system YAML templates are emitted into deliverables; even comment insertion changes emitted bytes (comments in templates ARE output), so the Decision-12 proof burden buys nothing for cosmetic gains. The only template edit worth its proof is none that I found. State this as a considered-and-rejected line with the byte-emission reasoning.

# Recommended Direction

Adopt the brief's workstreams with this concretization:

1. Workstream A builds the frozen map with the cross-leaf consumers named per token (which dev-build-astro file reads which string), the Tailwind-pin lockstep, and the canonical-data-sources.md row-format tripwire flagged for propagation into leaf 14's plan. Baseline `test:local-business-coverage`, `test:markdown-field-coverage`, `test:canonical-section-coherence`, plus `skills:scan`.
2. Sequence prose small-to-hot: `design-pick-from-pool` and `design-bootstrap-image-slots` (small, self-contained) → `design-create-mockup` libraries (1,800-line design-dna is free prose; version-header hygiene; terminology) → `design-create-design-system` and `design-create-components` SKILL bodies → `design-create-compositions` last (composition-validator.md carries the shared halt codes and numbered gates; every edit there re-runs the coherence verifier).
3. The two stale-reference fact fixes ship inline with evidence lines; the dispatch-block dedup follows the leaf-05 anchor decision (pointerize only if the anchor exists and other skills already use the pointer form).
4. Workstream C: extract the shared verifier helper within design-create-components; Part I pass on the three TS verifiers with runners per change; `.js`/`.mjs` files format-and-comment only with no-conversion justifications; schema-validator Ajv proposal recorded as deferred.
5. Emission templates: untouched, with the considered-and-rejected justification recorded (Decision 12 burden vs zero behavioral gain).

# Risks

- The cross-skill contract strings mean this leaf can break dev-build-astro (leaf 09) without failing any of its *own* runners — the coherence/coverage runners don't exercise dev-build-astro's parsers. Mitigation: the frozen map names the consumer files, and Workstream D greps those consumers' quoted strings against the polished text.
- Gate renumbering in composition-validator.md is the subtle trap: Gates 1–9 look like editable structure but Gate 3 is referenced by number from another leaf's prose. The map freezes gate numbers explicitly.
- The duplicated `## Subroutine Execution Contract` headings interact with the shape scanner; delete-the-duplicate must be scanner-verified per file.
- `design-dna.md`'s version header may be parsed by something (mockup tooling or tests); grep before dropping.
- The canonical-data-sources.md row-format assertion makes this leaf's verifier hostage to leaf 14's edits; if leaf 14 lands first and the coherence runner reddens, the cause is external — the plan should note this diagnosis path to avoid misattributing failures to this leaf's changes.

# Simpler Alternative

Prose-only, libraries-first: polish design-dna and the mockup libraries (the bulk of the line count), skip verifiers and contracts entirely. Cheap and safe, but it leaves the 44-line verifier duplication, the stale references, and the terminology collisions — the highest-density quality debt — untouched, and fails Decision 20. Rejected; the small-to-hot sequencing already banks the safe wins first.

# Checklist

- [ ] Workstream A: 6-skill inventory; frozen-token map with named cross-leaf consumers (dev-build-astro files, Tailwind pin, canonical-data-sources row format); three runners + skills:scan baselined green.
- [ ] Workstream B: descriptions 40–80 words; terminology one-term pass with canonical names frozen; two stale-reference fact fixes flagged inline; dispatch-block dedup per leaf-05 anchor decision; double-heading dedup scanner-verified; design-dna version-header hygiene grep-gated.
- [ ] Workstream C: shared helper extraction in design-create-components with both runners green; Part I pass on TS verifiers; `.js`/`.mjs` format-only with justifications; schema-validator Ajv adoption recorded as deferred Decision-9 proposal; emission templates untouched with recorded justification.
- [ ] Workstream D: three design runners + repo gates green; frozen-token grep-diff empty including consumer-side greps; ecommerce-coverage wiring gap escalated as operator fork (default: document); parity notes complete; deferred findings recorded.

## Rebuttal Addendum

Pending rebuttal against the peer's independent planning position.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of design-* skill folders (2026-07-01); rebuttal pending Codex's independent position.
