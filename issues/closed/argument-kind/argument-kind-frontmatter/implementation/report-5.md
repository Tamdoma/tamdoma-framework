# Brief 5 report: live two-lane acceptance matrix

All six scenarios ran on the required lanes against a verbatim scratch copy. PASS.

Scratch: /tmp/argument-kind-acceptance/ (cp -a .claude + integrations, git init, trust accepted). CLI: /home/ivan/.local/bin/claude 2.1.276, --model haiku, --dangerously-skip-permissions. Valid fixture copied from pretool-skill-baseline.json.

## Matrix

| # | Lane | Command (in scratch) | Result | Evidence |
|---|---|---|---|---|
| S1 empty positional | /command | claude -p /admin-satellite-help | Body runs, command table, no bang-line or inject-context error. Prompt shows empty substitution. | evidence/s1-command-empty-positional.txt, evidence/s1-stream.jsonl |
| S2 name positional | /command | claude -p /admin-activate-workspace website | ACTIVATED, workspace created. Prompt shows Validate website (name reached body). Ghost-name run BLOCKED at body validation, no startup failure. | evidence/s2b-command-name-positional-website.txt, evidence/s2-stream.jsonl, evidence/s2-command-name-positional.txt |
| S3 valid repo-relative | Skill | Skill test-verify args=.spec/orchestrator/handoffs/test-verify.json | Skill called, task_started prompt has Handoff first with fixture JSON, then Principles. Zero Is a directory in stream. | evidence/s3-skill-repo-relative-stream.jsonl |
| S4 valid marker-rooted | Skill | Skill test-verify args=/.spec/orchestrator/handoffs/test-verify.json | Same as S3 with marker-rooted args. Handoff first, no Is a directory. | evidence/s4-skill-marker-rooted-stream.jsonl |
| S5 missing /command | /command | claude -p /admin-create-resume-state .spec/orchestrator/handoffs/does-not-exist.json (stream-json verbose) | local-command-stderr: inject-context handoff file missing naming full path. Text result empty (0 turns, host behavior). | evidence/s5-command-missing-stream.jsonl |
| S5 missing Skill | Skill | Skill test-verify args=.spec/orchestrator/handoffs/does-not-exist.json | PreToolUse BLOCK handoff-invalid naming path, 0 task_started. | evidence/s5-skill-missing-stream.jsonl |
| S6 malformed /command | /command | claude -p /admin-create-resume-state .spec/orchestrator/handoffs/malformed.json (stream-json verbose) | local-command-stderr: inject-context handoff file malformed naming full path. | evidence/s6-command-malformed-stream.jsonl |
| S6 malformed Skill | Skill | Skill test-verify args=.spec/orchestrator/handoffs/malformed.json | PreToolUse BLOCK handoff-invalid naming path, 0 task_started. | evidence/s6-skill-malformed-stream.jsonl |

Lane coverage: /command S1 S2 S5 S6, Skill S3 S4 S5 S6. Exceeds minimum (Skill needed only one of S5/S6).

Fixtures: .spec/orchestrator/handoffs/test-verify.json (valid handoff-v1), malformed.json, does-not-exist.json (never created). Handoff /command used admin-create-resume-state (user-invocable handoff); test-verify is not user-invocable so slash probe uses the invocable skill.

## Section 8

Changed files and reasons: none in worktree (read-only). Scratch and evidence under /tmp/argument-kind-acceptance/. This report file only.

Tests run:
- Matrix above, 8 runs, all PASS.
- AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65 bun run hooks:parity -> 14 pass, 0 fail.
- bun run contracts:verify -> contracts: ok (pre-existing warnings only).

Known limitations:
- S3/S4 opus subagents ran past 90-180s timeouts; startup evidence (Handoff first) captured in task_started prompt before timeout. Scratch has no build artifacts, verification cannot complete there. Expected.
- Haiku once said no target for S2 despite prompt containing Validate website; rerun ACTIVATED. Substitution proven in prompt; model flaky, not framework failure.
- /command invalid handoffs return empty text (0 turns); inject-context path error appears only in stream-json verbose as local-command-stderr. Host behavior.

Unverified criteria: none.
