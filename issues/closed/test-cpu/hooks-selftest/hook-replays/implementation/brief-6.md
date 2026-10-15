# Brief W2-U6: client-voice-spine + proof/replay tail trim

Worktree: /home/ivan/.akrogon/worktrees/framework/hook-replays-u6
Leaf plan: `plan.md` decisions D5, D7 — binding facts copied below.

## 1. Goal

Cut `client-voice-spine.test.ts` (~16.5 s, ~93 tests over a 114KB file) and the small proof/replay tail so each real spawned script keeps one run per mechanism and duplicate re-parses of recorded transcripts collapse. (D5, D7.)

## 2. Acceptance criteria

1. `client-voice-spine.test.ts`: hoist per-test repeated parses of the same recorded `transcript-child.jsonl`/`meta.json` into module or describe-level constants computed once; where a test re-reads a file a sibling already parsed, share the parsed object; where a test asserts a property already asserted on the identical recording by a sibling, delete it and record the mapping. Keep every real spawned run that is the only proof of its mechanism: the real allocator run on recorded S4 input, `checkChildTier` at least once per distinct pin, each distinct check-* script's first real invocation, the real batch-lane create/rewrite runs, the real `prepare-briefs` reproduction. Where N tests spawn the same script with identical inputs differing only in which recorded bytes they re-assert, keep the one with the strongest assertions. Target ≤ ~8 s.
2. `check-satellite-live-replay.test.ts`: it builds a full passing evidence dir per negative fixture (≥22 checker spawns). Convert to build-once + per-case clone (`fs.cpSync` into tmpdir + apply the fixture's mutate), keeping each named failure mode asserted red. One passing-build case + each mutation case stays; target ≤ ~2 s.
3. `gate-receipts-live-replay.test.ts`: keep the two real checker replays (pass + drift); drop redundant `git init`/`cat-file` rebuilding when the same temp repo is recreated per case — build once, reuse.
4. `writer-proof.test.ts`, `apply-change-proof.test.ts`, `docs-identity-proof.test.ts`, `extract-worker-reads-proof.test.ts`, `gate-route-binding-replay.test.ts`: read each; cut only cases that assert what a sibling already asserts on the identical recording; keep writer-proof's real astro build + PAGE_MAP_WRITER run (it's the render proof), and each file's recorded-verdict replays. These files are already small — honesty over heroics.
5. Coverage mapping for every deletion; fixture paths still read recorded per file for W3-U7.
6. One deliberate break in client-voice-spine shown red (e.g. corrupt a shared parsed constant → dependent assertions red), reverted, recorded.

## 3. Read-first list

- `.claude/hooks/tests/client-voice-spine.test.ts` (whole file — the spawn sites: :182 :191 :751 :919 :1093 plus per-describe re-reads)
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` (:314 checker spawn + fixture-mutate loop)
- `.claude/hooks/tests/gate-receipts-live-replay.test.ts` (:24 :36 :41 :45 :52)
- `writer-proof.test.ts` (:242 :279 :283), `apply-change-proof.test.ts` (:53), `docs-identity-proof.test.ts`, `extract-worker-reads-proof.test.ts`, `gate-route-binding-replay.test.ts` — skim each for the same pattern
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/tests/client-voice-spine.test.ts`
- `.claude/hooks/tests/check-satellite-live-replay.test.ts`
- `.claude/hooks/tests/gate-receipts-live-replay.test.ts`
- `.claude/hooks/tests/gate-route-binding-replay.test.ts`
- `.claude/hooks/tests/writer-proof.test.ts`
- `.claude/hooks/tests/apply-change-proof.test.ts`
- `.claude/hooks/tests/docs-identity-proof.test.ts`
- `.claude/hooks/tests/extract-worker-reads-proof.test.ts`

No product changes. `fixtures/client-voice-spine/` scripts are being export-touched by another worker in parallel — you read recordings only; do not edit anything under `fixtures/`.

Must land first: nothing.

## 5. Do-not, reasons and exceptions

- Do not delete or edit files under `.claude/hooks/tests/fixtures/` — W3-U7 owns deletions; scripts are W1-U3's.
- Do not weaken assertions — hoist/dedupe reads and spawns, keep the assertion set.
- A case whose deletion loses a unique assertion returns as mismatch evidence, not a silent delete.
- Restated: scope expansion is a mismatch returned to A with evidence.

## 6. Ordered steps

Advisory: ~8 files, under 60 turns.

1. `client-voice-spine`: group tests by the recording they read; hoist shared parses; delete pure-duplicates; keep per-mechanism real runs.
2. `check-satellite-live-replay`: build-once + clone.
3. `gate-receipts-live-replay`: reuse the temp repo.
4. Small files: skim, dedupe, keep real boundaries.
5. Green all; deliberate break; timings.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules absent.
- `bun test ./.claude/hooks/tests/client-voice-spine.test.ts`
- `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`
- `bun test ./.claude/hooks/tests/gate-receipts-live-replay.test.ts`
- `bun test ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/docs-identity-proof.test.ts ./.claude/hooks/tests/extract-worker-reads-proof.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts`

## 8. Done-when, evidence and report

Green owned files at targets; coverage mapping; fixture-read list; deliberate-break evidence; timings. Commits carry `Test-Change: <path> hook-replays plan W2-U6` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
