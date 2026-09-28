# Plan: unit-spec-yaml (synthesis, debate off)

Direct synthesis from brief, design, and live surface. No positions or rebuttals exist (`debate: no` in state.yaml); nothing to integrate.

## Read-first

1. `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — `readUnitSpec` (~49-61), unreadable block site (~124-129).
2. `.claude/hooks/infrastructure/frontmatter-utils.ts` — shared `parseYamlObject` (bare-YAML parse, throws on non-object).
3. `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — precedent: bare-YAML parse via `parseYamlObject` with fail-closed block.
4. `.claude/hooks/tests/context-embed.test.ts` — current `.md`-frontmatter fixtures to convert.
5. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Step 3 spec template (fixture source), Step 5 `[spec_output_path]/[unit_id].yaml` (bare-YAML proof).
6. `.claude/skills/write-content/SKILL.md` (~line 47) — `brand_voice_path` with `embed_as: inputs.voice`.
7. `.claude/hooks/AREA.md` — commands; `learnings/LESSONS.md` — 2026-09-26 surgical checksum, 2026-09-13 `bun test ./` prefix, 2026-09-28 quoted-grep rerun verbatim.

## Decisions

- D1: `readUnitSpec` parses the whole file as one bare YAML document via shared `parseYamlObject`. No extension switch: every spec path takes the same path, so `.yaml`/`.yml` trivially satisfy C1 and anything unparseable fails closed through the existing block.
- D2: The `extractFrontmatter`/`isFrontmatterError` branch and imports are removed from `context-embed.ts` unless the implementer's producer grep names a real fenced emitter. Known producers emit bare `[unit_id].yaml` (`extract-unit-specs.md` Step 5, `_shared/subroutines/prep/unit-spec-generation.md` Step 3); `write-content/kit/contracts.md:331` "unit spec frontmatter" is loose wording for spec fields, not fenced output — verify, do not churn docs.
- D3: No new block code. Malformed YAML throws inside `parseYamlObject`, is caught, returns null, and fires the existing `context-embed-spec-unreadable` block. That code is the "named error" for malformed and the unchanged code for missing.
- D4: Test fixtures are bare `.yaml` copied from the prep Step 3 shape (`unit_id`, `unit_type`, populated `inputs.voice`, `source`, `status`), not hand-shaped minimal maps. Existing `.md` fixtures convert to `.yaml`; the rooted-repo-path case stays, on a `.yaml` path.
- D5: `checksums.json` gets surgical entry updates via the exported `generateChecksum` for touched files only, as the last write before final verification.

## Needed interfaces (all existing, none new)

- `readUnitSpec(specPath: string): Record<string, unknown> | null` — `context-embed.ts`; rewrite body only.
- `parseYamlObject(content: string): Record<string, unknown>` — `frontmatter-utils.ts`; throws on non-YAML/non-object; shared with `manifest-enforcement`.
- `resolveRulePath(inputPath: string): string` — `rule-path.ts`; unchanged.
- `rule.run(invocation, ctx): RuleResult` — unchanged except via `readUnitSpec`; blocks `context-embed-spec-unreadable`, notices `context-embed-validated`.
- `getNestedValue(obj, dotPath)` — unchanged embed check.

## Acceptance criteria (implementation derives tests from these)

- AC1 (C1): A `units/*` dispatch whose `unit_spec_path` is bare `.yaml` with `inputs.voice` populated passes with `context-embed-validated` and zero blocks. Report names the producer-grep command (re-run verbatim) and its result; `context-embed.ts` contains no `extractFrontmatter` reference unless a producer is named.
- AC2 (C2): Malformed YAML spec blocks with `context-embed-spec-unreadable`; missing spec file blocks with `context-embed-spec-unreadable`; embed check itself unchanged (`inputs.voice` null still fires `context-not-embedded`). Passing-case spec mirrors the prep Step 3 contract shape.
- AC3 (C3): Targeted hook test exits 0; report records the command and exit code.
- AC4 (C4): `bun run hooks:parity && bun run contracts:verify` exits 0; `bun run hooks:typecheck` exits 0 for the touched TS.

## Ordered checklist

- A1. Rewrite `readUnitSpec` in `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` per D1-D3. Run the producer grep first; record the result for the report. (AC1, AC2)
- A2. Convert `.claude/hooks/tests/context-embed.test.ts` fixtures to bare `.yaml` per D4; add malformed-YAML and missing-file cases asserting `context-embed-spec-unreadable`; keep the rooted-path case on `.yaml`. (AC2, AC3)
- A3. Surgical `checksums.json` update per D5, after all hook-tree writes. (AC4)
- A4. Report: producer-grep command plus result, verification commands plus exit codes. (AC1, AC3)
- Ordering: only A3 is ordered (strictly last). A1/A2 in any order.
- No agent or human doc is affected.

## Concrete verification (from repo root)

1. `bun test --isolate ./.claude/hooks/tests/context-embed.test.ts` — keep the `./` prefix (bare path runs zero tests green). Expect exit 0.
2. `bun run hooks:typecheck` — expect exit 0.
3. `bun run hooks:parity && bun run contracts:verify` — expect exit 0.
4. Producer grep, re-run verbatim before quoting in the report:
   - `grep -rn "frontmatter" .claude/skills/write-content/subroutines/prep/ .claude/skills/_shared/subroutines/prep/`
   - `grep -rlnF "[unit_id].yaml" .claude/skills/_shared .claude/skills/write-content` then read each hit's write step for fenced versus bare emission.

## Open limitation

- The unreadable block does not distinguish a missing file from malformed YAML; both report `context-embed-spec-unreadable` with the path. Preserved by D3; finer diagnostics are out of scope.

## Concrete scenario (verification anchor)

`units/service-page` dispatch, handoff inputs `{unit_spec_path: bare YAML per Step 3 with inputs.voice populated, brand_voice_path: present}` → no blocks plus `context-embed-validated`. Same dispatch with `inputs.voice` null → `context-not-embedded` still fires. Malformed YAML → unreadable. Missing file → unreadable.

## Credentials

None named by brief or design; no env check required.
