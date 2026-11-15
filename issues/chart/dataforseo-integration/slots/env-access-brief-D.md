# Brief for slot D: .env.example access (side consult, not a chart exchange)

Operator 2026-11-14, verbatim: "consult with slot d to Help you get the most elegant solution there is to this."

## Goal

Claude seats (Claude Code sessions in this repo, including you) must be able to Read and Edit the repo-root `.env.example`, while every real env file stays blocked: `.env`, `.env.local`, `.env.production`, and odd names that exist on this machine like `.env.agency` and `.env.clinique-la-roya`. Find the most elegant way to get there: fewest moving parts, no weaker protection, obvious in a year.

## Current state (restored, unchanged in git)

- `~/.claude/settings.json` deny and the committed, framework-shipped `.claude/settings.json` deny both hold `Read(**/.env)`, `Read(**/.env.*)`, `Edit(**/.env)`, `Edit(**/.env.*)`, plus Bash denies like `Bash(cat */.env*)`, `Bash(grep * */.env*)`, `Bash(sed * */.env*)`, `Bash(cp */.env*)`.
- Deny beats allow at every settings level, so an allow rule or `settings.local.json` cannot carve out `.env.example`.
- The operator copied the file to `issues/chart/dataforseo-integration/slots/env-example-snapshot.txt` so A can read it today. Editing still needs a real fix (the dataforseo-integration chart tidies `.env.example`).

## What A tried (2026-11-14, dummy files in a repo folder, all since deleted)

1. Replace `.env.*` with `.env.[!e]*`, `.env.e[!x]*`, `.env.ex[!a]*`. Result: `.env.local` and `.env.production` readable, `.env.e2e`, `.env.export`, `.env.example` denied. Looks like `!` is not negation inside `[...]`, just a literal.
2. Same with `[^e]` and so on. Same result, but reads of the same file names may have been cached by the Read tool, so this test is unreliable.
3. Positive ranges `.env.[a-df-zA-Z0-9_.-]*`, `.env.e[a-wyzA-Z0-9_.-]*`, `.env.ex[b-zA-Z0-9_.-]*`. Fresh names `.env.staging`, `.env.dev`, `.env.edge` and even `.env.exampletwo` were all denied, which no pattern explains. The cause is unknown (stale reload, a different matcher, or the error "File is in a directory that is denied by your permission settings" pointing at directory-level matching).
4. Ruled out: a list of known secret names, because names like `.env.agency` exist and a list would miss them. Also a PreToolUse hook replacing the deny rules (A's view: more moving parts, fails open unless `onFailure: block`). Challenge this if you disagree.

## Ask

1. Find out how Claude Code actually matches `Read(...)` / `Edit(...)` path rules: glob library, whether `[...]`, negation and extglob like `!(example)` work, and whether rules hot-reload. Use primary sources: the installed bundle under `~/.local/share/mise/installs/claude/latest/` and the official docs (code.claude.com/docs settings/permissions). Cite file and line or URL.
2. Propose the most elegant solution, the recommended one first, with what it could break or invite later. Options are open: a pattern that really works, a different file layout (for example renaming the template so no `.env.*` rule touches it, and what that would break in `verify-secret-env-index`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, and any other readers), or something A has not thought of.
3. If you test, use only dummy files you create in a fresh folder under `issues/chart/dataforseo-integration/slots/`, use fresh file names for every test, delete them afterwards, and say how you ruled out caching.

## Hard limits

- Never open, print or copy a real env file. Only `.env.example` content, through the snapshot above.
- Do not edit `~/.claude/settings.json`, `.claude/settings.json` or `.claude/settings.local.json`. Propose only. A applies the change.
- No commits.

## Output

Write `issues/chart/dataforseo-integration/slots/env-access-D.md`: the matcher facts with sources, the recommendation, alternatives with why they lose, and the exact rule or file change. Plain short sentences. Then stop.
