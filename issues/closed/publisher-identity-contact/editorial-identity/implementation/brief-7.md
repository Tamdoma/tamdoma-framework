# Brief U7: editorial identity end-to-end test

## 1. Goal

Implement plan D14 (checklist 13, e2e slice): the fixture-network end-to-end test driving the real generator, planner, brief preparation, and repeat check.

## 2. Numbered acceptance criteria

- UC1 New test `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` builds a fixture network with 3 affected sites, one read-only 1.0.0 peer, and one read-only 1.1.0 peer ordered after an affected site in `config.sites`, then runs the real `generatePersona`, `runPlan`, brief preparation entry, and verify-network repeat pass. No mocks of those four surfaces.
- UC2 The test asserts: distinct `identity_id`s across affected sites with the 1.1.0 peer's id reserved; both peers byte-identical after the run; `editorial_identity` in every brief; an identical rerun (same inputs, same identities and bytes); a repair entry for a planted cross-site "One person." on two About pages; a repeated marked disclaimer on a non-About page; an affected-to-peer match with no file written under any peer repair/evidence path; a supplied author name passing assembly, verification, and a repair brief.
- UC3 The test asserts an update plan on the fixture network, using its original config and recorded config hash, leaves personas unchanged.
- UC4 All run output (fixture network root, briefs, repairs) lands under the OS temp dir (`os.tmpdir()` + `mkdtempSync`); the test prints the temp path. The worker report records the exact command, exit result, and temp path.
- UC5 The test is green on the landed stack and fails meaningfully when the repeat check is bypassed (prove fail-first by temporarily disabling the repeat pass call or asserting on a planted repeat that only the new pass can emit; describe the red evidence in the report).

## 3. Read-first list

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (landed: `generatePersona`, pool file)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (landed: `runPlan`, ledger/config-hash handling)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (brief preparation entry used by tests, e.g. `prepare-briefs-live-plan.test.ts`)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (landed: repeat pass entry, repairs output)
- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (copy the live-plan fixture pattern for ledger/config/pools/providers/citations setup)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `test/editorial-identity-e2e.test.ts` (new) plus one fixture-helper file beside it if the setup exceeds ~120 lines (worker judgment; keep helpers minimal and local to this test).

Prerequisites landed: U1, U2, U3, U4, U5, U6. Consumed output: the real entry points above (read signatures from the worktree; if an entry point cannot run in-process, use its CLI through `Bun.spawn` with the real binary, never a stub). Shared test resource: none.

Fixture guidance: reuse the smallest existing helpers that build valid ledger/config/artifact roots (check `prepare-briefs-live-plan.test.ts` and plan-test helpers first); add only what the e2e needs (1.0.0 peer persona without the identity key, 1.1.0 peer with one, planted About bodies and evidence files, a supplied author name on one site).

## 5. Do-not, reasons and exceptions

- Do not mock or stub the generator, planner, brief preparation, or repeat check: brief criterion 8 requires the real surfaces. Exception: none.
- Do not write fixture output into the repo: everything goes under the OS temp dir. Exception: none.
- Do not touch implementation files or other tests: this unit adds one test only. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: real surfaces only so the proof means something; temp dir only so the tree stays clean; one test only so picks stay clean; scope changes go back to B.

## 6. Ordered steps

1. UC1: build the fixture network and wire the four real surfaces in order (red: test fails with surfaces unreached; green: full run completes).
2. UC2: add the assertion set one group at a time (identities, peers, briefs, rerun, planted repeats, peer-write absence, author name).
3. UC3: add the update-plan rerun assertion.
4. UC4: confirm temp-dir containment and print the path.
5. UC5: capture red evidence (stash the repeat pass or equivalent), then restore green.
6. Run section 7 commands.

Advisory size: about 2 files and under 20 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test ./claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` (keep the `./` prefix).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC5 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u7: editorial identity e2e test`. Return the commit id, pasted command results, the temp path, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
