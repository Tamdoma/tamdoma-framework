# Review A: suite-load-floors

Base `5dc02de2ae6314d44e74bc0dbcc3b898762b0a7a`. Reviewed head `852dc0b3dc7ac59240ace930fdfcecbd1ba12701`. Reviewed blind (no peer review read).

## Diff against the plan

- `6d7424772` changes `package.json`, 2 lines: `test:technical-page-inventory` gets `--timeout=45000`, and `test:homepage-design` gets `--timeout=70000` after `--isolate` with paths unchanged. This matches D2 and D3, and no other script changed (design exclusion: no global raise).
- `852dc0b3d` changes `site-design-chain.test.ts`: tests 1-3 move to `chainTest(import.meta.path, ...)` at 35_000, 25_000 and 30_000, with names and bodies byte-identical, `test` dropped from the import, and test 4 and `chain-test.ts` untouched. This matches D4 and D6. The commit carries the `Test-Change:` trailer. `package.json` is not matched by `src/test-files.ts`, so it needs none.

## Criteria against evidence

- Criterion 1: the three named cases time out at 5.001-5.204 s at base under the 15% quota and pass at head at 21.5-24.5 s (junit, `implementation/report.md` table). Unthrottled at head both scripts exit 0 (`check head-tpi: 0`, `check head-hd: 0`). The floors have margin at head: the slowest homepage-design case under the throttle is 35.18 s against 70 s. The slowest technical-page-inventory case is 22.20 s against 45 s.
- Criterion 2: tests 1-3 time out at base (5.10-5.21 s) and pass at head through `chainTest` (11.2-19.2 s). Test 4's throttled failure is the same at base and head and is out of scope (D6, design "not owned"). The deliberate 3 s break shows `chainTest` enforcing the limit. Unthrottled `bun run test:satellite-network` exits 0 with 209 pass, 1 skip, 0 fail. The skip (`criterion 4: the recording replayed ...`) is in a file this leaf does not touch.
- D5 stall risk: the satnet log shows `chain-timeout.test.ts` both cases `(pass)` and all four site-design-chain cases `(pass)`, and the run ended by its own summary. I checked that the report's claim matches the log.
- Checks: `akrogon verify` green on 852dc0b3d.

## Tests

No test was added. The criteria are proven by the existing named cases run through the changed scripts and file, with junit per-case results, as `plan.md` names. No planned test was skipped, filtered or disabled. The `-t` filter `chainTest` adds runs exactly the named case (observed in the break run, where the other three were skipped).

## Docs

No documented behavior changed. No doc or `docs/reference-index.md` entry describes these timeouts or `chainTest`.

## Findings

None.

## Verdict

ready
