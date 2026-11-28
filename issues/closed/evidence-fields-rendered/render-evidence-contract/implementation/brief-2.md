## 1. Goal
U2, wave 1. Implement D3: one committed hash submode that computes exactly what assembly accepts.

## 2. Numbered acceptance criteria
1. C3: `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts hash-final-body <spec_path> <body_path> <evidence_path>` prints JSON `{final_body, hash}`, no writes. Real assembler accepts that hash. For draft, reinject the body client link honoring `client_anchor_text`. For swap, hash the already published Markdown without reinjection. A matching draft refusal omits its link; a page without a body-position client link injects nothing.
2. Ordinary two-argument assembly keeps existing output and checks, and its existing assembly cases still pass.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`, `.claude/skills/write-satellite-content/scripts/{assemble-page,content-weaver-contract}.ts`, `data/page-brief.schema.json` and `test/assemble-page.test.ts`. Existing shared helpers: `finalBodyFor`, `effectiveClientAnchor`, `swapContexts`, `sha256`; grep their existing callers before changing a shared interface, which is not needed. Optional `planning-prototype.patch` next to this brief; use `git apply --include=.claude/skills/write-satellite-content/scripts/assemble-page.ts` only and review/simplify it.

## 4. Change list and needed interfaces
Own only `.claude/skills/write-satellite-content/scripts/assemble-page.ts`. No prerequisite or shared test resource. Detached worktree `/home/ivan/.akrogon/worktrees/framework/render-evidence-contract-u2` at `44e02e48c9e52e5bdb58a677ff1cfe7fc3971237`.
- Shared brief read and validation and one effective body link helper across both CLI branches. Accept a partial draft with hash and judgments not written yet. Classify swap with existing `swapContexts(brief.update, brief.slug)`, not finding text, never re-inject the swap link. Pass the same arguments into existing `finalBodyFor`, then hash its exact returned bytes. Read the file directly rather than a `serialize/parse` round trip (which changes CRLF). Share preconditions rather than building a second validator or catching all errors again. Propagate failures rather than falling back to other bytes.
- Keep existing assembly diagnostics and logic beyond the new shared input helpers. No mutation of input objects/files in hash mode. No extra output except JSON for the worker; use current CLI error boundary for bad inputs.

## 5. Do-not, reasons and exceptions
No tests/docs/schema/other paths, new dependency or live/paid work. On wrong tests, conflicted assumptions or unavailable targeted runner return mismatch evidence instead of crossing the scope unless A revises this brief. Never `git stash`: repository stashes are shared. Use a second worktree for base comparison. If settling WIP commits, `git reset --soft` to creation commit and squash only your chunk into one commit. Do not remove your worktree.

## 6. Ordered steps
1. Share actual assembly input prep without changing its behavior (C3).
2. Add dispatch and hash output using the same consumption path (C3).
3. Run the targeted test, review the owned diff, commit only your paths. About 1 file and 7 turns (advisory).

## 7. Commands
From worker cwd, `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` before testing. Run `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract --name impl-u2-assembly -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`. A runs combined criterion proof and akrogon verify. Do not run merge checks.

## 8. Done-when, evidence and report
Commit C3 and report full commit hash. Keep command output through run-check as above and read via `akrogon log` before citing the receipt. Fill in below before returning:

Changed files and reasons: `.claude/skills/write-satellite-content/scripts/assemble-page.ts` shares input and body-link preparation between assembly and the read-only `hash-final-body` command. Commit: `f2096e0fc2bdadeab7474c03c4f11c6786d2d9f3`.
Tests run: `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract --name impl-u2-assembly -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — 133 passed, 0 failed. Read receipt `check-impl-u2-assembly-1795641206947-982867.log` via `akrogon log`.
Known limitations: None known.
Unverified criteria: C3's no-write, no-body-position-link, and CRLF cases are not directly asserted by the targeted hash tests. Combined criterion proof and `akrogon verify` are assigned to A.
