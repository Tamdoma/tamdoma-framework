# Plan: resolver-synopsis

Source of truth for the file flags: `handoff-resolver.ts:1244` (usage string, already `<json-file>`) and its `readJsonFile` reads at 1284–1287. The three doc synopses at `handoff-drafting.md:11`, `invoke-contract.md:40`, `input-resolution.md:52` all show `<json>` today. `parallel.md:108` is a worked example and stays.

## Decisions

- D1: `handoff-drafting.md` `## Resolver Command` synopsis changes `<json>` to `<json-file>` on each of `--overlay`, `--existing-handoff`, `--delta-scope`, `--state`. (Locked: one home, A,B,C,D.)
- D2: `invoke-contract.md` Step 2 replaces its bash synopsis block (line 40) with one pointer line to `[handoff-drafting.md](./handoff-drafting.md) `## Resolver Command``, matching the file's existing link style at line 48. Edit stays inside the synopsis lines because `walk-rewind` and `accepted-residue-close` also edit this file.
- D3: `input-resolution.md` replaces its bash synopsis block (line 52) with the same pointer sentence. The following `subroutines` compatibility paragraph and the `ResolverReport` consume table stay.
- D4: In `handoff-resolver.test.ts`, rename `resolver documented command surfaces expose project interpolation flag` to `resolver CLI with no arguments fails and prints usage` and drop the `commandDocs` array plus its `for` loop. The spawn half keeps all three assertions unchanged, including the `--project` usage pin. `resolveInRepo` stays (still used at :1701); `fs`/`spawnSync`/`resolveInRepo`/`childEnvironment`/`sourceRoot` imports all stay in use.
- D5: No replacement doc-literal test; no inline-JSON error in the reader. (Locked.)

## Read first

- `.claude/workflow/orchestrator/handoff-drafting.md` — `## Resolver Command` section.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 2 (:30–:48).
- `.claude/workflow/orchestrator/input-resolution.md` — :49–:66.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — usage :1244, file reads :1216, :1271–:1287.
- `.claude/hooks/tests/handoff-resolver.test.ts` — :1093–:1114 and top-level helpers :10–:60.

## Needed interfaces

None new. The resolver's usage string and `readJsonFile` reads are unchanged.

## Checklist / units

One unit owns the leaf; the docs edits and the test edit are independent but the run is small enough to serialize. Grouped as one wave.

- W1-U1 (docs + test edit)
  - Owns: `.claude/workflow/orchestrator/handoff-drafting.md` (`## Resolver Command` line 11), `.claude/workflow/orchestrator/invoke-contract.md` (synopsis block line 40 only), `.claude/workflow/orchestrator/input-resolution.md` (synopsis block line 52 only), `.claude/hooks/tests/handoff-resolver.test.ts` (test at :1093–:1114).
  - Shared test resource: none.
  - Prerequisite: none.
  - Steps: apply D1–D4; run C1 and C2 proof commands below; record runs in `implementation/report.md`.

## Done-criteria proofs

### C1 — one drafting synopsis with `<json-file>`, and a real run carries the overlay input

- Observation A (mechanical, command): on the leaf head after the doc edits,
  `cd /home/ivan/.akrogon/worktrees/framework/resolver-synopsis && grep -rn -e '--overlay <json>' -e '--existing-handoff <json>' -e '--delta-scope <json>' -e '--state <json>' .claude/workflow/orchestrator/`
  exits 1 with no output on the final tree and exits 0 on any leftover or duplicated stale synopsis. Product failure caught: a retained `<json>` synopsis or a copied pointer that reintroduces the flag list. Red observed at planning: the same grep run against a simulated tree where `handoff-drafting.md` kept `<json>` matched `hd-unfixed.md:11`; the pointer-simulated tree matched nothing (exit 1). Size: seconds. Rerun trigger: any edit under `.claude/workflow/orchestrator/`.
- Observation B (recorded single synopsis, reviewing-seat reading): `handoff-drafting.md` is the only `## Resolver Command` section in `.claude/workflow/orchestrator/`; `invoke-contract.md` Step 2 and `input-resolution.md` hold pointer lines instead of flag lists. Checked mechanically at implement by
  `grep -rln -- "--existing-handoff" .claude/workflow/orchestrator/`
  returning exactly `handoff-drafting.md`, `invoke-contract.md`, `input-resolution.md` (link/prose mentions) and `parallel.md` (worked example, retained by criterion); the reviewing seat reads the files. Size: seconds. Rerun trigger: any edit under the directory.
- Observation C (real run, product behavior): in the worktree,
  `akrogon run-check --name c1-overlay-run -- bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-audit-technical-seo --mode blueprint --blueprint technical-seo-audit --phase seo-spider-crawl --scope crawl --workspace seo --overlay <scratch json file>`
  where the scratch file is `{"inputs":{"target_url":"https://example.test/"}}` written under `os.tmpdir()` or `/tmp`, exits 0 and its stdout `ResolverReport.draft_handoff.inputs.target_url` equals the file's value. This is one direct invocation of the product, per standing-design's doc-change proof; the readiness proof at `version d96cde15e4` already recorded exit 0 with `inputs.target_url` carried. Product failure caught: the documented form no longer accepts a file operand or silently drops overlay input. Size: seconds. Rerun trigger: resolver arg handling or manifest changes.
- Decision conditions checked: D1 can only leave a stale `<json>` (Observation A catches it in the same tree); D2/D3 can only leave a duplicate synopsis (Observation A + B catch it); no decision reaches runtime state, so no value tracing between calls applies — the only value produced is doc text read by the reviewing seat.

### C2 — no-argument run still refuses with usage on stderr

- Observation: `cd /home/ivan/.akrogon/worktrees/framework/resolver-synopsis && akrogon run-check --name c2-resolver-test -- bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` passes on the leaf head (the brief's locked command). The renamed test (D4) keeps `result.status !== 0`, `result.stdout.trim() === ''`, and `assertContains(result.stderr, '[--project <name>]')`. Product failure caught: no-arg invocation exits 0, emits stdout JSON, or drops usage/`--project` from stderr. Red observed at planning: not applicable — the test exists green at base; the rename does not change what it asserts, and breaking the spawn check (e.g. dropping the usage assertion) leaves the criterion unproven by inspection, which the reviewing seat judges. Size: seconds (single file under `--isolate`). Rerun trigger: any edit to `handoff-resolver.ts` arg handling or the test file.
- Decision conditions checked: D4 could silently drop an assertion; traced — the kept assertions are copied verbatim into the rename and C2's proof reruns the whole file, so a dropped assertion shows as the criterion being unprovable rather than a pass.

## Tests to write

None. C1 is proven by direct product invocation plus grep observations; C2 is proven by the existing kept test (`bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`). No proof machinery is new.

## Credentials

None required; `akrogon status resolver-synopsis` shows no `Missing:` lines and `env_names: []`.

## Docs affected

- `.claude/workflow/orchestrator/handoff-drafting.md` — edit.
- `.claude/workflow/orchestrator/invoke-contract.md` — edit.
- `.claude/workflow/orchestrator/input-resolution.md` — edit.
- No agent docs, skill docs, or other human docs affected; `parallel.md` example unchanged by design.

## Open limitations

None; the design's exclusion (unknown resolver flags stored silently) is recorded in the design only, per its own note.
