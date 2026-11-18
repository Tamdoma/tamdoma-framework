# Implementation report: layer-import-check

Serial-solo run (every plan wave holds one unit); no workers, no worker worktrees.

## Base / head

- Base: `def6a2465a33cdb69451fb8209fbc2a269073b07` (origin/main; refreshes ran, branch already up to date — no move).
- Prior reviewed base `def6a2465a` / head `00e3e8fbaf` (B's review and the rejected merge attempt `e0f55d6e-bba8-40b0-96e4-8b37f99412e9`).
- Handed-off base `def6a2465a` / head `c50833b2c3147308591fa6b0034c2627b4c815af`.
  - `77c1e761f4` test: #647 check 19 follows layered @import edges (tests first, per plan T1)
  - `00e3e8fbaf` fix: #647 check 19 skips sheets reached only through layered @imports
  - `c50833b2c` fix: wire css-layer-imports test into test:sb-arch-selftests (check.fix F1)

## Changed files

- `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` — new; three bun:test cases calling the exported `checkCascadeLayerDiscipline` on `mkdtemp` projects (criteria 1–3).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` — `checkCascadeLayerDiscipline` builds an `@import` edge graph over comment-stripped sheets, BFS from each `@import "tailwindcss"` entry marks files layered only when every reaching path ends in a `layer(...)`/bare-`layer` edge, and the scanner skips layered files. Return shape `{ok, files, message}` unchanged; no other check touched.
- `package.json` — new `test:sb-arch-layer-imports` (`bun test --isolate ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts`), appended to `test:sb-arch-selftests`; wires the new test into `framework:verify:rest-c` coverage (check.fix F1; plan D5 corrected in `plan.md ## Implementation notes`).

## Doc check

- `libraries/tailwind-integration.md` — line 9 already states the layered-import contract; the new reach-aware check does not contradict it. No edit.

## Proof results

- Criteria 1–3: `bun test --isolate ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts`
  on head `00e3e8fbaf` — 3 pass, 0 fail.
  `check css-layer-imports-green: 0 .../check-css-layer-imports-green-1794988399410-837073.log`
  - C1 red proof at planning: `check-css-layer-imports-red2-1794988286729-824369.log` (ok=false on variant.css).
  - C2/C3 red proof at planning: `check-css-layer-imports-red-T23-1794988336174-830586.log` (deliberate breaks, discarded; `css-checks.js` restored to head before the test commit).
- Checks: `akrogon verify` on head `00e3e8fbaf` — green; re-run on head `c50833b2c` — `verify leaf c50833b2c…: green`. All sized seconds.

## check.fix — F1 (merge rejection)

- Recorded failing output: merge run `d2515bc4` `bun run framework:verify` exit 1,
  `unwired: [".claude/skills/dev-build-astro/test/css-layer-imports.test.ts"]`
  (kept log `check-verify-1794989235547-868577.log`); rejected head `00e3e8fbaf`,
  rebase target/base `def6a2465a`.
- Reproducing command (red on rejected head): `AKROGON_BASE=def6a2465a bun test --isolate
  ./.claude/hooks/tests/verify-aliases.test.ts -t 'framework:verify closure preserves fast
  steps, base verify files and base verify names'` — exit 1, same unwired list
  (`check-verify-aliases-red-1794989357312-1291847.log`).
- Repair: plan D5 corrected (plan.md `## Implementation notes`); `test:sb-arch-layer-imports`
  added and joined to `test:sb-arch-selftests`, commit `c50833b2c`.
- Rerun on repaired head: same command — 1 pass (`check-verify-aliases-green-1794989368440-1308433.log`);
  `bun run test:sb-arch-layer-imports` — 3 pass (`check-wired-runner-1794989372877-1316454.log`).
- Proof-command note: criterion proof command unchanged (still the same direct bun
  invocation); the script is the same invocation behind a name — same file, same cases,
  a deliberate break still fails.
- No grant lines used (grants: [], no paid/live launches). No env needed (`env_names: []`).

## Known limitations / unverified

- None. All three done-criteria proven green on the committed head.
- Deliberate simplification: `@import` specifiers not ending in `.css` are not edges (matches the walked set, all `.css`); unreached files stay unlayered, same as head.
