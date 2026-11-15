# Brief U4: satellite content/network types

## 1. Goal

Plan decisions D7, D8, D9, D10, D16, D20. Clear all 8 program errors in the satellite scripts: `arch-plan-satellite-network/scripts/network-plan.ts` (3), `write-satellite-content/scripts/dilutor-opener.ts` (1), `write-satellite-content/scripts/predeploy-dilutor-swap.ts` (3), `write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (1). Consumer guard: `write-satellite-content/scripts/rebalance-dilutors.ts` must stay clean (it reads `ctx.config.sites`).

## 2. Acceptance criteria

1. Under the scratch config in §7, no error in the four owned files and none in `rebalance-dilutors.ts`.
2. `SwapContext.config` carries the `dilutor_count_range` intersection, expressed via one boundary cast in `loadSwapContext`.
3. Fixture `input_hashes` holds `chrome`/`chrome_plan`/`design` keys.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`UpdateCycle`, `CycleSite`, `CycleIdea` at 15–31, 81)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`NetworkLedger` index signature ~90, `SatelliteNetworkConfig` ~112, `readSatelliteConfig` ~327)
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` lines ~114–124 (existing `dilutor_count_range` boundary cast — copy this idiom)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` lines 179 (`halt` — already a function), 598, 625 (sibling cast idiom), 1112, 1169, 1242 (`refuse`), 1271
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` lines 60–110 (`SwapContext`, `loadSwapContext`)
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` lines 320–337
- `.claude/skills/_shared/libraries/build-record.ts` lines 42–57 (`BuildInputHashes`), `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` lines 192–211

## 4. Change list and interfaces

- `network-plan.ts`:
  - D7: line ~1112 `(initialLedger.update_cycles ?? []).length` → `((initialLedger.update_cycles as UpdateCycle[] | null | undefined) ?? []).length`; line ~1169 `cycles: initialLedger.update_cycles ?? []` → `cycles: (initialLedger.update_cycles as UpdateCycle[] | null | undefined) ?? []` (matches the 598/625 idiom).
  - D8: convert the block-local `const refuse = (siteId: string, detail: string): never => {` (~line 1242) to `function refuse(siteId: string, detail: string): never {` (a const-arrow `never` call does not terminate control flow; a `function` declaration does). This narrows `usedPersonaId` at 1271, clearing the TS2345 on `identityBindingHash`.
- `predeploy-dilutor-swap.ts`:
  - D9: line ~324 — change the anonymous inline cast `as { sites: { site_id: string; state: string; ideas: { idea: UpdateIdea; outcome: { status: string } }[] }[] } | null | undefined` to `as UpdateCycle[] | null | undefined` (same `UpdateCycle` the file already imports/uses at 223/234). `CycleSite` then supplies `flatMap` element types; `entry.ideas` (`CycleIdea[]`) satisfies `uniqueIdeaId`'s `{idea:{idea_id:string}}[]`.
- `dilutor-opener.ts`:
  - D10: `SwapContext.config` type becomes `SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } }`; in `loadSwapContext` write `const config = (await readSatelliteConfig(networkId)) as SatelliteNetworkConfig & { dilutor_count_range: { min: number; max: number } };` (the config schema requires the key and `readSatelliteConfig` validates it — boundary cast, same as dilutor-fit.ts).
- `regenerate-fixture.ts`:
  - D16: add `chrome: "", chrome_plan: "", design: ""` to the `input_hashes` object (alphabetical/nearby placement consistent with file style — put them after `variant_assignment` or per local ordering). `BuildInputHashes` requires all three; the fixture's absent-input convention is `""`.
- D20: grep the final error list for `rebalance-dilutors.ts` and any consumer of `SwapContext` — must be clean.

## 5. Do-not, reasons and exceptions

- Ban list: no `@ts-*`, `as unknown as`, non-null `!`, `any`. Plain `as` casts named above are the plan's.
- Do not add a `dilutor_count_range` field to `SatelliteNetworkConfig` or change the schema — the intersection stays at the boundary (design).
- Do not change `update-cycle.ts`, `satellite-ledger.ts`, or `site-draws.ts`.
- No runtime behavior changes beyond D16's fixture keys (recorded fixture-data change).
- Write/edit no test. Mismatch if `CycleSite` doesn't satisfy a consumer or an unexpected error appears — return error + trace; exception is a revised brief.
- Restating: return a mismatch with evidence rather than changing scope.

## 6. Ordered steps

1. Write `tsconfig.plan-scratch.json` per §7; baseline grep.
2. Edits per §4 in each file.
3. Re-run; confirm owned files and consumers clean.
4. Delete scratch file. Commit: `git commit -am "U4: update_cycles casts, refuse decl, SwapContext config range, fixture hash keys"`.

Advisory: 4 files, under 20 turns.

## 7. Commands

Scratch config `tsconfig.plan-scratch.json`:

```json
{ "extends": "./tsconfig.base.json", "compilerOptions": { "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler", "forceConsistentCasingInFileNames": true, "isolatedModules": true, "allowJs": true, "allowImportingTsExtensions": true, "types": ["bun"] }, "include": [".claude/skills/**/*.ts", ".claude/shared/**/*.ts"], "exclude": ["node_modules", ".claude/**/*.test.ts", ".claude/**/test/**", ".claude/**/tests/**", ".claude/**/fixtures/**", ".claude/skills/dev-build-astro/kit/**"] }
```

- Baseline: `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E 'network-plan|dilutor-opener|predeploy-dilutor-swap|regenerate-fixture' | wc -l` → expect 8.
- Proof: `akrogon run-check --name u4-verify -- sh -c 'node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -E "network-plan|dilutor-opener|predeploy-dilutor-swap|regenerate-fixture|rebalance-dilutors"; test $? -eq 1'` → exits 0, empty grep.
- Report `node_modules/.bin/tsc --noEmit -p tsconfig.plan-scratch.json 2>&1 | grep -c 'error TS'` (≤68; flag any new site).

## 8. Done-when, evidence and report

Files clean, commit landed. Report commit ID, counts, run-check line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
