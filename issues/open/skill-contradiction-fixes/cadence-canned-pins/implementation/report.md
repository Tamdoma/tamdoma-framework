# Implementation report: cadence-canned-pins

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`
Head: `2ea69a80b` (3 worker commits cherry-picked onto the lane)

## Changed files and reasons

- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (D1): added `replayCannedSuggestions` transcribed verbatim from the five tracked replay canned files, plus an `rmSync` + write loop emitting `<hash>.json` envelopes into `.claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output/`. The replay set previously had no producer.
- `.claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts` (D2, new): for each of the five templates and both canned dirs, requires exactly the five `<sha256(template bytes)>.json` files and a valid envelope (prompt_template/prompt_hash match, string `model_used`, non-empty suggestions). Failures name template and dir, exit 1, and print the regenerate command.
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (D3): one line — runs the verifier before the first `regenerate()`, so stale canned pins fail the suite instead of being regenerated over.
- `package.json` (D4): `test:cadence-canned` and `test:satellite-update-replay-fixtures` (the latter with the required `./` prefix).

## Commits

- `26d4e4c41` test(cadence-canned): regenerate-fixture produces the replay canned set
- `e6fc8964d` test(cadence-canned): canned pin verifier + gate before fixture regenerate (Test-Change trailer for run-fixture.ts)
- `2ea69a80b` test(cadence-canned): package scripts for canned pin and replay fixtures check

## Done-criterion proof

1. **Exactly one canned file per template hash in each tracked set, produced by the regenerate script.**
   `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` → `regenerated …` ; `git status --short` empty afterwards → regenerate reproduces both tracked sets byte-for-byte. `bun run test:satellite-update-replay-fixtures` → 17 pass / 0 fail (C1 filename+envelope pin, C2 content-shape pin).
2. **Fixture suite leaves tracked files unchanged.**
   `bun run test:drip-cadence` → exit 0, `drip fixture smoke: ok`; `git status --short` empty after. Wall time ~60s.
3. **One-byte template change → package-run check fails naming the template; restored → green.**
   - Red: `printf 'x' >> …/new-article.md`, `bun run test:cadence-canned` → exit 1, failures list names `new-article` for both dirs.
   - Suite gate (still dirty): `bun run test:drip-cadence` → exit 1, same failure JSON, before any regenerate.
   - Green: `git checkout -- new-article.md`, `bun run test:cadence-canned` → `{"status":"pass"}`.

## Blocking checks

- `bun run hooks:parity` → 17 pass / 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warn lines about malformed outputs_written, unchanged from base).
- `bun run hooks:selftest` → 2196 pass / 0 fail, ~115s.

At base (this session, before commits): parity 17/0, contracts ok, fixtures-verify 17/0, test:drip-cadence exit 0 clean status. No check was red at base and none is red at head.

## Worker returns

`implementation/return-1.md`, `return-2.md`, `return-3.md`. All three reported clean; commits cherry-picked conflict-free.

## Known limitations

- The verifier pins filenames, envelope fields and non-empty suggestions — not full content semantics. Drip-set content stays covered by the fixture suite's behavioural assertions; replay-set content by `fixtures-verify` C2.
- When a template changes, the "unexpected canned files" line lists all five template names (it names the dir-level stray, which maps to no current template); the "missing canned file" line names the exact stale template.
- `regenerate-fixture.ts` still rebuilds the whole drip fixture dir; staleness elsewhere in that fixture is still regenerated over — out of scope.
- The brief's stale-canned observation no longer reproduces at base (both sets already matched current template hashes); the fix prevents recurrence rather than repairing live drift.

## Unverified criteria

None.

## check.fix (2026-10-05)

Finding: red merge checks — `bun run framework:verify` exit 2 with `markdown-it`/`typescript` "Cannot find package" failures across skills:typecheck and five test commands (see `merge-checks/check-5.log`, review-B.md M2).

Cause: environment, not code — this worktree had no `node_modules` while the leaf's own tests only exercise stdlib scripts. Main checkout and sibling worktrees carry `node_modules` (gitignored).

Repair: `bun install` in the worktree (599 packages, lockfile already tracked; no code commit, no diff change).

Proof (rebased head 67837829a): every command red in check-5.log now green — `skills:typecheck` exit 0, `test:render-satellite` 145/0 (~474s), `test:renderer-colour` PASS, `test:renderer-expectations` PASS, `test:audit-satellite-network` 14/0, `test:satellite-content` 258/0, `test:emdash-kit` 116/0. Logs: `$TMPDIR/fix-*.log`. Leaf proofs re-run green: `test:cadence-canned` pass, `test:satellite-update-replay-fixtures` 17/0, `test:drip-cadence` exit 0 clean status. `git status --short` empty (node_modules ignored). Unchanged checks (parity 17/0, contracts ok, selftest 2205/0) reused from M1 — install changes no source.
