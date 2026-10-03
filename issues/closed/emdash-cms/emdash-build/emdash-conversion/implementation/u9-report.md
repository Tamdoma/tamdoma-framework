# U9 worker return (landed as lane commit e6586147b)

Commit: 0fc131173bc47abd59abbbf3db0a7bddbc64bc55 (cherry-picked clean)

## Delivered (brief-9 C1-C5 hold)

- `scripts/spine.ts`: `SPINE_STAGES` ordered `{name, owner, run}` list; `run(prevOutput, ctx)` returns `{output, source, cleanup?}`. Stage `conversion` runs the six real CLIs on a scratch fixture copy; stage `local-import` boots a second local EmDash (`emdash-dst-<ts>`), dev-bypass `?token=1&content=0`, then module-imports `runSiteImport`. Report written even on failure (`{name, owner, mode: "real", source, error?}`); exit 1 names the failed stage.
- `test/spine.test.ts`: broken-run test (C3) + full-run test (C2, C4).
- Owner value used is the leaf slug `emdash-conversion` (CHART table shows `L7 emdash-conversion`; slug form kept for L8/L9 swap precision). Accepted by A.

## Evidence (worker-pasted)

- `bun test test/spine.test.ts`: 2 pass, 44 expects, 70.7s wall (broken 10s, full 61s).
- `bun run spine:emdash`: `spine: ok stages=2`, 61.3s wall; import receipt `state:complete`, `verification:verified`, `receiptDigestValid:true`.
- Committed fixture sha1 tree hash identical before/after (C4).
- hooks:parity 17 pass; contracts:verify ok (pre-existing unrelated warnings); hooks:typecheck clean.

## Limitations (accepted)

- `--break-fill-seed-collection` flag exists solely for the C3 proof.
- Scratch copies/reports persist under `os.tmpdir()` by default (`--scratch-root`/`--report` override).
- Stage 2 server stops at runner end; token stays in memory, never in the report.
- One-time shared-state repair noted: browser-core pin `adapter_path` rewritten to the u9 worktree's `cdp-core.mjs` (worktree-scoped pin conflict, not spine code).
