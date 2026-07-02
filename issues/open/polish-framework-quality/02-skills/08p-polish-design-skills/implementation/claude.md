# Position

Claude's independent implementation position for `polish-design-skills`, written from `implementation/plan.md`, the inherited `planning/plan.md`, and a live grounding pass over the six design skill folders, the three coverage runners in `package.json`, and the four verifier sources. The peer consultant file was not read.

The approved planning decision is executable as written, with one precision fix the execution plan must absorb before Workstream C starts. The planning brief says shared-helper extraction "covers all four TS verifiers" — the live tree has only three `.ts` verifiers, all in `design-create-components/scripts/` (`verify-local-business-coverage.ts` 273 lines, `verify-ecommerce-coverage.ts` 415 lines, `verify-markdown-field-coverage.ts` 152 lines); the fourth verifier is `verify-canonical-section-coherence-fixtures.js`, a CommonJS script in a different skill folder that `package.json` runs under `node`, not `bun` (`package.json:32`). The byte-identical helper quartet (`readJson`, `splitMarkdownRow`, `uniqueInOrder`, `assertArrayEquals`) exists only in the local-business and ecommerce verifiers; `verify-markdown-field-coverage.ts` carries a disjoint helper set (`readFixture`, `escapeRegExp`, `componentMarkup`, ...) and none of the quartet (`.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`). Decision 8 dedups verbatim duplication with evidence; it does not authorize rewriting non-duplicated helpers to force lib adoption. So extraction serves exactly two consumers, and markdown-field's disposition is "no shared duplication — conforms-or-justified note, no lib import."

Second execution-relevant fact: the coherence verifier is `node`-run CommonJS (`#!/usr/bin/env node`, `require()`); its format-and-comment polish must preserve the shebang, the module style, and node compatibility — no bun-isms, no ESM conversion (that would be the Decision-10 restructuring planning already ruled out).

# Recommended Direction

Execute in four ordered stages: A (inventory, freeze map, baseline) → C (script polish + extraction) → B (prose polish, small-to-hot) → D (final verification and dispositions). Scripts before prose because the script work has fully deterministic instruments — three wired runners plus one direct ecommerce run — so the parity workflow is proven on mechanical ground first, and every later prose edit lands against freshly-green gates that would immediately expose an accidental contract break.

Stage A — inventory and freeze map (no edits):
- Classify every non-fixture file in the six skill roots (free prose / contract prose / validator source / emission-adjacent template / deterministic generator / data-schema JSON). The pick-from-pool and bootstrap-image-slots folders are script- and data-heavy (`.mjs` + JSON schemas); their JSON data/schema files are contract material, not prose — classify them frozen unless a comment-only defect is found.
- Build the per-token freeze map with named consumers exactly as `planning/plan.md` `## Decision` specifies: `$schema` ids, taxonomy slugs, `consumes_shape` values, `markdownFields`/`requiresImage`/`image` vs `images[]`, halt codes, canonical component names, `county-grouped-cities`, Gate numbers 1–9, the Tailwind CDN pin; consumers under `dev-build-astro/subroutines/phases/`, `dev-build-astro/libraries/tailwind-integration.md`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and the `canonical-data-sources.md` row-format coupling for leaf 14.
- Baseline: `bun run test:local-business-coverage`, `bun run test:markdown-field-coverage`, `bun run test:canonical-section-coherence`, `bun run skills:scan`, plus `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` directly. Capture pass output verbatim as the parity reference.

