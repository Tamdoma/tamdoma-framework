# Grant draft 2: leaf triage-rule-table (chart spider-triage-rows)

Status: approved by the operator 2026-10-21 in pane wA:pMT, answer "approve grant 2, remove". It replaces [grant-draft.md](grant-draft.md), whose effects and stop line understated what the named driver does (B's leaf review F1, [leaf-review-B.md](leaf-review-B.md)). Principal, account, credential, targets, the single covered operation and the run bound are unchanged. Only effects, stop line and the destination rule are wider.

- principal: the leaf's implementing seat, running `bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` in its leaf worktree on this host
- account: the host's Claude Code login used by the `claude` CLI (2.1.306); the driver strips `ANTHROPIC_API_KEY`, so no API key is used
- credential: Claude Code OAuth login held by the `claude` CLI on this host (name only, no value)
- targets: `claude-sonnet-5-5` (parent, medium) and `claude-opus-5-5` (child pin, high) through `claude -p`
- fixtures: none outside the host; the replay consumer under `<worktree>/.temp/triage-rule-edges/` is local scratch
- operations: `capture-page-inventory-ingest.ts --manifest .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/manifest.json --dest .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges`, only this manifest and destination
- effects, each an existing behavior of the unchanged driver:
  1. deletes and rewrites the named recording destination and `<worktree>/.temp/triage-rule-edges/` before each run
  2. adds a `hasTrustDialogAccepted` entry for the consumer path to `~/.claude.json` and removes that entry (and its sub-paths) at cleanup, other entries preserved
  3. runs `bun install --frozen-lockfile` in the consumer, which may read from the npm registry and writes the local bun cache
  4. leaves the child session transcript under `~/.claude/projects/<consumer-path slug>/`; the driver copies it into the recording
  5. paid model usage on the operator's Claude plan, about 10 minutes per run (570 s measured 2026-10-21)
  No public, billing-account, DNS or remote retention effects.
- cleanup after each run: `.temp/triage-rule-edges` removed and checked absent with `ls`; the consumer entry checked absent from `~/.claude.json` with `grep -c`; the host transcript directory removed and checked absent with `ls`
- bounds: at most 3 runs (initial plus 2 re-records after repairs), one at a time
- stop_line: no other manifest or destination (re-capturing an existing recording needs a new grant), no other model launch, no API key use, no change to the driver, no network target besides the Claude service and the npm registry read by the named install
- lifetime: until the leaf is merged or closed
