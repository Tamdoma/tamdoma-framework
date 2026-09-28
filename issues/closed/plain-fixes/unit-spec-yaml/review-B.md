# Review-B: unit-spec-yaml

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Reviewed head: `4c1646e4b`
Verdict: `ready`

Blind initial review; peer review not read. No debate artifacts exist (`debate: no`), as expected.

## Scope reviewed

Four files, base to head: `context-embed.ts` (rule), `context-embed.test.ts`, `rule-pipeline-order.test.ts`, `checksums.json`. No `AREA.md` in the diff, so no path-existence listing applies.

## Findings

None. No Fix, no Nit.

## Verification evidence

- Plan decisions honored: D1 whole-file `parseYamlObject` with no extension switch (7-line rule diff, body only); D2 `extractFrontmatter` import and branch removed; D3 no new block code (malformed and missing share the existing `context-embed-spec-unreadable` site); D4 bare-`.yaml` fixtures from the prep Step 3 shape with the rooted-path case kept on `.yaml`; D5 surgical checksums as the last write.
- Criterion 1: reproduced the producer grep verbatim at head — same hits as the report (`extract-unit-specs.md:165` reads input wireframes only; `[unit_id].yaml` producers emit bare YAML; `SKILL.md` is an index reference). No fenced emitter exists, so removal was correct. `grep extractFrontmatter` on the rule returns no matches.
- Criterion 2: malformed-YAML, missing-file, and voice-null cases assert the specified codes; the passing case mirrors the Step 3 contract shape (`unit_id`, `unit_type`, `output_relpath`, `route`, `inputs.seo/business/voice`, `source`, `status`). Tests run the real rule in-process with no mocks of the unit under test and no wording assertions. Red-before evidence is pasted for both waves (bare-YAML blocked pre-fix; pipeline-order failed pre-fix).
- Criteria 3-4: report records commands with exit codes at the reviewed head — selftest 1880 pass / 0 fail, parity 17/0, contracts ok, typecheck 0. Head unchanged since; no rerun needed.
- Checksums: recomputed every live entry with the exported `generateChecksum` — exactly the 3 touched entries differ from base and all committed hashes match.
- No sibling caller left broken: `context-embed.ts` is the only `unit_spec_path` reader under `.claude/hooks/infrastructure/`. Old fenced specs now fail closed through the same unreadable block (multi-doc `---` throws in `yaml.load`), which is the intended D2 outcome.
- Docs: no doc page describes `readUnitSpec`'s parse path (zero hits for the rule and block codes across `.claude/skills`, `.claude/docs`, `docs`). `write-content/SKILL.md:47` ("Hook checks unit spec has this field populated") remains accurate and `kit/contracts.md:331` concerns writer emission, not rule parsing — no documented behavior changed.
- Each test writes its own fixture before running, so shared `TEST_ROOT` reuse cannot leak state between cases.
