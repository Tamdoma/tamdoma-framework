# Brief 1: batch join fails on unmatched keys + unrendered-key log contract

## 1. Goal

Criterion 1: `dev-assemble-batch` joins content to templates on page slug and lists every unrendered key in its log; a fixture with one unmatched key fails. The join is `make-batch-handoffs.sh` (batch `unit_ids` → manifest `units[].unit_id`, where `unit_id` is the page slug). Today unmatched ids are silently dropped.

## 2. Acceptance criteria

1. `make-batch-handoffs.sh` exits non-zero and prints each unmatched key when a batch `unit_ids` entry has no manifest `units[].unit_id` match. No handoff is written for that run.
2. Manifest `units[].unit_id` values absent from every batch's `unit_ids` print a warning naming each unassigned unit (non-fatal; repair rounds may intentionally leave units unbatched).
3. `dev-assemble-batch/SKILL.md` documents: joins to shared datasets key on slug/id, never display label; every conditional nugget in a section's writer output renders or is listed under an `Unrendered keys` log section with the component prop it needs.
4. New fixture test in `.claude/hooks/tests/batch-scripts.test.ts` proves criterion 1 red→green.

## 3. Read-first list

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` (the join: `select(.unit_id as $u | $ids | index($u))`)
- `.claude/hooks/tests/batch-scripts.test.ts` (fixture pattern: `writeFixture`, `run`, `emittedHandoffs`)
- `.claude/skills/dev-assemble-batch/SKILL.md` (log format block)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (unit_id = page slug contract)
- `implement-issue/ponytail.md`

## 4. Change list

- `make-batch-handoffs.sh`: before emitting handoffs, compute `dangling = batch unit_ids − manifest unit_ids`; if non-empty, print `make-batch-handoffs: unmatched unit_ids: <ids>` to stderr and `exit 1`. Compute `unassigned = manifest unit_ids − all batch unit_ids`; print `make-batch-handoffs: warning: unassigned manifest units: <ids>` to stderr, continue.
- `batch-scripts.test.ts`: add a test writing an assignments fixture with one `unit_ids` entry (`ghost`) not in the manifest; assert exit ≠ 0, stderr names `ghost`, and no new handoff file was emitted. Add a second case where a manifest unit is in no batch; assert exit 0 and stderr warning names the unit.
- `dev-assemble-batch/SKILL.md`: add a "Joins and unrendered keys" rule — dataset joins key on slug/id never display label; the log format gains `- Unrendered keys: <key> -> <component prop needed>, one per line, or "none"`.

## 5. Do-not

- Do not change the join key or manifest schema; `unit_id` is already the slug.
- Do not make unassigned manifest units fatal — repair rounds legitimately re-run subsets.
- Do not touch `make-repair-handoffs.sh` or `sync-manifest.sh`.
- Return a mismatch instead of widening scope; exception is a revised brief from B.

## 6. Ordered steps

1. Add the failing fixture test to `batch-scripts.test.ts`; run it, confirm it fails against the current script (red).
2. Edit `make-batch-handoffs.sh` (dangling → exit 1; unassigned → stderr warning); rerun the test (green) plus existing tests.
3. Edit `dev-assemble-batch/SKILL.md` log contract + join rule.
4. Run the commands in §7.

Advisory size: ~3 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=cfd5029ca21fc0681076b438ac56f8f443f2d183 bun run hooks:parity && bun run contracts:verify`
`bun test --isolate .claude/hooks/tests/batch-scripts.test.ts`

## 8. Done-when, evidence and report

Script fails on the dangling fixture naming the key, warns on unassigned units, all batch-scripts tests pass, SKILL.md carries the join rule and `Unrendered keys` log line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
