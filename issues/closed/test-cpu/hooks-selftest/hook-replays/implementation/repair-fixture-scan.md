# Restored driver seeds and remaining deletion scan

Repair commit: `33d6a1932`.

Before: 21 client-voice-spine input files absent despite retained capture seed readers. After: all 21 present and byte-identical to reviewed base `3f0cf70f7985a0e2685fbdd174220f32b6006aa9`. Source-reader traces remain capture-local.ts:248,262, capture-research.ts:64,272 and capture-stage-4-pitch.ts:80-84,219.

Remaining deleted paths, searched by basename with git grep -n -F over surviving test and fixture-script TypeScript:

- .claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-a2-posttool.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-a2-pretool.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-a2-subagentstop.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-b-posttool-failure.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-b-pretool.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-d-posttool.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-d-pretool.json — no surviving test/script literal reader
- .claude/hooks/tests/fixtures/subagent-stop-completion/run-d-taskstop.json — no surviving test/script literal reader

Full hooks:selftest after restoration: 3715 pass, 0 fail. Fresh timing proof is recorded in report.md.
