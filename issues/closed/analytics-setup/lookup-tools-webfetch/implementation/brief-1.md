# Brief 1 — Policy unban (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lookup-tools-webfetch-u1`

## 1. Goal

WebFetch is unbanned framework-wide: document-fetch becomes an agent-chosen lane, and the WebFetch-only scanner lane is removed. Plan decisions D1, D2, D3. Proves done-criterion 1.

## 2. Acceptance criteria

- AC1: `.claude/workflow/orchestrator.md` "Browser Access" no longer lists WebFetch as a forbidden alternative; it states the document-fetch choice (WebFetch, honest plain HTTP, or `connectors/browser-automation`, agent picks) and keeps DOM interaction/screenshots/rendered-state on the connector, plus the personal-browser-MCP, UA-spoof and direct-engine bans.
- AC2: `.claude/docs/browser-default.md` carries the same choice at its scope paragraph (~:19-24) and precedence list (:36-45), and its verifier-overview bullet no longer claims a `WebFetch` instruction lane.
- AC3: `default-browser-policy.ts` has no `scanInstructionTextFile` and no `collectInstructionSurfaceFiles`; `scanTextFile`, negation/historical handling and `scanMcpTools` behave as before.
- AC4: `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` green: `scanner-positive` webfetch-prescription.md produces zero violations; all other snapshot assertions unchanged.
- AC5: The repo tree scan (`repo tree has zero default-browser-policy violations`) stays green after the doc rewrites — i.e., the new wording must not trip `scanTextFile` classifiers.

## 3. Read-first

- `docs/reference-index.md`
- `.claude/workflow/orchestrator.md` :67-73 (current Browser Access tiers)
- `.claude/docs/browser-default.md` :10-45 and :90-119
- `.claude/hooks/infrastructure/default-browser-policy.ts` :220-270 and :390-415
- `.claude/hooks/tests/default-browser-policy.test.ts` (whole file)
- `.claude/hooks/tests/fixtures/browser-policy/scan-snapshot.json`, `scanner-positive/.claude/docs/webfetch-prescription.md`, `scanner-negative/.claude/docs/webfetch-guidance.md`
- `learnings/LESSONS.md`; this skill folder's `ponytail.md`

## 4. Change list and interfaces

Owned paths (no other worker touches these):

- `.claude/workflow/orchestrator.md` — rewrite the Browser Access tier list: drop `WebFetch` from the forbidden tier, state the document-fetch choice (WebFetch or honest plain HTTP for documents; `connectors/browser-automation` for rendered/DOM work). Keep tier structure and the unchanged bans.
- `.claude/docs/browser-default.md` — same rule in the scope paragraph and the precedence list; update the verifier-overview bullet so it no longer describes the removed instruction-only WebFetch lane (it may keep describing `scanTextFile` + MCP checks truthfully).
- `.claude/hooks/infrastructure/default-browser-policy.ts` — delete `scanInstructionTextFile` and `collectInstructionSurfaceFiles`; drop the `instructionSurfaceFiles` set and its flatMap branch in `scanDefaultBrowserPolicy`. Keep `scanTextFile`, `hasNegationContext`, fence handling, `scanMcpTools`, allowlist, summary shape.
- `.claude/hooks/tests/default-browser-policy.test.ts` — update expectations: the fixture-discovery list keeps `.claude/docs/webfetch-prescription.md` in `scannedFiles` only if it is still scanned; the "literal WebFetch declarations and prescriptions stay bounded to instruction surfaces" test becomes an allowed-case assertion (prescription file yields zero violations); keep every other assertion.
- `fixtures/browser-policy/scanner-positive/.claude/docs/webfetch-prescription.md` — keep the file (now an allowed case).
- `fixtures/browser-policy/scanner-negative/.claude/docs/webfetch-guidance.md` — delete line 1 `Never use WebFetch for framework browser work.` (stale prohibition), keep the historical fenced example.
- `fixtures/browser-policy/scan-snapshot.json` — re-record: remove the two `webfetch-prescription.md` violation entries; adjust `scannedFiles`/`filesScanned` to the post-change reality (derive by running the test).

Interface note: `scan-snapshot.json` asserts scanned-file sets and violation signatures; after removing the instruction lane, `webfetch-prescription.md` may no longer appear in `scannedFiles` for scanner-positive — check what the scanner actually reads and record that.

## 5. Do-not

- Do not touch `scanTextFile`, `hasNegationContext`, `scanMcpTools`, the Bash classifier fixtures, or `browser-path-policy.test.ts` / `browser-policy-hooks.test.ts` — unchanged by design.
- Do not delete `webfetch-prescription.md` — it becomes the allowed fixture.
- Do not weaken remaining bans (personal-browser MCP, UA spoofing, direct engines).
- Do not regenerate `.claude/hooks/checksums.json` — A owns that after all waves land.
- Conflicting requirement → return a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. Rewrite the two docs (orchestrator.md, browser-default.md). Criterion AC1/AC2.
2. Remove `scanInstructionTextFile` + `collectInstructionSurfaceFiles` from `default-browser-policy.ts`; read the file first to remove cleanly. AC3.
3. Edit `webfetch-guidance.md` (drop stale prohibition line) and update `default-browser-policy.test.ts` expectations. AC4.
4. Run `bun test ./.claude/hooks/tests/default-browser-policy.test.ts`; re-record `scan-snapshot.json` from the actual result (write a small snapshot dump or edit JSON to match), rerun until green.
5. Run `bun test ./.claude/hooks/tests/` for the browser-policy-adjacent files (`browser-policy.test.ts`, `browser-path-policy.test.ts`, `browser-policy-hooks.test.ts`, `browser-hook-registration.test.ts`) to confirm untouched lanes still pass.

Advisory size: ~6 files, under ~30 turns.

## 7. Commands

Changed-test command (run inside your worktree):

```bash
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted suite: `bun test ./.claude/hooks/tests/default-browser-policy.test.ts`.

## 8. Done-when / report

All ACs green, diff confined to owned paths, one commit. Report commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Commit trailer rule: this diff changes existing files under `tests/`/`fixtures/` — end the commit message with one `Test-Change: <exact path> <source and reason>` trailer per changed existing test/fixture file (brief outcome = criterion 1 unban).
