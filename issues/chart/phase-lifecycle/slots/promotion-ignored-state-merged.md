# Promotion and ignored state: merged notes

## Options
- **Filesystem-only promotion, no git (A,B).** Remove `git add` and the `git mv` branch. Both roots are under ignored `.spec/`, step commits exclude `.spec/`, and readers use the disk marker, so staging never produced a commit. Cost: tests under the shipped ignore rule showing the index unchanged.
- **Force-add `-f` (rejected, A,B).** Tracks runtime state against the ignore policy. Nothing commits it.
- **Stage only when not ignored (rejected, A,B).** Keeps a needless git dependency.
- **Swallow the staging error (rejected, A,B).** Hides other failures.

## Retry (A,B agree on outcome, differ on mechanism)
- Success means artifacts, metadata and marker are all present and match. A bare destination folder is not proof (`shared-promotion.ts:319-330`) (A,B).
- Retry never rewrites existing `consumers` records in `promotion.yaml` (`technical-seo-fix.md:117-120`) (A,B).
- Mechanism. A: write `promotion.yaml` into the local root before one atomic rename, then the marker. The only interrupted state is "moved, marker missing", repaired when `original_path` matches. B: keep provenance before the move and repair identifiable incomplete steps. Unattributable target-only states hold.
- Verification on retry checks local paths that have moved (`deliverable-verification.ts:195-200`). It must resolve through a matching completed promotion (A,B).

## Already-stuck consumers
- A: no automatic repair. The existing manual advance (`advance-phase.ts --from`, exit 0 in #217) clears them once.
- B: accept complete legacy promotions, repair partial ones only with matching provenance, otherwise name the paths.

## Evidence
- `.gitignore:3-4`, shipped consumer block `admin-factory-update/scripts/root-files.ts:20-23` (B).
- `shared-promotion.ts:165-197` roots, `:273-285` mv/rename then unconditional add (A,B).
- `paths.ts:109-144` disk marker reader, akrogon has no reader (B).
- `posttool-core.ts:231-237` promotion failure blocks progression (A,B).
- `shared-promotion.test.ts:140-145,279` fixture repo is stageable, never tests the ignore rule (B).
