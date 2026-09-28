# Review-B: dispatch-scratch (check.review)

Base: `240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6`
Reviewed head: `fce240493b14d928f58399441ce0e3964cd82fa1` (tree clean)
Scope: 6 files — new `validate-fork-scratch.ts`, `fork-scratch.test.ts`, `worker-edit.json`; edited `index.ts`, `validate-orchestrator-work.ts`, `checksums.json`. No AREA.md in diff. Blind review; peer review not read.

## Against plan and design

- D1/D2: rule runs first in `preWriteValidation` with push-only-on-block (matches neighbor gate); caller filled from `raw.scratchpad_dir` (string-guarded) and `data.cwd`. Both tools covered through the one call, no Edit branch.
- D3/AC2: containment resolves relative against `cwd`, walks to nearest existing ancestor, realpaths base and ancestor, trailing-separator compare. Prefix-sibling tested both directions.
- AC1/AC3: block names own dir and directs scratch there, plus `emit BLOCK`; missing ids and outside-scratch targets allow.
- AC4: module doc states same-session-only scope, names takeover window and Bash gap, covers every subagent, refuses shared/cross-subagent scratch by design. Report matches.
- AC5: R6 maps group by group (4-fork survival with own SHA-256; Write+Edit matrix across absolute, relative, `..`, symlink, prefix-sibling; `ownDir=` assertions; shared-path Write and sibling Edit blocked; main allowed; repo-path passes; Bash gap named). Sibling derivation noted in-file. No mocks of the unit under test; real entry spawned.
- AC6: report shows typecheck exit 0, selftest 1740/0, verify exit 0, contracts ok, parity 17/0.
- Design exclusions hold: no stored map, no dispatch correlation, no new hook registration, window matching and skill-output logic untouched, no Bash interception.

## Docs and fixture

- No documented behavior changed: README validation tree is `...`-terminated (non-exhaustive), `validation.md` names no validators.
- Fixture verified independently: 13 top-level keys, identical set to `worker-interactive.json`, Edit `tool_input` with `agent_id` plus `scratchpad_dir`.
- `TAMDOMA_TEST_SPEC_ROOT` in the test is the established sandbox env used across the suite.

## Verification (reviewer reruns at head)

- `bun test ./.claude/hooks/tests/fork-scratch.test.ts`: 6 pass, 0 fail, 59 expects.
- `bun run hooks:typecheck`: exit 0.
- Checksums: touched entries verified (`index.ts`, `validate-orchestrator-work.ts` rehashed, 2 new files pinned). Full suite not rerun; report evidence is complete and the tree is unchanged since it.

## Findings

No Fix. Two nits:

- N1: `checksums.json` diff also corrects 18 unrelated stale entries (4 files missing at base, 14 wrong hashes; verified `engine.ts` content hash equals the new entry, so base was stale on main). Reason: accurate but widens merge-conflict surface; merge owner should expect to regen again. Not a defect: the generator is the sanctioned tool and D9 mandates regen.
- N2: `index.ts` header "Validation order" comment omits the new first gate. Reason: a reader tracing order from the header misses the earliest check. One-line comment fix, optional.

## Verdict

`nits`
