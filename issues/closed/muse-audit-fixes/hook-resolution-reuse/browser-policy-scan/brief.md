# Brief: browser-policy-scan

## What
`.claude/hooks/infrastructure/default-browser-policy.ts` walks each root (`.claude/skills`, `.claude/workspaces`, `.claude/workflow`, `.claude/browser-packs`, `.claude/docs`) once per scan and derives every candidate and instruction-surface list by filtering the cached listing, keeping dedupe and sort so membership and order are identical. In `.claude/hooks/infrastructure/browser-policy.ts` the two identical token regexes become one `BROWSER_TOKEN_PATTERN` used by both classifiers.

## Why
Audit P5, S13: the skills tree is walked three times and other roots twice; one regex is written under two names.

## Done-criteria
1. An fs spy in `.claude/hooks/tests/default-browser-policy.test.ts` shows one directory walk per root per scan.
2. Candidate and instruction-surface sets and order equal the pre-change results on the fixture tree (snapshot captured before the change); allowlists and force-scan behavior unchanged.
3. browser-policy.test.ts and browser-path-policy.test.ts pass; grep shows one token regex literal.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
