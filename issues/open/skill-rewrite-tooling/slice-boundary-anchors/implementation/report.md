# Implementation report: slice-boundary-anchors

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` (AKROGON_BASE)
Lane head: `fd55f19fac4ee2852b32ae0914a676b94c3eda78` (cherry-pick of worker commit `72ca03c49bcabd1cad2a32d998c3e9ab15c6402a` from worktree `slice-boundary-anchors-u1`, worker worktree removed)

## Changed files and reasons

- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — plan U1/D1-D7: added `checkProducerOutputPathEntry(producer)` holding five ordered asserts (contains `- key: output_path`, contains `- key: business_name`, order `must follow`, slice `startsWith`, `path_class` prohibition); added `cutInputEntry` test helper for entry removal; rewrote the existing path_class test to call the checker on `readRepoFile(SATELLITE_PRODUCER_SKILL)`; added one negative test covering the four mutated copies. Frontmatter extraction `slice(0, indexOf('\n---', 4))` preserved verbatim (plan D2). +55/−6 lines. Trailer `Test-Change` on the commit.
- `implementation/brief-1.md` — worker sub-brief for the single unit (leaf artifact, not on the branch).

No skill file touched. No docs affected (plan stated none).

## Four-part proof (protected-text 4a)

**Part 1 — old check passes falsely on the named counterexample** (done-criterion 1):

```sh
bun -e 'import { readFileSync } from "node:fs"; import { strict as assert } from "node:assert"; const live = readFileSync(".claude/skills/design-create-design-system/SKILL.md", "utf8"); const injected = live.replace("- key: output_path", "- key: output_path\n      path_class: workspace-artifact-root"); const businessStart = injected.indexOf("- key: business_name"); const next = injected.indexOf("\n    - key:", businessStart + 1); const entry = injected.slice(businessStart, next + 1); const outputStart = injected.indexOf("- key: output_path"); const moved = injected.slice(0, outputStart) + entry + injected.slice(outputStart); const frontmatter = moved.slice(0, moved.indexOf("\n---", 4)); const start = frontmatter.indexOf("- key: output_path"); const end = frontmatter.indexOf("- key: business_name"); const slice = frontmatter.slice(start, end); assert(injected.includes("path_class: workspace-artifact-root")); assert(end >= 0 && end < start); assert.equal(slice.length, 0); assert(!slice.includes("path_class")); console.log(JSON.stringify({start, end, sliceLength: slice.length, injectedContainsPathClass: true, oldCheckPasses: !slice.includes("path_class")}));'
```

Exit 0. Output:

```json
{"start":1982,"end":1907,"sliceLength":0,"injectedContainsPathClass":true,"oldCheckPasses":true}
```

The moved-anchor copy yields a 0-length slice and the old `!includes('path_class')` check passes. Vacuous pass demonstrated.

**Part 2 — new check rejects the counterexamples** (done-criterion 1): the added test `the producer output_path boundary anchors reject moved, missing, or injected mutations` runs four copies of the live text through the same `checkProducerOutputPathEntry` — dropped `business_name` → message contains `must contain '- key: business_name'`; moved `business_name` → `must follow '- key: output_path'`; dropped `output_path` → `must contain '- key: output_path'`; injected `path_class` with valid anchors → `path_class` prohibition diagnostic. Each copy first asserts its mutation took effect.

```
bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts
→ 8 pass, 0 fail, 66 expect() calls   [~0.4 s]
```

**Part 3 — new check passes on today's text** (done-criterion 2): same run — the live test `the shared producer input keeps no workspace-artifact-root path class` passes against `SKILL.md` anchors at lines 60 and 63.

**Part 4 — counts do not shrink:** baseline 7 tests / 43 expect() calls → final 8 tests / 66 expect() calls. Diff review: the only removed lines are the six-line body of the path_class test (rewritten to call the checker); every other test and expect is untouched.

Worker-side deliberate break: order assert commented out → `moved` variant red ("must fail the order anchor"), restored and re-verified green.

## Commands run

| Command | Result | Wall time |
|---|---|---|
| `bun -e` probe (part 1) | `oldCheckPasses:true`, sliceLength 0 | seconds |
| `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` | 8 pass / 0 fail / 66 expects | seconds |
| `AKROGON_BASE=852bf22ef… bun run hooks:parity` (worker + lane) | exit 0, 17 pass | seconds |
| `AKROGON_BASE=852bf22ef… bun run contracts:verify` (worker + lane) | exit 0, `contracts: ok`; pre-existing malformed-metadata warnings in `test-audit-backlink-portfolio` only | seconds |
| `bun run hooks:selftest` | exit 0, 2173 pass / 0 fail across 144 files | 1m54s |

## Criterion linkage

- Done-criterion 1 (counterexample reports missing/moved anchor instead of passing): parts 1+2 above.
- Done-criterion 2 (check passes on today's skill text): part 3 above.

## Known limitations / unverified criteria

- Unclosed frontmatter (missing second `---`) still behaves as before (`slice(0, -1)`); preserved per plan D2, outside this leaf.
- Guard remains textual for the two protected keys only; duplicate keys and general YAML validity are out of scope.
- No unverified criteria. No credentials, grants, or external resources used. No slow-run leaf.

## check.fix — 2026-10-05: merge-check rerun

Slot B's merge attempt ended with `bun run framework:verify` terminated by SIGTERM (session exit 143) mid-`test:cf-workers-deploy`; rerouted to check.fix for a completed result.

A rerun of `bun run framework:verify` on the lane failed in `test:emdash-kit` inside `cold-install.test.ts`'s scratch inner run (15 negative-fixture fails + 3 errors). Reproduction showed `import ts from 'typescript'` resolved to an empty module inside the `/tmp` scratch: the leaf worktree had **no root `node_modules`** (deps resolved from the main checkout's ancestor `node_modules`), so the scratch's symlinked tree had no `node_modules` entry to link and no resolvable ancestor. This is an environment cause, not a code defect — the leaf diff touches one test file.

Base comparison (per the base-run rule): detached worktree at `852bf22ef` with `bun install` (the leaf's installation method), `bun run framework:verify` → exit 0, `Done in 1813.87s`. Red on base not established; the disposition is the environmental repair: `bun install --frozen-lockfile` in the leaf worktree (599 packages), after which `bun run test:emdash-kit` → 116 pass / 0 fail and a full `bun run framework:verify` rerun → **exit 0, `Done in 1850.36s`**.

Evidence: `check-fix-evidence/framework-verify-leaf.log` (lane rerun, exit 0) and `check-fix-evidence/framework-verify-base.log` (base comparison, exit 0). Wall time for both ~30 min each. The stray `__pycache__` written into `.claude/skills/test-audit-backlink-portfolio/scripts/` by the runs was removed; worktree is clean, head unchanged at `fd55f19fa` (environment repair only, no commit needed).

All done-criteria proofs and `checks` remain as recorded above; the verify rerun re-proved `hooks:selftest` inside `framework:verify:fast`.

## check.fix — 2026-10-05: merge push-retry verify result

B's second merge attempt rebased onto `84c8c7be4928e11665545f9fa03e5a471e362ca1` (head `ea53dcc0fc273615213ff3f96ba9dc62af6436c8`) and `bun run framework:verify` exited 1 after 1679 s with output truncated mid-`test:integrations` (`hyperframes.test.ts:` last line, no failure text). B's saved log cannot identify the cause — the failure record was lost with the process.

This seat diagnosed on the same rebased head:

- `bun test ./integrations/` alone: 276 pass / 0 fail / 355 ms — `test:integrations` and `hyperframes.test.ts` are not the defect; the truncation point is unrelated to the exit cause.
- Full rerun `script -qfec "bun run framework:verify"` (pty-captured for complete output): **exit 0, `Done in 1850.23s`**, all components pass including `test:integrations` (276 pass). Log: `check-fix-evidence/framework-verify-leaf-rebased.raw`.

Conclusion: B's exit-1 was a lost terminal result (consistent with a runner/interrupt kill truncating buffered output — the same class as the first SIGTERM attempt), not a leaf or base defect. The same code now carries a completed green verification at rebased head `ea53dcc0`. No code change needed; no base-run comparison required since no red assertion was ever observed. Wall time ~31 min for the completed rerun.


## Repair verification — 2026-10-05T12:43:08+00:00

Part-1 command restored and executed, exit 0 with the recorded false-pass result. Required checks rerun after the report repair: targeted test exit 0 (8 pass, 66 expects), hooks:parity exit 0 (17 pass), contracts:verify exit 0, hooks:selftest exit 0 (2173 pass, 0 fail, 144 files, 115.17 seconds). Logs are in `implementation/repair-evidence/`. Code head remains `fd55f19fac4ee2852b32ae0914a676b94c3eda78`.
