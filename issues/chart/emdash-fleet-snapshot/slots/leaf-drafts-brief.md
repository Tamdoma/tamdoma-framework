# Leaf draft review (slots B and C)

You are an implementer reading one draft task contract before it is handed off. Find what would make you guess, contradict the code, or fail to pass. Read only. Do not edit the drafts or any repo file.

## Drafts
Folder: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/leaf-draft/emdash-fleet-snapshot

- ISSUE.md
- backup-real-layouts/{brief.md,design.md,readiness.yaml,state.yaml}

## Context
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-snapshot (CHART.md, INTAKE.md "Split and proof", forks/fts5-export.md Taken and the three Probe records at its end). The Taken text and the Split and proof answer are the operator's decisions. Do not reopen them.
- The design proposes one narrowing of the operator's "re-records" (see its Standing design section). Say whether you agree, and if not, what the leaf could do within standing design instead.
- Standing design rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Repo at d8815709c: /home/ivan/Work/infra/tamdoma/framework. Main surfaces: `.claude/skills/admin-emdash-fleet/scripts/{backup-site.ts,run-restore-drill.ts,export-tool.py}`, `.claude/skills/admin-emdash-fleet/test/`, `.claude/skills/_shared/scripts/{recording-replay.ts,recording-capture.ts}`, `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`, `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/`.

## Check for
1. A done-criterion that cannot be proven as written, or that a correct implementation could fail.
2. A What line or criterion that contradicts the Taken text or the code (cite path:line).
3. A gap the implementer must guess at that is not listed under Open for the plan.
4. A live-run criterion (7, 8) that the existing machinery cannot run, or that needs machinery the leaf would have to build.
5. A case the criteria miss that would let #196 or #197 come back, for example an old whole-export backup the drill can no longer restore.

## Return
Write to exactly this path, and do not overwrite any other file:
- Slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-snapshot/slots/leaf-drafts-B.md
- Slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-fleet-snapshot/slots/leaf-drafts-C.md

Format: one line per disagreement, coded F1, F2 and so on, each naming the draft file and line, what is wrong, the evidence (path:line), and the change you propose. If you find nothing, write "No disagreement." Keep it short.

## Limits
- Never open, print, grep or list `.env` or `.env.*` files. Use `--exclude='.env*'` on any grep.
- Do not read `.spec/orchestrator`.
- Make no outside calls, no Cloudflare calls, start no dev server and make no commits.
