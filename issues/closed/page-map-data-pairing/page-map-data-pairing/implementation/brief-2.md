# Worker brief 2: library INDEX.md (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-map-data-pairing-u2` (detached at `7ef8e6f20a`).
Leaf: `page-map-data-pairing`. Plan decision implemented: D8 (doc half).

## 1. Goal

Rewrite `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` so the documented contract is map-driven: the census extracts data files named by `.page-map.json` `data_file` claims instead of walking `src/data/`, and unmapped files are never read.

## 2. Acceptance criteria

- Line 2 (contract paragraph): describes paragraphs from data files named by `.page-map.json`, not "per-page `src/data/**/*.json` files" discovered by walk.
- Algorithm step 3: replaces the `_approved/` walk + sink skip with: read `.page-map.json`, resolve each `data_file` (a path under `src/data/` lacking the `_approved/` segment resolves through `src/data/_approved/` when that dir exists; no fallback), skip `data_file: null`, `.ts`, `_*` and `shared/` claims into `skipped_files` by spelling, extract each remaining claim's file. Unmapped files are never read; a mapped file that does not exist halts `PAIRING_UNMATCHED_FILE`.
- Pairing section: claims pair by resolved file; two routes claiming one resolved file halt `PAIRING_AMBIGUOUS_ROUTE`; a claim whose route has no built page halts `PAIRING_UNMATCHED_FILE` (as today); the missing-file halt is named.
- No stale claims: nothing in the file still describes a filesystem walk, `_approved/` wholesale mirroring for discovery, or the analytics sink skip.

## 3. Read-first

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — current text; rewrite Algorithm step 3 and the Pairing section, and the line-2 contract sentence.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/types.ts` — `SkippedFile`, halt codes.
- `.claude/hooks/tests/page-map-data-pairing.test.ts` — the contract the doc must match (skip reasons, halt codes, resolution rule).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` only.
Prerequisites landed: none. Shared test resources: none. Worktree created at `7ef8e6f20a`.
Keep the doc's existing section order and voice; rewrite only the stale statements. The `skipped_files` list now contains map claims skipped by spelling (`.ts`, `_*`, `shared/`), not walked files.

## 5. Do-not

- Do not touch code, fixtures or tests. Do not run `git stash`. Do not document behaviors outside this leaf (e.g. composition binding classification is unchanged — leave those sections alone except where they repeat the walk claim).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Restated: doc only, no scope change, no stash.

## 6. Ordered steps

1. Read INDEX.md fully; rewrite line 2, Algorithm step 3 and Pairing; scan the rest for stale walk/sink mentions.
2. Commit one commit on the worktree's detached HEAD containing only INDEX.md.

Advisory size: 1 file, under 6 turns. No test commands are named — do not run suite checks.

## 7. Commands

None (doc-only unit).

## 8. Done-when / evidence / report

INDEX.md committed, consistent with the criteria above; return the commit id plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results, or none>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
