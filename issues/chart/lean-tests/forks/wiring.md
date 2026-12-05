# Test wiring

## Question

1. Order. (a, rec) a small `verify-aliases` unlock first, the cut leaves next (each removes its own script lines), one collapse leaf last. (b) collapse first, then the cuts. (c) no collapse: the cuts only delete script lines and the lanes stay.
2. Custom runners (126 of 208 verify commands). (a, rec) not rewritten; each area leaf judges its own runners with the cut-rule reason codes; survivors run as one list. (b) survivors converted to `bun test`.
3. `verify-aliases.test.ts` (1,260 lines). (a, rec) replaced in the collapse leaf by a short wiring check (every tracked test file in exactly one root, serial list or on-demand list; each root ran more than zero tests), staged-runner behavior cases kept. (b) kept and trimmed.

Settled by facts, not asked: `issues/config.yaml` keys unchanged; leaves keep running `cheap`; kept names `framework:verify`, `:cheap`, `:core` (called by `framework:verify`, named in 5 docs), `framework:rerun`, `hooks:typecheck`, `hooks:selftest`, `hooks:verify`; `release-build.ts` and `rerun-named-failures.ts` change with the collapse.

### Carries

Signposts Taken and corrections (forks/signposts.md): 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests, deterministic tests only for objective things, kept to a minimum); 8a carries. Split 3a: renderer versions out of verify, renderers and pins stay. Twelfth message: digital twins "only when needed so tokens aren't wasted for non-important things". Map: slots/map-merged.md with "After rebuttals".

## Findings

- B and C agree (slots/last-B.md, slots/last-C.md): order is a small unlock first (narrow the `verify-aliases.test.ts` pins so the renderer sweep can leave), the cut leaves next (each removes its own script lines), one collapse leaf last. After it: `framework:verify:cheap` holds the objective checks (types, lint, scans, secret validators, the size check, no `run-*-proof.ts`, a small wiring check); `framework:verify` runs cheap, `bun test` over a few folder roots, one serial group for browser, server and build tests, the surviving custom runners as one list, and the path-triggered renderer sweep (fail closed). `verify-aliases.test.ts` (1,260 lines) is replaced by a short wiring check: every tracked test file sits in exactly one root, serial list or on-demand list, and each root ran more than zero tests; the staged-runner behavior cases stay. Surviving custom runners are not rewritten. `issues/config.yaml` keys unchanged; leaves keep running cheap. Kept names: `framework:verify`, `:cheap`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest`, `hooks:verify` (C also keeps `:core`). `release-build.ts` (strips `test:stop-census` from `:cheap`) and `rerun-named-failures.ts` change with the collapse.
- Gap (B): 126 of 208 commands verify runs are custom runners (61%), outside the cut-rule file table; each area leaf judges its own runners with the same reason codes.
- Measured: 236 scripts, 189 `test*`, 202 reached by `framework:verify`; 89 commits in 30 days touched `package.json`; Bun 1.4.5 `bun test` fails on zero matching tests by default (C).

- map-merged F5 and After rebuttals R4.

## Taken

- 2026-12-04, operator: "1a | 2a | 3a"
  - 1a: a small `verify-aliases` unlock first (so the renderer sweep can leave default verify), the cut leaves next, each removing its own script lines, one collapse leaf last that rewires what survives into a few folder roots, one serial group, the custom-runner list and the path-triggered renderer sweep. Reason: collapsing first would rewire about 200 scripts the cuts then delete. Foreclosed: 1b (collapse first), 1c (no collapse).
  - 2a: custom runners (126 of 208 verify commands) are judged in their area leaves with the cut-rule reason codes; survivors are not rewritten and run as one list. Reason: closes B's gap without rewriting working scripts. Foreclosed: 2b (convert to `bun test`).
  - 3a: the collapse leaf replaces `verify-aliases.test.ts` with a short wiring check in `cheap` (every tracked test file in exactly one root, serial list or on-demand list; each root ran more than zero tests); staged-runner behavior cases stay. Reason: the old file is mostly wording pins (4a). Foreclosed: 3b (keep and trim).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 3a (T2): the `cheap` wiring check checks static ownership only (every tracked test file in exactly one root, serial list or on-demand list); "each root ran more than zero tests" comes from Bun's own exit on zero matches during the merge run, with no `--pass-with-no-tests` anywhere. Reason: a leaf running only `cheap` cannot attest that merge roots ran, and running roots twice adds time.
  - 3a (M1): test and fixture deletions ship with the normal automatic release as each leaf merges (N5 correction in forks/signposts.md).

- 2026-12-04, operator correction at the leaf review (forks/split.md "## Leaf review", reply "1a | 2a | 3a | 4a"), 2a: correction to T2: Bun fails a root matching no file but passes a matching file holding no test; the guarantee is narrowed to that, and `verify-root-collapse` records once from a full run that every root executed a non-skipped case.
- Correction 2026-12-05 (lane-shape Q1 (a), A under semi-autopilot after the operator chose V3, forks/lane-shape.md): 1a's "a few folder roots, one serial group, the custom-runner list" and 3a's roots read as area lanes: one light root per area over `./` folder prefixes; one heavy chain, the single `--sequential` member of `framework:verify:core`, whose direct children are one serial script per area holding that area's surviving tests that start a browser, a server or a build (chosen by script), one test at a time; each custom runner a direct member of core named for its area; `hooks:selftest` one member. Cuts still remove their own script lines, including a deleted file named in a serial script. Reason: V3 keys each direct child of core and of the one `--sequential` member inside it.
