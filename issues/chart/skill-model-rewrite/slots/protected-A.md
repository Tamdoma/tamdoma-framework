# Slot A: K3 protected text (blind)

Read 2026-10-05 at main `852bf22ef`. Paths under `.claude/`.

## 1. Inventory (partial, A)

- P1 Code reads cell wording, not only markers. `skills/test-content-quality/scripts/render-ready-core.ts:56-77` finds `**Classification rules:**` in arch-create-ia `SKILL.md`, then derives slugs from the condition cell text: a parenthesised list, or the cell minus a trailing "page"/"pages"/"Homepage". Rewording "About page" to "About" drops `about` from the set with no error. Marker missing returns an empty set (`:58`). Two silent failures in one function.
- P2 Prose-anchored tests: 7 test files run `.replace` on text read from skill paths (`hooks/tests/registry-path-normalization.test.ts`, `analytics-config-contracts.test.ts`, `validate-handoff-schema.test.ts`, `skills/test-verify/test/spec-contracts.test.ts`, three in `skills/write-satellite-content/test/`). Not every one is a mutation test. `spec-contracts.test.ts:40-46` is: if its sentence is reworded, `.replace` matches nothing and the test passes untested.
- P3 Heading parsers: `hooks/infrastructure/pack-registry.ts:313` (`## Canonical Operations`), `skills/dev-build-astro/scripts/extract-template-family.ts:190-196` (H2/H3).
- P4 Hash pins: `write-satellite-publish-cadence/test/run-fixture.ts:66-67`. Scanner literals: `workflow/skill-shape-contract.md:35-41` via `hooks/scripts/scan-skill-shape.ts`.
- P5 A plain grep finds about 100+ code files that open skill markdown, mostly fixtures. Finding real readers by grep alone over-counts. A full inventory needs a script pass plus reading.

## 2-3. Building and enforcing

- O1 Register only: list every protected span per skill, check it after the rewrite.
- O2 Make readers loud first, then a small register. A code leaf before any rewrite changes every silent reader to fail when its anchor or expected shape is missing (parser throws on missing marker or on fewer rows than the before commit, mutation tests assert their anchor exists before replacing). After that, "passes all existing tests" catches parsed-text breaks by itself. The register then holds only what no code checks: client-facing text (scope 3a), hash-pinned prompts, scanner literals.
- Recommended O2. It removes the class (silent breaks) instead of listing its members. A register of every parsed span would be large, built by judgement, and still miss readers like P1 that depend on cell wording.
- Register entry: the exact text block, the reason (client text, hash, scanner, parsed), the reader. Built by script where a reader names a marker, by the scan agent for client text, checked by the auditor (scope 3a).
- Enforcement by content, not line numbers: every register block must appear byte-identical in the rewritten skill, the same number of times. Moving it is allowed. One script, exit code.
- Pitfall: O2 changes code before the rewrite, which is outside "rewrite commits touch no code". Removed: it is its own leaf with its own failing tests first, like the K4 verifier leaf.
- Pitfall: a reader that depends on cell wording (P1) still breaks silently on a reword even when loud on a missing marker. Removed: the loud check compares the parsed result count and values with the before commit (as the IA checker already does, conservation-proof "judge cannot move"), and every markdown table a script reads is frozen in the register.

## 4. Silent parser

- Recommended: fix in the readers leaf (O2). Same rule for any other reader the inventory finds returning empty, default or null when its anchor is missing.

## 5. Prose-anchored tests

- Recommended: change each mutation test to assert its anchor is present before it mutates (one line each), in the readers leaf. Then a reworded anchor fails the test, and the fix is either keep the sentence or update the anchor in a fix commit under the K4 red-green proof.

## 6. Missed

- M1 Order: the readers leaf must land before the pilot's base commit, or the pilot's "all tests pass" proves less than it claims.
- M2 The probe passed every test with 36 losses (conservation-proof T1). Loud readers would not have caught most of those (they were prose). The 4a audit stays the main proof. Loud readers only close the parsed-text gap.
