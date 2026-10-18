# Live proof run (backup-real-layouts)

## F3 red-merge rerun evidence, confirmed by B on 2026-10-17

Rejected merge base/head: e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e / 34ade9b67da4fa09ee9102c43c65642c10d4dcb7. The recorded full command was `akrogon verify --attempt 3cfe42f1-b4ee-4c5b-bd15-a592b57f9763`, whose configured `verify` command runs `bun run framework:verify` after locked setup and own-modules validation. It failed with the real recording census Expected 49 / Received 52 in implementation/check-verify-1792260869286-602313.log. The exact configured command is retained in review-B.md's merge section.

The reproducing command and arguments were `akrogon run-check --name recording-count-red -- bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts`, exit 1 on the rejected head (implementation/check-recording-count-red-1792260904257-1447064.log). Repair base/head: e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e / 84e675a6421667c32ae90a73c806ca05d4597c1d. A reran the same test and arguments through `akrogon run-check --name recording-count-green -- bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts`, exit 0, 9 pass (implementation/check-recording-count-green-1792260964954-1453413.log). B read that saved green log and inspected the final repair diff, which changes only 49 to 52 and its accompanying comment. The leaf's `akrogon verify` is green, with cheap log implementation/check-cheap-1792261000146-1453807.log. Full merge verification remains for the next merge attempt, not claimed green here. A's original repair report is implementation/implementation.md, check.fix pass 2.

## Retained live evidence

Current-head proof: `93fefed037e54d21b7c11357781d159e18f3a669` passed `check live-probe-final: 0` (implementation/check-live-probe-final-1792260073608-145536.log), under the extended five-run grant. Current UTC outcomes, created IDs and authenticated cleanup proof are saved separately in [report-final-head.md](report-final-head.md). The earlier run below is retained as historical evidence.

- 2026-10-17T17:47:52.324Z local: kit site search on, entry found by probeterm8js4t62j
- 2026-10-17T17:48:04.411Z remote: probe-20261017-fleet-src seeded with base tables, old-format whole export taken, FTS objects added
- 2026-10-17T17:48:10.475Z criterion 7: exportD1ByName produced 236 lines, no FTS statements
- 2026-10-17T17:48:21.141Z criterion 7: restore compare a=235 b=235
- 2026-10-17T17:48:32.899Z criterion 9 live: old-format compare a=235 b=235
- 2026-10-17T17:48:59.926Z criterion 8: restored site rebuilt search, found entry by probeterm8js4t62j, then by probeedit9ox78o4l, old word absent
- 2026-10-17T17:49:06.893Z cleanup: created probe-20261017-fleet-src (3630c841-783d-46a9-9ca1-49a99cf02e25), probe-20261017-fleet-restore (223d40ea-5bdc-40b4-b578-ceb120348cef), probe-20261017-fleet-restore-old (6eaba851-885f-4792-9537-2e8b572e15a6); read-back leftovers: none; errors: none
