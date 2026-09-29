# Review-B: renderer-release-1-0-1

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Reviewed head: `041b07d3b196c95a95d59f6e9ab7233aed1a15d8` (lane clean, no `issues/` files on branch)
- Blind review; peer review not read.

## Verdict: nits

Fixes: none. Nits: N1 (non-blocking).

## Verification evidence (re-run at head)

- Pin: `git diff --exit-code -- renderers/1.0.0 1.0.0.json` → exit 0.
- `bun run test:render-satellite` → 32 pass, 0 fail, 4 files.
- Bundle carries the fix: 1.0.1 `render.js` holds `paragraph_open = (tokens, idx) => tokens[idx].hidden ? "" : '<p class="text-role-body">'`; 1.0.0 holds the pre-fix `() => '<p class="text-role-body">'`.
- `1.0.1.json`: version 1.0.1, bun 1.4.2, sites 1-4.
- Sweeps: no `renderers/1.0.0` path ref outside the frozen dir except the new test's accurate comment; `RENDERER_VERSION` consumers (freeze, run-sites log) read the constant; `record-expectations.ts` scenarios stay `1.0.0→0.9.0`; variant spots match D5/D6; no `AREA.md` in diff; blueprint/workflow and other skills assert no renderer-current version (cast/audit/fixture pins are sample data with zero diff overlap).
- Docs opened: `SKILL.md`, `kit/quickref.md`, `run.md` name only skill/subroutine versions and unchanged halt codes. No documented behavior changed.
- Report's remaining commands accepted without re-run (same head, fresh evidence, no code change since): colour, fixture-network, audit suite (exit 0, 116 PASS, inventory checks pass), both typechecks, both scans, touched-files lint exit 0.

## Criteria

- AC1: two one-line bumps plus script-generated `renderers/1.0.1/` (11 closure files verified on lane) and `1.0.1.json`. Holds.
- AC2: new test spawns the frozen bundle and asserts no `<p` in `<li>` plus balanced counts; temp 1.0.0 run failed with the live-run-13 bytes. Real behavior proof, no mocks, no vanity grep. Holds.
- AC3: pin check exit 0; old-pin and removed-module scenarios pass. Holds.
- AC4: fresh-record `1.0.1` assertion in the full test; upgrade/migrate assertions moved; recorded-pin paths intact. Holds (suite green).
- AC5: diff hunks are only intended literals plus the D8 assertion and one inventory entry; stay-list untouched. Holds.
- AC6: all listed commands pass except two pre-existing legs reviewed below. Holds under the red-baseline precedent.
- Design exclusions hold: no 1.0.0 edit, no renderer source change beyond the version constant, no live-replay change, no paid API.

## Pre-existing failures (reviewed, not Fixes)

1. `verifyVersion(1.0.0)` input drift: base run before any edit failed with identical `got` hashes (`52700b96…`/`31a2c444…`, tokens match); the check reads zero diff files. Fixing it requires re-pinning 1.0.0, forbidden by Q43. Same failure merged under render-tight-lists.
2. `framework:verify` lint leg: 10 biome errors confined to untouched `hooks/infrastructure` files with untouched `biome.json`; touched files lint-clean. Same failure recorded by render-tight-lists. Outside locked scope.

## Nits

- N1: `test/render-frozen-tight-list.test.ts` is type-clean (standalone strict `tsc` exit 0, re-verified) but not enumerated in the `skills:typecheck` package.json file list alongside its sibling test files. Reason: keeps the all-skill-tests-typechecked invariant so the next edit to the file is covered. Non-blocking; a one-line follow-up.
