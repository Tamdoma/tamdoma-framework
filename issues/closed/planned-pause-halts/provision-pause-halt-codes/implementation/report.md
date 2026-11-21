# Report: provision-pause-halt-codes

Mode: serial-solo (one unit, one wave), A implemented with no workers.
Base: `327272b92` (AKROGON_BASE, unchanged; refresh found branch up to date with origin/main). Head: `9658d20b9`. Test commit: `8d93ca658`.

## Changed files

- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`: added `LENS_PROJECT_ID_PASTE_REQUIRED`, `MOCKUP_HOST_CNAME_REQUIRED`, `MOCKUP_HOST_PROPAGATION_PENDING` (D1, D2).
- `.claude/skills/dev-lens-connector/SKILL.md`: three Halt Codes rows with meaning and next operator action, each marked as a planned wait state; provision pause invariant names the three codes and the PARTIAL log (D3).
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md`: Steps 2, 4, 5 end the run with `result: PARTIAL`, `coverage: { residue: [...] }` naming each unrun step, and a reply starting `HALT: <code>`; Final Step states DONE/complete vs pause shape; Return keeps the `DONE` / `Log:` block and adds the `HALT: <CODE>` / `Log:` pause block (D4, D5). Step 5 keeps `HALT: LENS_RUNNER_COMMAND_FAILED` for real refresh failures and still reserves `MOCKUP_HOST_UNREACHABLE` for doctor.

doctor.md untouched (D6).

## Proofs (all on `9658d20b9`)

| Criterion | Command | Result |
|---|---|---|
| 1, 2 | `akrogon run-check --name c-pause -- bun test --isolate ./.claude/skills/dev-lens-connector/test/provision-pause.test.ts` | 7 pass, 0 fail. `check c-pause: 0 implementation/check-c-pause-1795105699713-920613.log` |
| 1 (inventory), 1-2 package | `akrogon run-check --name c-lens -- bun run test:lens-connector` | `PASS halt-code-inventory`, 65/65 fixture cases, 56 pass 0 fail in `test/`. `check c-lens: 0 implementation/check-c-lens-1795105704823-920821.log` |
| checks | `akrogon verify` | `verify leaf 9658d20b99bc9cc30bfadc34c90b53e594bad73e: green`, wall time 33s |

Condition cases (C-a…C-d) were shown red at planning; see plan.md.

## Limitations and unverified

- A worker at a real pause writing this log shape and halt line is unproven: it needs a live Lens provision run, which the hard limits forbid, and no recording exists. The next consumer provision run shows it.
- The `blocked: HALT <CODE>` completion depends on leaf halt-outranks-residue; without it a pause still reports `LOG_RESIDUE`.
- Code names are a recorded choice (plan D1), no test value.

## check.fix 2026-11-19

Input: review-B.md `check.repair` entry, `Handed to A`: F2 criterion 2 proof. B repaired F1, F2 docs and F3 in `77e4c0f41`, `c8bbb53ac`, `28eda9411`.

Refresh: branch already on origin/main; base `327272b92` unchanged. Prior reviewed base/head `327272b92`/`9658d20b9`; B's repaired head `28eda9411`; handed-off base/head `327272b92`/`d3fccb8ac`.

- Repair: `d3fccb8ac` adds one assertion to the Return case in `provision-pause.test.ts` requiring `coverage: { residue: [...] }`, with a `Test-Change:` trailer citing brief criterion 2. No existing expectation changed.
- Deliberate break (Return residue sentence cut to "write `result: PARTIAL`."), discarded before commit: red, `check fix-red-return-residue: 1 implementation/check-fix-red-return-residue-1795106112868-1050483.log` (Return case fails, 6 pass).

Proofs on `d3fccb8ac`:
- P1 `check c-pause: 0 implementation/check-c-pause-1795106117695-1051904.log` (7 pass).
- P2 `check c-lens: 0 implementation/check-c-lens-1795106121990-1052004.log` (`PASS halt-code-inventory`, 65/65, 56 pass).
- `akrogon verify`: `verify leaf d3fccb8acd53d9a02a170c7521b03fc5c7ee8b58: green`.
