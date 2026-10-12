# Promotion and ignored state: notes, Slot A

Read 2026-10-12 at HEAD `23cd3d8c9`. Pick formed from source before B returned; the retry ordering was refined after reading B.

## Pick
Promotion is a filesystem operation only. Remove `git add` and the `git mv` branch (`shared-promotion.ts:273-285`). Both roots always sit under `.spec/` (`:165-190`), which the framework and the shipped consumer block ignore (`.gitignore:3-4`), and step commits exclude `.spec/` (`step-commit.ts:31`), so staging never led to a commit. Nothing reads promotion through git (`paths.ts:109-144` reads the marker from disk).

Retry: write `promotion.yaml` (with `original_path`) into the local root before the move, then one atomic rename, then the marker. The only interrupted state left is "moved, marker missing", recognized by `original_path` matching this local root and repaired by writing the marker. Anything else at the destination is refused with paths. Existing `consumers` entries are never rewritten (`technical-seo-fix.md:117-120` appends to them).

## Rejected
- `git add -f`: tracks runtime state the ignore rule excludes, and nothing commits it.
- Stage only when not ignored: keeps a git dependency for a runtime move.
- Swallow the staging error: hides other failures.

## Pitfalls
- Retry after a move fails deliverable verification first, because exact local paths are gone (`deliverable-verification.ts:195-200`, B E8). Verification must follow a matching promotion record.
- Consumers stuck by the old bug: files moved, metadata and marker written, phase unadvanced. Existing manual advance handles them (`advance-phase.ts --from`, intake #217 workaround, exit 0).
