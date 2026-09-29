# Brief 5: runbook legacy rebuild section

## 1. Goal

Plan D11: the satellite-network runbook tells an operator resuming an old-contract network how to clean-rebuild and re-audit, and states #53 stays open otherwise. Covers C8.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/satellite-network/runbook.md` gains a `## Legacy Old-Contract Rebuild` section placed immediately after the `## Resume And Force Reset` section, containing: clean `07-build/`; rerun `per-site-build`, `per-site-dom-anonymize`, `per-site-audit` on this release; deploy only after preflight passes; `#53 stays open for any old output not rebuilt and re-audited this way`.
2. No other runbook text is reworded.

Trivial doc addition: no test needed.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/runbook.md` (`## Resume And Force Reset` section)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the runbook's existing short imperative sections with one fenced command block at most.

## 4. Change list and needed interfaces

- Edit exactly one file: `.claude/workspaces/seo/satellite-network/runbook.md`.
- Insert after the Resume And Force Reset section (before `## Partial Deploy Recovery`). Suggested wording (equivalent wording accepted): a paragraph stating the section applies when resuming an old-contract network built before this release, then numbered steps (remove the site's `07-build/` outputs; rerun `per-site-build`, `per-site-dom-anonymize`, `per-site-audit` on this release; deploy only after the deploy preflight passes), then the sentence `#53 stays open for any old output not rebuilt and re-audited this way.`
- No interfaces needed.

## 5. Do-not, reasons and exceptions

- Do not reword other sections: unrelated churn breaks review diffs. Exception: none.
- Do not document new-network behavior here: new networks never run the legacy path. Exception: none.
- Do not change scope or interfaces: return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: no rewording because clean review; legacy-only because new networks differ; mismatches go back to B unless B revises the brief.

## 6. Ordered steps

1. If `node_modules` is absent in the worktree root, run `bun install` once.
2. Insert the section per criterion 1 (criteria 1, 2).
3. Run `git diff --stat` and confirm only `runbook.md` changed.
4. Run the section 7 command.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-2 hold and the section 7 command passes. Paste the `git diff --stat` output and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
