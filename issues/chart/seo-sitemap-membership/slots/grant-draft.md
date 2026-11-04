# Grant draft: sitemap-membership-mapper (awaiting operator approval)

Covers the leaf's paid model launches. Nothing runs before the operator approves.

- principal: the leaf's implementing seat, running `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` in its leaf worktree on this host
- account: the host's Claude Code login used by the claude CLI; the driver strips ANTHROPIC_API_KEY, so no API key is used
- credential: Claude Code OAuth login held by the claude CLI (holder: host)
- targets: claude-sonnet-5-5 (parent, medium, driver `LAUNCH`) and claude-opus-5-5 (child pin, high, test-audit-technical-seo SKILL.md) through `claude -p`
- fixtures: none
- operations: `capture-page-inventory-ingest.ts --manifest .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/manifest.json --dest /tmp/sitemap-membership-capture/triage-rule-edges` from the clean, committed leaf worktree; after success the canonical recording directory `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges` is replaced by the complete generated directory; only these paths
- effects: before each run the driver deletes the temporary destination and the worktree's .temp/triage-rule-edges; the consumer is a git archive of the leaf HEAD (an uncommitted tree refuses); on success it removes the replay consumer and its ~/.claude.json trust entry; host Claude transcripts remain; a failed run can leave the consumer, evidence and trust entry; bun install --frozen-lockfile in the consumer may read the npm registry and writes the bun cache; copying the generated recording replaces the canonical recording directory; paid model usage on the operator's Claude plan, about 10 minutes per run; no public, billing-account, DNS or remote retention effects
- bounds: at most 3 runs (initial plus 2 re-records after repairs), one at a time; an invocation that fails before model launch with no session ID does not count; lifetime until the leaf is merged or closed
- stop_line: no other manifest, destination or recording directory, no other model launch, no API key use, no change to the driver, no network target besides the Claude service and the npm registry read by the named install

Same shape as the approved grant in issues/closed/spider-triage-rows/triage-rule-table/readiness.yaml (operator, 2026-10-21).

Reply in the door pane: `approve sitemap grant`, or your changes.
