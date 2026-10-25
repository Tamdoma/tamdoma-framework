# Leaf drafts review, seat C (as implementer)

Disagreements only, per file. All commands run 2026-10-25 in this checkout.

## ISSUE.md

No disagreement.

## cheap-parallel/brief.md

1. **Criteria 1, 3 and 5 cannot pass under the literal command in a plain shell, on any tree.** One cheap member requires harness env the brief never names: `test:schema-version-bumps` (`.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:35,165-174`) exits 1 with `UsageError ... base ref from --base or AKROGON_BASE` when `AKROGON_BASE` is unset. I ran both ways today: `bun run test:schema-version-bumps` → exit 1; `AKROGON_BASE=HEAD bun run test:schema-version-bumps` → exit 0. So "on a green tree, `bun run framework:verify:cheap` exits 0" is false unless the command runs through the akrogon check harness (which sets the env) or the runner sets `AKROGON_BASE` explicitly. The criteria or design must name that invocation; as written an implementer running the printed command gets a red member on base and head alike, and criterion 5's timed pairs would time a fast-failing member instead of the real gate.
2. **Criterion 3 "every run gives the same result" needs a definition of result.** Parallel output order is not stable: in my 2026-10-25 parallel run the `Done in` order was bun:verify-pin, validators:verify-secret-env, sections:scan, test:sb-forms-declaration, … while sequential order is list order (logs `/tmp/mapc2-cheap-parallel.log` vs `/tmp/mapc2-cheap.log`). If "same result" means exit code plus the same per-member pass/fail set, say so; an output diff can never pass.

## cheap-parallel/design.md

1. **A second sequential-prefix pin exists outside the owned surfaces, and it will fail on head.** `.claude/hooks/tests/run-with-root-state-guard.test.ts:86-89`: test `framework cheap is the lone stage before core and runs its members in order` asserts cheap starts with `bun run --sequential --no-exit-on-error `. Owned surfaces list only `package.json` and `verify-aliases.test.ts`. That test runs in `hooks:selftest` (core), so the leaf as scoped lands a red core. Add this file (that one expectation, and the test name's "in order" claim) to owned surfaces and to the standing-design interpretation, which currently says the verify-aliases expectation is the one that "becomes false".
2. **The Measurement rule is missing the invocation environment** (same root as brief point 1). It specifies timer, pinned worktrees, quiet host, statistic — but not that each timed run needs `AKROGON_BASE` set for its worktree (or must run under `akrogon run-check`). Without it the Validity clause ("both sides need valid functional results") fails by construction on every pair. This belongs in the measurement rule, not left for the plan to rediscover: the pinned base worktree and head worktree need the base ref appropriate to each.

No other disagreement: the `tsconfig.base.json` noEmit claim checks out (`tsconfig.base.json` has `"noEmit": true`, hooks/fingerprint configs extend it), and the remaining cheap consumers I found are safe under `--parallel` (`playback-lane.test.ts:23-25` token-splits the script; `verify-aliases.test.ts:524` already tests traversal of `--parallel` lists).

## cheap-parallel/readiness.yaml

No disagreement.

## cheap-parallel/state.yaml

No disagreement.

## playback-pause-wait/brief.md

1. **Criterion 1 "in-page evidence observed on base" cannot be taken literally.** The base test has no in-page pause witness to observe with: `grep -n "addEventListener|'pause'|onpause" playback-probe.test.ts` returns nothing on base (run today). The only recording on base is the IO-callback wrapper. Diagnosis evidence therefore comes from an instrumented run of base behaviour (temporary witness, prints removed after), not from pristine base. Say that, or an implementer either stalls on the wording or quietly redefines "base". This also decides where the diagnosis runs go: they cannot be part of the base side of the timed pairs.
2. **Criterion 2's deliberate break names no file, and the natural target is outside ownership.** The page's toggle lives in `.claude/hooks/tests/fixtures/mockup-video/delivery/pages/variant-01-dock-ledger.html` (toggle button `:166`, inline script `:13`), which is not in design.md Owned surfaces and is a shared hooks fixture. Either name that fixture in the design as a break-only surface (edited, run, reverted, never committed), or specify the break on the served copy instead: the test already writes a modified `page.html` from the fixture's contents into its temp root (`playback-probe.test.ts`, the test at line 116), so the toggle can be stripped there by a temporary edit to the owned test file.

## playback-pause-wait/design.md

1. Same ownership gap as brief point 2, from the design side: Owned surfaces list only `playback-probe.test.ts` and conditionally `playback-probe.mjs`, and Exclusions do not mention the fixture page. Per the shapes rule that each criterion be fulfillable within ownership, the break surface must be named in one of those two sections, with the hooks-fixture file's other consumers noted if that route is chosen (the recordings under `.claude/hooks/tests/fixtures/mockup-video/recordings/` reference the same pages).

No other disagreement: the named probe consumers and fixtures exist (`review-variants.mjs` imports `runPlaybackProbe`; `test/variant-review-fixtures/playback-content` and `playback-background-reduced-motion` are present), and `playback-lane.test.ts` pinning stays true as claimed.

## playback-pause-wait/readiness.yaml

No disagreement.

## playback-pause-wait/state.yaml

No disagreement.
