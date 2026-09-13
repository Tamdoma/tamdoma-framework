# Review B: browser-tests

Base: 28912c0b5667bacf608c9508f457f84ac468c775
Reviewed head: 8ed2f7138 (commits dbc50cc29 plan, ab8808174 fold, 8ed2f7138 artifact cleanup)

## Verdict: nits

## Verification evidence

- `bun run hooks:selftest`: 1469 pass / 0 fail across 110 files (run by B during implement).
- `bun run hooks:parity`: 35/0. `bun run contracts:verify`: ok. `bun run hooks:verify`: exit 0 on regenerated checksums.
- Owner files present, exactly one per module: `browser-policy` (6), `path-security` (8), `recipe-validator` (11), `override-validator` (8), `run-manifest-validator` (7), `pack-registry` (62); `default-browser-policy` (7), `browser-default-chain` (3), `browser-core-install` (5) unchanged owners. All 8 folded input names absent.
- No edited file imports `harness/` beyond preload, calls `process.exit`/`process.chdir`, or spawns a hook with checkout cwd (grep clean).
- `checksums.json` diff is regeneration only (timestamp, ordering, renamed/deleted entries); no AREA.md in diff.
- Leaf log mapping table recorded verbatim in `implementation/brief.md` (criterion 2).

## Findings

- **N1 (Nit)** — `recipe-validator.test.ts` now holds two semantically identical cases: "collision helper fails when recipe id matches a registered pack id" (pre-existing) and "duplicate recipe pack id fails with the stable error code" (folded from `recipe-pack-id-collision.test.ts`). Same function, same assertion, different literal id. Harmless duplication; the fold preserved it verbatim per the no-case-lost criterion.
- **N2 (Nit)** — `override-validator.test.ts` likewise: the `checkOverrideRefIntegrity` assertion inside "override referencing an unregistered pack fails" (line ~87) and the folded "unresolved override target fails with the stable error code" (line ~108) assert the same outcome. Same reasoning as N1.
- **N3 (Nit)** — `pack-registry.test.ts` round-trip still writes a fixture pack under the checkout's `.claude/browser-packs/`; preserved verbatim and recorded as the plan's open limitation.

## Notes

- `browser-path-policy*.test.ts` and `browser-packs-phase-field.test.ts` correctly untouched (sibling-leaf inputs).
- Shared-owner fold for `browser-policy`/`path-security`/`pack-registry` deferred to merge per plan D3 — verified no sibling owner files exist on this branch yet.
- `pack-registry.test.ts` case count is 62, not 63: the input's 63rd `test(` grep hit was `SECRET_ENV_NAME_PATTERN.test(...)`, a regex call. No case lost.
