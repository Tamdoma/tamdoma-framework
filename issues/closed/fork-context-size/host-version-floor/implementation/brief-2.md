# Sub-brief 2 — host-version-floor U2

## 1. Goal

Add the parent-transcript version scan to `.claude/hooks/infrastructure/effort-evidence.ts` (plan D2, D6). One file, no callers yet.

## 2. Acceptance criteria

1. Exported `latestVersionStamp(transcriptPath: string): string | null`:
   - reuses the existing private `readTranscriptEntries` — no second reader
   - iterates parsed entries **back to front**; returns `entry.version` for the first entry where `typeof entry.version === 'string' && entry.version !== ''`
   - returns `null` when the file is unreadable or no stamped line exists
2. Unstamped line types (`queue-operation`, `last-prompt`, `atis-latch`) are skipped naturally — no `type` filtering; the first stamped entry from the end wins regardless of entry type.
3. `bun run hooks:typecheck` passes in the worker worktree.

## 3. Read-first

- `.claude/hooks/infrastructure/effort-evidence.ts` — target file; `readTranscriptEntries` at ~line 92 returns `TranscriptEntry[] | null` and already skips unparseable lines; `TranscriptEntry.version` is `unknown`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Add `latestVersionStamp` near `readTranscriptEntries`; short docstring: "Latest `version` stamp in a transcript, scanning back to front; null when unreadable or unstamped."
- Units landing first: none. Owned path: `.claude/hooks/infrastructure/effort-evidence.ts`. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not change `readTranscriptEntries`'s private visibility or behavior — evidence builders depend on it.
- Do not filter by `type` or `isSidechain` — the design's rule is "latest stamped line", and assistant/user/attachment lines all carry the host `version`.
- Do not add file reads elsewhere — this function is the single scan.
- Any conflict: return a mismatch with evidence; exception is a revised brief from A.

## 6. Ordered steps

1. Read `effort-evidence.ts`.
2. Add `latestVersionStamp` (criteria 1–2).
3. Run `bun install` if needed, then `bun run hooks:typecheck` (criterion 3).

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Export compiles; changed-tests command passes. Commit only `effort-evidence.ts` on the worktree's detached HEAD; report commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