Stage C — script polish:
- Extract the shared quartet to `design-create-components/scripts/lib/` (one kebab-case module named per the folder's existing convention); import it from `verify-local-business-coverage.ts` and `verify-ecommerce-coverage.ts` only. Diff-verify the extracted lines are byte-identical between both originals before deleting either copy.
- Part I pass on the three TS verifiers: naming, dead code, comment accuracy — with fixture expected values, thrown halt messages, parser markers, and console pass strings byte-stable (grep-diff before/after on every string literal that a fixture or consumer asserts).
- `verify-canonical-section-coherence-fixtures.js`: format-and-comment only, node/CommonJS preserved; special care around line ~122 where it asserts the `canonical-data-sources.md` row format — that assertion string is frozen.
- `.mjs` scripts in pick-from-pool and bootstrap-image-slots: format-and-comment only, each with a one-line no-conversion justification. `schema-validator.mjs` untouched beyond comments (deferred Decision-9 proposal stands).
- Parity after each script edit: the runner (or direct bun run) for that verifier green before moving on.

Stage B — prose polish in planning's small-to-hot order (pick-from-pool → bootstrap-image-slots → mockup libraries → design-system → components → compositions last):
- Per skill: description tune-up (frontmatter otherwise untouched), Part II pass on SKILL.md/subroutines/quickrefs/libraries with all mapped tokens frozen, then the targeted defect fixes planning enumerated — the two stale references (mockup `kit/contracts.md:61`; compositions Step 2.5 → Step 4.5), the dispatch-block dedup with `execution_log_entry` YAML frozen, the duplicate `## Subroutine Execution Contract` heading in compositions and design-system, the "section" one-term-per-concept pass in compositions, and the `design-dna.md` version-header hygiene (grep for parsers of `Version:`/`Last Updated:` before dropping).
- Run `skills:scan` after each skill's SKILL.md/subroutine edits, and the coherence runner after every compositions edit.
- Kit emission templates: zero edits; the considered-and-rejected justification is recorded once in the parity notes.

Stage D — closeout:
- Full gate sweep (three wired runners, `skills:scan`, direct ecommerce run) plus the consumer-side frozen-token grep-diff against dev-build-astro and hook surfaces — empty diff required.
- Per-file disposition table covering every non-fixture file: edited-with-parity-note, or conforms, or justified-skip.
- Deferred findings recorded verbatim from planning: ecommerce gate wiring (operator fork, default document), Ajv proposal, module-system unification.
- Index-row updates in `.claude/docs/reference-index.md` only where a skill's purpose line actually changed.

# Risks

- Highest-blast-radius surface: `design-create-components/kit/contracts.md` — parsed by `verify-local-business-coverage.ts` (marker + table) and cited by dev-build-astro. Mitigation: edit it late in Stage B, re-run both coverage runners immediately, and grep-diff every frozen sentence.
- The coherence verifier asserts an out-of-leaf file's row format; if leaf 14 lands mid-implementation and the runner reddens, the failure is external. Mitigation: the Stage A baseline capture makes before/after attribution mechanical.
- Extraction subtlety: the quartet copies could have drifted by a character (whitespace, generic constraints). Mitigation: byte-diff the two copies first; if not identical, extraction covers only the identical members and the divergent one is recorded as a finding, not silently normalized.
- `skills:scan` shape expectations could constrain the duplicate-heading dedup. Mitigation: run the scanner per file immediately after each heading edit, per planning's scanner-verified condition.
- Prose dedup near the dispatch block risks touching the frozen `execution_log_entry` YAML. Mitigation: freeze-map grep runs after every SKILL.md edit, not only at closeout.

# Simpler Alternative

Skip the helper extraction and ship prose-only polish with format-level script cleanup. This drops the only structural change, shrinks the diff, and still turns every gate green — but it leaves the leaf's clearest Decision-8 violation (the byte-identical helper block in two files in one folder) documented rather than fixed, against a planning decision that already settled extraction with a parity protocol. Not recommended; the extraction is small, single-folder, and fully instrumented.

# Checklist

Stage A:
- [ ] Per-file classification table for all six skill roots (non-fixture), including pick-from-pool/bootstrap data+schema JSON classified as frozen contract material.
- [ ] Per-token freeze map with named out-of-leaf consumer paths.
- [ ] Re-anchor inherited line-number citations (mockup contracts.md:61, compositions SKILL.md:270, coherence verifier :122) against live files.
- [ ] Baseline: three wired runners + `skills:scan` + direct ecommerce run, outputs captured.

Stage C:
- [ ] Byte-diff the helper quartet between `verify-local-business-coverage.ts` and `verify-ecommerce-coverage.ts`.
- [ ] Extract to `design-create-components/scripts/lib/`; two consumers import it; markdown-field left alone with disposition note.
- [ ] Part I pass on three TS verifiers; string-literal grep-diff clean.
- [ ] Coherence `.js`: format/comment only, node-run parity green.
- [ ] `.mjs` scripts: format/comment only + no-conversion justifications; `schema-validator.mjs` logic untouched.
- [ ] Per-edit parity runs green.

Stage B:
- [ ] Six description tune-ups; frontmatter otherwise byte-identical.
- [ ] Part II prose passes in small-to-hot order with freeze-map greps after each skill.
- [ ] Stale-reference fixes (2), dispatch dedup (YAML frozen), duplicate-heading dedup (scanner-verified), "section" terminology pass, design-dna version-header hygiene (grep-gated).
- [ ] Emission templates untouched; justification recorded.

Stage D:
- [ ] Full gate sweep green; consumer-side frozen-token grep-diff empty.
- [ ] Complete conforms-or-justified disposition table.
- [ ] Deferred findings + leaf-14 coupling flag recorded.
- [ ] Index-row updates where purposes changed.

## Rebuttal Addendum

Response to Codex's independent implementation position. The two positions converge on the execution skeleton — inventory/freeze/baseline first, helper extraction confined to `design-create-components/scripts/lib/`, prose in small-to-hot order, per-file disposition table, templates untouched, deferred findings recorded not implemented. Three points of substance:

**Adopted from Codex.** (1) The stale-status correction: `implementation/plan.md:4` still reads "awaiting implementation planning (I-draft has not begun)" while the lifecycle state is `I-draft` — my position did not flag this; synthesis must replace the scaffold status with the execution brief, as Codex's checklist item 1 says (`issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/implementation/plan.md`). (2) The inner-loop gate posture: reserve `framework:verify` for final confidence and name focused gates per touched surface — this matches my per-edit parity runs and should be stated explicitly in the execution brief (`package.json`). (3) Codex's concrete verification greps (`SKILL.md:[0-9]`, `Step 2.5`, `Version:`, `Last Updated:`) are better-specified than my generic "grep-gated" items; carry them into the plan verbatim.

**Correction Codex should absorb.** Codex's extraction lane says "do not generalize beyond the four component verifier scripts" and "re-run all four component verifier scripts after helper extraction" — the components scripts folder contains exactly three verifier scripts (`verify-local-business-coverage.ts`, `verify-ecommerce-coverage.ts`, `verify-markdown-field-coverage.ts`); the fourth verifier lives in `design-create-compositions/scripts/` and is untouched by the extraction (`.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`). More materially, the shared helper quartet (`readJson`, `splitMarkdownRow`, `uniqueInOrder`, `assertArrayEquals`) exists only in the local-business and ecommerce copies; markdown-field carries a disjoint helper set and must not be rewritten to consume the lib — its disposition is "no shared duplication, no import." Codex's own step-3 wording ("used by the local-business and ecommerce verifiers") already implies this two-consumer scope; the "four scripts" phrasing elsewhere is the planning brief's imprecision echoed and should not survive into the execution contract.

**Supplement Codex omitted.** The coherence verifier is run by `node`, not `bun` (`package.json:32`), and is CommonJS with a `#!/usr/bin/env node` shebang — its format-and-comment polish carries an explicit preservation constraint: no ESM conversion, no bun-only APIs, shebang and `require()` style intact (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`). This belongs in the execution brief's regression checklist.

No live fork remains between the positions; the differences are the verifier-count precision fix, the node-runtime constraint, and mutual adoptions. Both positions are synthesis-compatible.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Independent implementation position written from implementation/plan.md, inherited planning/plan.md, and a live grounding pass over the six skill folders, package.json runners, and the four verifier sources; peer file not read (2026-07-02).
- Rebuttal addendum written against Codex's independent implementation position; adopted stale-status fix, focused-gate posture, and verification greps; corrected the four-verifier miscount to a two-consumer extraction scope; added the node/CommonJS preservation constraint (2026-07-02).
