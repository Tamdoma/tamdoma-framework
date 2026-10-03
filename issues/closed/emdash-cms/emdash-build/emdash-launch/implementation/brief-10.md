## 1. Goal
Repair B-F1 domain proof gap. C8 explicitly stops before human GitHub sign-in, but verifyGoLive returns on GO_LIVE_OAUTH_UNLINKED before required crawl/cache/purge. Execute permitted agent checks before evaluating human OAuth linkage without dropping the OAuth requirement for the full verifier.
## 2. Numbered acceptance criteria
1. Single valid setup admin lacking OAuth still executes real crawl, cache and L9 marker/revert checks, and ends with GO_LIVE_OAUTH_UNLINKED.
2. Actual agent-check failures remain reported and never appear successful.
3. Prior unsafe/incomplete site preconditions still halt mutation proofs.
4. No new bypass flag or success-shaped OAuth error. Minimal sequencing fix.
## 3. Read-first list
/home/ivan/.codex/skills/implement-issue/ponytail.md; .claude/skills/dev-build-emdash/scripts/verify-go-live.ts; test/go-live-checks.test.ts; subroutines/launch/go-live-checks.md; brief C8 and design agent-owned domain proof under authoritative leaf.
## 4. Change list and needed interfaces
Worktree /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u10 at 818d1d0b4d0d15cd15020465f0d102c010fec256. Own verify-go-live.ts, go-live-checks.test.ts and directly affected route doc. Cache worker owns firstboot/acceptance and kit files. No shared runtime or live mutation. Existing input includes domain, admin id, token, projectRoot, injected spawn/fetch/content dependencies. Current line473 returns before crawl479, cache490,purge555 when OAuth finding exists.
## 5. Do-not, reasons and exceptions
Never read, print or write .env/.env.*. No external mutation. No unrelated edits. Do not read review-A or contact other review seats. Commit only your unit with no co-author. Do not add mode flags, waive OAuth, change publication/lock semantics or weaken existing failure preconditions. Parent owns live proof. Reasons: C8 excludes human sign-in but C6 full verifier retains it, and early bad domain/site state should prevent mutation. Exception: parent revised brief only.
## 6. Ordered steps
Install frozen dependencies. Add smallest realistic caller-sequence regression where admin lacks OAuth and assert crawl/cache/purge actually run. Record red. Reorder OAuth evaluation after agent proofs while retaining failures and early site-precondition return. Green regression and existing suite. Commit. About 3 files, under 16 turns.
## 7. Commands
AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun test ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts; bun run hooks:parity; bun run contracts:verify. Parent runs full criterion proof and all configured checks.
## 8. Done-when, evidence and report
Return commit hash, red/green outputs, exact invocation/observable proof parent should use to discharge C8, and filled report:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
