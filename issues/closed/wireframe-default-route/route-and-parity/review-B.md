# Review B: route-and-parity

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` — reviewed head: `5f5346dc9` on `route-and-parity`.

## Verification evidence

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "wireframe-default-route-parity"` — 5 pass, 0 fail (rerun by B).
- `bun run hooks:parity` — 13 pass, 0 fail. `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on `test-audit-backlink-portfolio` outputs_written shapes, unrelated).
- `bun run hooks:selftest` — 1434 pass, 0 fail (B ran after worker).
- Checksums: sha256 of `validate-spec-path.ts`, `validate-handoff-schema.ts`, `validate-handoff-schema.test.ts` all MATCH `checksums.json`.
- Route order grep: `SKILL.md:145-147` = `prep/compute-template-batches`, `finalize/section-traceability`, `finalize/wireframe-merge` (criterion 4).
- No `issues/` files on the branch; no AREA.md in the diff, so no area-path check applies.

## Findings

- N1 (Nit): `prep` route (`[prep/compute-template-batches]`) now fails `subroutine-output-placeholder-unresolved` unless the handoff carries `manifest_path`. No blueprint uses `prep` for `arch-create-wireframe` today (checked all `website` blueprints), and the consumer-keyed declaration is the design's chosen mechanism. Not a defect under current usage.
- N2 (Nit): `handoff as any` casts in the reversed-order test; tests are excluded from `tsconfig.hooks.json`, cosmetic only.
- N3 (Nit): `parityCandidates.length === 0` early return is redundant — `uncovered` would be empty anyway. Harmless.

## Verdict

`nits` — all six done-criteria verified; no Fix-level defect.
