# FTS5 export fork (slots B and C)

You are an independent charting peer. Form your own view of one fork. Read only. Do not edit any repo file.

## Inputs
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-snapshot (CHART.md, INTAKE.md with seeds #196 and #197 verbatim)
- Fork: forks/fts5-export.md in that chart
- Carried lock: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md, section Taken (3a: fakes of version-pinned outside tools replay recorded real answers keyed to the pin; 4a: check what exists outside the route before any real change). The Taken text is the operator's decision. Do not reopen it.
- Standing design rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Repo at HEAD d8815709c: /home/ivan/Work/infra/tamdoma/framework. Skill: .claude/skills/admin-emdash-fleet

## Question
Does the backup export search tables per table without mutation, or drop and recreate the FTS tables? Also: how does a restore get working search back, and how does the restore drill prove it?

## Return
For each option you see:
1. What it does, in one or two plain sentences.
2. Deterministic or AI-judged, rough cost and speed (label guesses as guesses).
3. What it breaks or invites now and over the site's lifetime.
4. Evidence: path:line for this repo and for EmDash or wrangler source, or a named outside source with date checked. Mark anything from memory as model knowledge.
Then: your recommended option and why, the real calls that must be probed before handoff (exact command and what it proves), and any material question this fork leaves open.

Write to exactly this path, and do not overwrite any other file:
- Slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-snapshot/slots/fts5-B.md
- Slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-snapshot/slots/fts5-C.md

Keep it short.

## Limits
- Never open, print, grep or list `.env` or `.env.*` files. Use `--exclude='.env*'` on any grep.
- Do not read `.spec/orchestrator`.
- Make no Cloudflare calls, no outside writes and no commits. Web reading is fine.
