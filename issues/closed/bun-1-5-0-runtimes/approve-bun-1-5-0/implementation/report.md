# Report: approve-bun-1-5-0

Base 651bbe02ac95a318a4620e4c9626aec9efa8efa0 (origin/main). Head e9ecb91bada3e86520bff46dd88f8efe4dd88467. No refresh moved the branch.

## Changed files (54, one commit)

- 52 `renderers/<v>/runtimes.json`: 1.5.0 added, copied from the sweep's own output, no hand edit.
- `run-with-root-state-guard.test.ts`: the sleep helper stays alive on a timer. No expectation changed.
- `fixtures/agent-ledger/lock-holder.ts`: same.

## Proofs, system Bun 1.5.0

- Criterion 1: unmodified `record-expectations.ts` in a scratch clone at 4445285885, the last commit that has the sweep command. Exit 0, 52 of 52 renderers, source check and both scenarios pass (sweep-bun-1.5.0.log). Bun 1.4.5 control: same (sweep-bun-1.4.5.log). `git diff 4445285885 651bbe02ac` over `renderers/` is empty, so these are main's bundles. Run straight from the shell, logs copied here.
- Limit on criterion 1: with the same runner patched into main, 34 older renderers miss their recorded hash on both 1.5.0 and 1.4.5, with the same hashes on both. The fixture inputs moved after the sweep was cut. The other 18, 1.19.0 included, reproduce on main too.
- Criterion 2: `check-site-design.test.ts` and `check-site-design-reachability.test.ts`, 57 pass, 0 fail.
- Criterion 3: `run-with-root-state-guard.test.ts` red on main (30 pass, 2 fail), green here (32 pass). A probe with the old helper shows the child leaving with code 13 before the signal. With a timer the signal is re-raised on 1.5.0 and 1.4.5.
- Criterion 4: `akrogon verify` green on the head. `akrogon run-check --name core-bun150` runs `test:blueprint-walk` and all of `framework:verify:core`: exit 0, 116 s (check-core-bun150-1798132324495-3001442.log).

## Docs check

Done by A. No page outside issues, lessons, recordings and fixtures names a tested Bun version. `kit/quickref.md` names the refusal code only and stays true.

## Limits

- The walk can still time out on a busy machine (#1102), and the named rerun cannot rescue it (#1101).
- `run-check` stopped one leftover `sleep` process after the core run.
- Client repos get these approvals with their next framework update.
