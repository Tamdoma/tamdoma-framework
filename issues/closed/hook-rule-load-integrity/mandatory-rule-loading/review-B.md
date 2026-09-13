# Review B: mandatory-rule-loading

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: b3954f348 (`mandatory-rule-loading: fail closed on rule load failures`)

## Findings

None.

## Verification

- Diff inspected: `engine.ts` `loadRules(rulesDir?)` resolves param → `TAMDOMA_RULES_DIR` → shipped dir; throws on missing dir, per-file load error (file + cause), unregistered id (file + id), missing `run` (file + id), duplicate id, and missing registered ids. Matches plan D1–D7; no other signatures changed.
- All three `runEnforcement` call sites (`pretool-skill.ts`, `pretool-web-surface.ts`, `pretool-bash-astro-init.ts`) wrap it in try/catch → `exitBlock`, so a load throw becomes a clean block naming the file. No unhandled-throw path.
- Tests vs criteria: each done-criterion 1–3 has a dedicated negative test asserting file name and id/cause; criterion 4 covered by existing tests; criterion 5 covered by a real `runCliHook` spawn asserting exit 2 and `broken-rule.ts` on stderr — discriminating, since the red run showed a different block (`handoff-missing`) when the env seam was absent.
- Fixture completions in `pretool-skill.test.ts`/`pretool-web-surface.test.ts` verified necessary: `integration-write-non-canonical.ts` reads `lens-connector-handoff.schema.json` and `operator-invariants.ts` reads `operator-invariant.schema.yaml` at module load via repo-root resolution; both files now copied into the temp roots. Fixture-only changes, no assertion edits.
- Checks rerun by B: `bun run hooks:selftest` 1323 pass / 0 fail; `bun run hooks:typecheck` exit 0; `bun run hooks:parity` 13 pass / 0 fail; `bun run contracts:verify` ok (pre-existing warnings only).
- No `AREA.md` in the diff; area check not applicable.

## Verdict

ready
