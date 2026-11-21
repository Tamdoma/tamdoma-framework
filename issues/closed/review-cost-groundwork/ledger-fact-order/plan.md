# Plan: ledger-fact-order

## Decisions

- D1. `factNames` in `.claude/hooks/tests/agent-ledger.test.ts:100-102` returns `readdirSync(...).map((d) => d.name).sort()`. The order becomes fixed at the one helper every ordered comparison reads, so no caller needs a change.
- D2. No change to the agent-ledger code under test (design exclusion). No new test file: the existing case "criterion 2: recording while the state lock is held > all five recorders save under a held lock" is the criterion's proof, per the design's reading "the failing run on main is the red, the same run passing is the green".
- D3. The proof command sets `TMPDIR=/tmp`. `createTempProjectRoot` (`.claude/hooks/tests/harness/temp-project-root.ts:32`) uses `os.tmpdir()`, and akrogon runs export `TMPDIR=/var/tmp/akr-...` on btrfs, where the base passes. `/tmp` on this host is tmpfs (`df -T /tmp`), where the base fails.

No brief/design conflict. The design has no `Open for the plan:` questions. No credentials named. No model stage, no paid or live call.

## Read first

- `.claude/hooks/tests/agent-ledger.test.ts:100-102` (`factNames`), `:180-220` (the failing case)
- `.claude/hooks/tests/harness/temp-project-root.ts:29-35` (temp root under `os.tmpdir()`)
- `.claude/hooks/AREA.md` (test conventions, `bun test` from repo root)
- `docs/reference-index.md`

Gap: `learnings/LESSONS.md` holds no lesson on readdir order across filesystems.

## Interfaces

`factNames(dir: string): string[]` keeps its signature. Return value becomes sorted by default string order. Callers: `:141`, `:145`, `:206`, `:207`, `:552`, `:568`, `:606` compare a single-entry list with `toEqual`. `:148`, `:152`, `:155` use `toContain`. `:210-211` compares two entries in order. That last one is the failing comparison.

## Checklist

Wave 1 (serial-solo, one unit, A implements inline):

- U1. Owns `.claude/hooks/tests/agent-ledger.test.ts`. Shared test resource: none. Prerequisites: none. Change `factNames` per D1.

Docs: none affected.

## Criterion 1 observation

Criterion: recording facts under a held state lock saves all five recorders' facts in a result that does not depend on directory listing order, passing on this host with `/tmp` on tmpfs where it fails on main.

- Boundary: the real recorder driver processes (`recorder-once.ts`) writing fact files under a temp project root on tmpfs, read back by `factNames`.
- Before: on base `34b0efd19`, `:211` receives `['00000001.json', '00000000.json']` on tmpfs (reverse creation order) and fails.
- After: the same case passes on tmpfs.
- Failure it catches: an ordered assertion that holds only on filesystems that list in creation order.
- Command: `akrogon run-check --name ledger-tmpfs -- env TMPDIR=/tmp bun test --isolate ./.claude/hooks/tests/agent-ledger.test.ts`. The whole file runs so every other `factNames` caller is observed too.
- Size: seconds.
- Rerun trigger: any edit to `agent-ledger.test.ts`, `agent-ledger.ts` or the recorder fixtures.

Red on base (recorded at planning):

- `check red-base-ledger-tmpfs-1: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/ledger-fact-order/implementation/check-red-base-ledger-tmpfs-1-1795100729949-2395832.log` — fails at `agent-ledger.test.ts:211:24`, Expected -1 / Received +1.
- `check red-base-ledger-tmpfs-2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/ledger-fact-order/implementation/check-red-base-ledger-tmpfs-2-1795100730213-2395993.log` — same failure.
- Contrast on btrfs `TMPDIR` (base passes, so the default akrogon env hides the bug): `check red-base-ledger-1: 0 .../check-red-base-ledger-1-1795100723006-2392795.log`, `check red-base-ledger-2: 0 .../check-red-base-ledger-2-1795100723295-2393197.log`.

Conditions checked against D1:

- C1. "does not depend on directory listing order". D1 makes the helper's result a pure function of the set of names. Case: the planned command above. Its red under the violation (no sort, which is the base) is the recorded tmpfs red. The deliberate break for B: remove `.sort()` and the same command fails at `:211`.
- C2. The other callers must stay green. Traced reason they cannot break: single-entry lists are unchanged by sorting, and `toContain` ignores order. Observed by the same whole-file command.

## Verification

1. `akrogon run-check --name ledger-tmpfs -- env TMPDIR=/tmp bun test --isolate ./.claude/hooks/tests/agent-ledger.test.ts` exits 0.
2. Configured `cheap` check passes.
