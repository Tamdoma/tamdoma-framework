# Evidence index — test-cleanup-emdash

Per-unit verdict tables, old-to-new mapping tables, and seeded-break red/green results. `u<N>-report.md` is the worker's final report extracted verbatim from its session transcript (paths listed below). `u{4,5,6}-temp/` are the worker worktree `.temp/` dirs copied before worktree removal and carry raw red/green logs. `lane/` holds A's own proof runs on the leaf branch. `check-repair-B/` holds B's F2 repair runs.

| unit | report | raw evidence |
|---|---|---|
| fleet-core (u1) | `u1-report.md` — verdict table, 7 seeded breaks SB1–SB7 with red/green counts | transcript only (`.temp` removed with worktree) |
| fleet-ops (u2) | `u2-report.md` — verdict table, tripwire/whitelist replacements B1–B2, D1–D3 | transcript only |
| fleet-install (u3) | `u3-report.md` — verdict table, breaks B1–B4 | transcript only |
| conversion-a (u4) | `u4-report.md` — verdict table, mapping table, seeded breaks A–C | `u4-temp/` raw logs; label-break red output also preserved in the session transcript |
| conversion-b (u5) | `u5-temp/` — `report-conversion-b.md`, `verdict-table.md`, seeded breaks SB1–SB5 | `u5-temp/` |
| launch-a (u6) | `u6-temp/` — `verdict-report.md`, `seed-*-{red,green}.txt`, `suite-final.txt` | `u6-temp/` |
| routes-content (u7) | `u7-report.md` — verdict table, seeded breaks M1–M4, overlap-deploy-core deletion evidence | transcript only |
| gates-spine (u8) | `u8-report.md` — verdict table, runner audit, D6 case output, spine repair red/green | transcript only |
| upgrade-misc (u9) | `u9-report.md` — verdict table, named-code replaces B1–B6, sweep line | transcript only |

## Transcript paths (source of the u{1,2,3,4,7,8,9} reports)

- u1 `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-test-cleanup-emdash-u1--/2026-10-03T10-11-58-702Z_01a1013f-c46e-7380-816d-bcbfb038ef84.jsonl`
- u2 `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-test-cleanup-emdash-u2--/2026-10-03T10-11-58-744Z_01a1013f-c498-7380-816d-bcc0fcd80247.jsonl`
- u4 `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-test-cleanup-emdash-u4--/2026-10-03T10-23-26-378Z_01a1014a-42aa-7380-816d-bcc5a6d6f976.jsonl`
- u3 `…-u3--/2026-10-03T10-11-58-754Z_01a1013f-c4a2-7380-816d-bcc25a13f9d8.jsonl`
- u7 `…-u7--/2026-10-03T11-38-05-707Z_01a1018e-9c0b-7380-816d-bccc7ea870d5.jsonl`
- u8 `…-u8--/2026-10-03T11-38-05-749Z_01a1018e-9c35-7380-816d-bccf24e2580c.jsonl`
- u9 `…-u9--/2026-10-03T11-38-05-687Z_01a1018e-9bf7-7380-816d-bccb944fe770.jsonl`

## Lane logs

- `lane/proof-conversion-final.log` — `bun test ./.claude/skills/dev-build-emdash/test/` → 347/0, exit 0, 1023.9 s (pre-F2-repair head `cf85ebd10`; post-repair conversion log is `check-repair-B/test-emdash-conversion.log`, 348/0).
- `lane/proof-{launch,content-fixes,gates-upgrade,e2e}.log` — per-area green runs at `cf85ebd10`.
- `lane/lane-dev-build-emdash-test{,2}.log` — the pre-`bun install` and post-install runs that surfaced the 4 transient/stale failures later resolved.
