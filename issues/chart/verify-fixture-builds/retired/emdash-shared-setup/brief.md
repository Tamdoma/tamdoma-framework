# Brief: emdash-shared-setup

## What

Measure where the surviving emdash tests spend their time, then share only setup that two or more tests read unchanged, or change nothing. The surviving tests are the `dev-build-emdash` tests and the `dev-build-astro/test/emdash-kit` tests, after `emdash-trim-area`.

- Measure per heavy file: seconds in copy, install, convert, fill, build, server start and crawl. Name the setups whose inputs are identical across tests or files. Measure in implement with scratch timing that is never committed (B H4, D F6).
- Share a setup once per run when the implementer judges the saving worth the change:
  - inside a file, by `beforeAll`;
  - across files in one lane, by a snapshot built once under a lock in an owned per-run directory, copied privately to each consumer.
  Servers, ports, `.wrangler/state`, `.emdash/` and production build output (per-origin) are never shared. Changes stay in emdash test files and their own helpers. `_shared/libraries/fixture-install` is not changed: sharing happens at the emdash call sites (B H2, C, D F7).

Consumes:
- from `emdash-trim-area`, the surviving emdash and emdash-kit test files;
- from `verify-lane-ledger`, per-member run counts and CPU. When the ledger has no rows yet, the 398-land would-skip projection (emdash 51-68%, B's estimate, not measured post-trim frequency) (D F7).

## Why

Operator 2026-12-05: "V2 yes". The emdash lane is 30% of measured test time and sets the merge's wall time whenever it runs. No test builds an untouched fixture twice, and the cost sits in about 36 heavy tests in 11 files (map-merged.md V2). So any saving is in setup that several tests read unchanged. Signpost 5a: measure after the trims and after V3's ledger.

## Done-criteria

1. Before the first code commit and before any paired run, a dated `## Implementation notes` section of plan.md records the implementer's choice, with its reason (B H4):
   - the phase measurement per heavy file;
   - the identical-input setups;
   - either the minimum median CPU-seconds saving the change must reach, or "no change" with the reason.
   The implementer decides, from the measurement. B reads the choice, and that its time precedes the first code commit.
2. When a change is made, interleaved paired runs of the affected test files' own `bun test` invocation, on one pinned base, show the same first-run test names and outcomes before and after, and a median CPU-seconds saving at least the recorded minimum (B H1, H5). The runs:
   - at least 3 each way;
   - each in `systemd-run --user --scope --slice=akrogon.slice` with a fresh `TMPDIR` and a fresh owner directory the wrapper creates and removes;
   - each reading its own `cpu.stat` before exit and returning the run's own exit status;
   - no land live.
3. When a change is made, a shared setup is rebuilt when one of its inputs changes, and a defect planted in a shared input turns the consuming tests red (B H3, D F6).
4. When a change is made, consumers of a shared setup do not see each other's changes. Each gets a private writable copy.
5. When a cross-file snapshot is made, it is written only into an owned per-run directory: akrogon's `TMPDIR` when `AKROGON_RUN` is set, or the directory named by the owner variable the plan names, which its caller creates and removes. Without an owner, cross-file sharing is off and nothing is left after the run (C).
6. The diff changes only emdash test files and their own helpers. No shipped kit code, product scripts or `_shared` libraries change.
7. When plan.md records "no change", the report holds the measurement and the branch has no commits ahead of its base (C).
