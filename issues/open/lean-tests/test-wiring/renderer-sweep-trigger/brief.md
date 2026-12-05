# Brief: renderer-sweep-trigger

## What

Add one gate script that decides whether the frozen renderer version sweep runs in merge verify, and route verify through it: `test:renderer-expectations` and the earlier-version closure-hash loop of `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (its criterion 6) move behind the gate, while the newest-version (`RENDERER_VERSION`) closure and binding cases stay in default verify. The sweep runs when the diff from `AKROGON_BASE` touches `renderers/`, an expectation file, or any file in the import closure of `record-expectations.ts` computed at run time; when the running Bun version is missing from any renderer version's `runtimes.json`; or when the base is unset or the diff fails. Consumes from `verify-pin-unlock`: the on-demand list that lets `test:renderer-expectations` leave `framework:verify:rest-d` while its file stays.

## Why

The frozen sweep runs on every merge today (flaky 3a). Commit 1aceeb0dc7 (2026-11-04) shows a real fix touching only `record-expectations.ts` and expectation files, so the gate follows the sweep's inputs (D1 correction) with no hand list (B6).

## Done-criteria

1. With a scratch change under `renderers/`, the sweep runs.
2. With a scratch change only to an expectation file, and with one only to a file `record-expectations.ts` imports indirectly (for example `_shared/libraries/site-design`), the sweep runs.
3. With base and head holding identical renderer files and the gate told a running Bun version that one version's `runtimes.json` does not list, the sweep runs.
4. With no trigger path changed and the running Bun listed everywhere, the gate prints one line naming the base and skips the frozen sweep, exit 0.
5. With `AKROGON_BASE` unset or naming an unknown ref, or the diff failing, the sweep runs (fail closed).
6. On an unchanged diff, the run records the frozen sweep skipped and the newest-version closure and binding checks and the satellite end-to-end run still scheduled; separately, those newest-version binding checks run against a scratch copy with a broken site-address binding fail (recorded).
