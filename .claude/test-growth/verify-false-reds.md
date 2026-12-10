# verify-false-reds — test census reason

Areas touched: `.claude/hooks`.

The leaf rewrites the full-window stillness case in `stop-excluded-worker.test.ts` (a looping writer and a preload-delayed stop start, same case name and assertion): +9 lines. `capture-failure-mode.test.ts` and `pitch-capture-cleanup.test.ts` each delete `AKROGON_EVIDENCE` around their outside-run-check default-root proofs so those proofs keep proving the mkdtemp default when the suite runs under run-check: +3 and +5 lines, no case added. Total `.claude/hooks` test growth +17 lines.
