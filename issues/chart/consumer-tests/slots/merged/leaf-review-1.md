# Leaf review 1: consumer-tests (release-drops-tests)

Skipped batch, one consultant return: seat B, address t67f, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T08-54-14-116Z_bde0b193-ccef-452e-9d9f-6081780b0408.jsonl, returned 2026-12-13T08:58Z. The exchange receipt read `unknown` because the restart was interrupted by the old seat's exit notice; the new seat had started with the brief, and A collected its report by hand.

- F1 (B): shipped `record-design-step.ts` and three `record-*` scripts import files in `consumer-exclusions.ts` RELS; harness importers not the whole set. Fixed: design names all six importers and the rule (move the needed helper to a shipped module, or drop a framework-only importer with its instructions).
- F2 (B): adding `.claude/hooks/tests` and skill `test/` folders to the shared list breaks both archive builders, their kept tests and the replay preload. Fixed: release-only drops go in `RELEASE_DROPS`; `consumer-exclusions.ts` and both builders stay unchanged (design, criterion 1, What).
- F3 (B): `release-strip.fixtures.ts` copies only the builder, so an import fails. Fixed: the fixture stages `consumer-exclusions.ts` beside the builder, named as an owned surface.
- F4 (B): the content rule leaves `test:e2e:satellite-live-replay` and `test:analytics-apply-gate`. Fixed: criterion 3 names the removed keys literally, every `test:*`, `check:*` and `replay:*` key included.
- F5 (B): `check:verify-wiring` and `framework:rerun` need removed inputs the command does not show. Fixed: both are in criterion 3's removed set (`check:*`, `framework:rerun`).
- F6 (B): criteria 3 and 5 would flag `bun run build` for a client site and `.spec` runtime paths. Fixed: criterion 3 checks `bun` file arguments and script calls, criterion 5 checks only scripts this leaf removes; design names both examples as staying.
- F7 (B): `meta-create-blueprint` lines 308 and 430 still require the coverage matrix. Fixed: design removes all three instructions and keeps the scanner's existence and scope checks.
