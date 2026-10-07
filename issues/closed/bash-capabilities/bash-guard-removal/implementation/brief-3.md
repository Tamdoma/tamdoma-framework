# Brief 3: doc alignment for the Bash guard removal

## 1. Goal

Remove claims about Bash PreToolUse enforcement from docs that now describe removed behavior. Plan decisions D11-D12. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-guard-removal-u3` (you are in it).

## 2. Numbered acceptance criteria

1. `git grep -in "bash" .claude/workflow/orchestrator.md .claude/docs/architecture.md .claude/docs/validation.md .claude/docs/browser-default.md .claude/hooks/README.md` shows no statement that Bash commands are blocked, classified, or restricted by a framework PreToolUse hook.
2. Statements about Write/Edit/Skill/Read enforcement and `settings.json` permission deny lists remain intact.
3. `git grep -in "spec-bash\|pretool-bash\|guard" .claude/skills/dev-lens-connector/` shows no sentence prescribing a workaround for the removed guard; report any found verbatim instead of deleting silently.
4. No file other than the five listed docs and (only if needed) dev-lens-connector subroutine docs is touched.

## 3. Read-first list

- Each target file at the named lines (below).
- `ponytail.md` in the implement-issue skill folder (read it).

## 4. Change list

- `.claude/workflow/orchestrator.md` ~:36 — the sentence "Skill output trees (`deliverables/`, `logs/`, `qa/`, `browser-automation/` under `.spec/`) accept only the listed read-only commands and trusted `.claude/` runners through Bash; all other writes go through Write or a Skill." → rewrite to state writes go through Write or a Skill (Bash restriction gone).
- `.claude/docs/architecture.md` ~:80 — identical sentence in the Hooks section; same rewrite.
- `.claude/docs/validation.md` ~:71-75 — remove the paragraph "The Bash PreToolUse adapter applies the same path decisions to literal redirection, heredoc targets, `tee`, `cp`, and `mv`…" and the static-boundary sentence that follows if it only describes Bash classification; keep the Write/log reachability scope and the Write/Edit/Skill protocol-failure sentences. In the next paragraph's list "Enforcement-bearing Write/Edit, Skill, and Bash adapters" drop "and Bash" (the lease observer is observational, not enforcement).
- `.claude/docs/browser-default.md` ~:109-131 — drop the Bash bullet in the runtime-enforcement list and the "bounded mechanism classifier" paragraph describing Bash segment classification; keep `Skill`/`Agent` enforcement, MCP/static coverage, WebFetch allowance, and lifecycle-gate precedence. Update the closing line "Blocked Bash and Skill invocations emit `browser-path-policy`…" to name Skill/Agent only.
- `.claude/hooks/README.md` ~:39,186 — the tree comment `# Scaffolding command guard` next to `pretool-bash-astro-init.ts` → rename the file line to `pretool-bash-lease.ts` with a `# Session lease refresh (non-blocking)` comment; the example `PreToolUse` matcher list mentioning `"matcher": "Bash"` stays accurate only if the example still shows a Bash matcher — it may stay since the matcher still exists; remove it only if the example implies enforcement.
- `.claude/skills/dev-lens-connector/subroutines/connectors/*.md` and `SKILL.md` — grep only; publish/pull/resolve already state staging under `<deliverable_dir>/_lens-publish/round-NNN/` and review-state writes via `scripts/libraries/review-state.ts` inline code. Edit only if a sentence prescribes a workaround for the removed Bash guard; otherwise leave untouched.

Owned paths: the files above only. No tests, no source, no `checksums.json`.

## 5. Do-not, reasons and exceptions

- Do not rewrite docs beyond the removed-Bash claims — minimal diff; the design lists these exact lines.
- Do not touch `learnings/LESSONS.md` or history files — history stays.
- A doc claim about the removed guard found outside the listed files is a mismatch — report it with the path and line, do not expand scope.
- Keep every retained enforcement claim (Write/Edit lanes, Skill/Agent browser policy, permission denials) verbatim where unrelated to Bash.

Restated: scope is the five named docs plus a grep check of dev-lens-connector; anything bigger is a mismatch back to A.

## 6. Ordered steps

1. Grep each file for `bash`/`guard`/`classifier` to find every affected line.
2. Apply the edits per file.
3. `git grep` sweeps for criteria 1-3.

Advisory size: ~6 files, under 20 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062`. Doc-only edits — if these fail for unrelated reasons, report the pasted output rather than fixing out of scope.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted grep outputs. One commit on this detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
