# Brief-R1: check.fix code repairs (B-F1, B-F2, B-F3, A-F1, A-F2)

## 1. Goal

Repair five review findings without weakening criteria: go-live DNS restore gap, exportToFile clobbering, list pagination, untested prep validations, template pointers in halt messages. Refines plan D7, D8, D10, D12.

## 2. Numbered acceptance criteria

1. `shouldRestoreAfter` in deploy-core also returns true for `BUILDS_TRIGGER_FAILED` and `BUILD_POLL_FAILED`. Two new hermetic go-live tests prove it: trigger failure restores the deleted record, poll timeout restores the deleted record. Each uses one occupied A record, injected git fakes, a 15-second build budget and stubbed sleep.
2. `exportToFile` never writes the output file. It runs the args, records the fixed placeholder for stdout and stderr, and halts `EMDASH_RESOURCE_CREATE_FAILED` when the output file does not exist after a successful spawn. Dry runs skip the existence check. The old stdout-write test is replaced by an executable-shim test: a fake `wrangler` script that writes SQL bytes to its `--output` target and prints a console URL on stdout. The test proves the SQL file survives byte-identical and the record holds the placeholder.
3. `listD1Databases`, `listKvNamespaces` and `accountSubscriptions` follow pagination: request `page` from 1 with `per_page=100`, concatenate while a page arrives full, stop at the first short page, cap 50 pages. New tests prove a target on page two is returned. `listR2Buckets` keeps its single request with a one-line comment noting the single-page assumption.
4. Three new prep tests: project schema rejects `runtime: emdash` without `worker.emdash`; emdash prep halts `INVALID_CONFIG` naming a missing `emdash_placement` and a missing `emdash_alert_inbox`; emdash prep halts on packageManager versus running-bun mismatch with `bun --version` stubbed to differ.
5. The empty-sender halt in `resolveEmdashAccount` and the empty-secret halt in `runEmdashPreflight` both contain the substring `emdash-env.template` in this exact suffix: ` (values documented in .claude/skills/dev-cf-workers-deploy/data/emdash-env.template)`. Existing halt tests assert the substring.

## 3. Read-first list

- Leaf plan.md D7, D8, D10, D12 plus C7, review-A.md F1 and F2, review-B.md F1, F2 and F3 (ask A for paths if unsure)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`shouldRestoreAfter`, go-live catch, `resolvePrepBunVersion`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`exportToFile`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (list methods)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (hermetic go-live and fixture patterns to copy)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (fetch and spawn stub patterns to copy)
- Implement-issue skill folder `ponytail.md` if present, else skip
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `scripts/deploy-core.ts` (two restore codes only), `scripts/libraries/wrangler-runner.ts` (`exportToFile` only), `scripts/libraries/cf-rest.ts` (three list methods plus R2 comment only), `scripts/libraries/emdash-profile.ts` (two message strings only), both test files (single writer this round). No prerequisites beyond the lane head.

- Restore runs only when `rollbackState` holds deleted records, so the added codes are no-ops for paths without deletes.
- Shim script shape: `#!/bin/sh` parsing its `--output` argument, writing fixed SQL bytes there, echoing a fake console URL. Chmod 0755.
- Pagination helper is local to cf-rest. Page loop only; do not touch the transport envelope.
- Bun mismatch test: package.json with `packageManager: bun@9.9.9`, spawn stub returning `0.0.0` for `cmd[0] === "bun"` and the pin for the wrangler binary.
- Message suffix is literal; keep the existing message head unchanged.

## 5. Do-not, reasons and exceptions

- Do not change behavior beyond the five findings. Unrelated edits risk new review findings. Exception: none, mismatch back instead.
- Do not weaken existing tests. Append new tests, replace only the exportToFile stdout-write test whose contract was wrong. Exception: none.
- Do not touch schemas, docs, frontmatter or hook tests. A owns those this round. Exception: none.
- Do not hit network, git remotes or Cloudflare. All external calls are stubbed or injected. Exception: none.
- Restated: scope stays inside the five findings because repair diffs are re-checked narrowly, tests stay additive because existing coverage certifies shipped behavior, docs stay with A because the review assigns them there, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Restore codes plus two go-live tests red then green (AC1).
2. exportToFile fix plus shim test replacing the old test red then green (AC2).
3. Pagination loops plus page-two tests red then green, R2 comment (AC3).
4. Three prep validation tests red then green (AC4).
5. Message suffixes plus substring assertions red then green (AC5).
6. Run both target test files plus changed tests, commit only this chunk.

Advisory size: about 5 files and under 24 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus both targeted test files. A runs the full suite and selftest separately.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, both target files pass, changed tests pass, and exactly the owned files are committed. Paste command results with test counts. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
