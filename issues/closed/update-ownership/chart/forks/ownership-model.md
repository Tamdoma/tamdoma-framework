# Ownership model

## Question

### Q1 · Should the updater own the individual files listed in the release tree (git ls-tree -r) instead of whole top-level entries, or should consumer state move out of framework-owned directories?

### Carries
- Lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md:10 (2026-09-21) "Owned set = every top-level path in the release tree".
- #45 and #66 seeds.

## Findings
- (A, F) Per-file ownership: files the release lists are framework-owned and everything else survives. Retired files use the installed and incoming union.
- (B) Relocate consumer state out of framework directories (B's preference), or per-file. Refuse destructive path-type collisions. Amend the lock explicitly before implementation (satellite-network-simplify/slots/map-rebuttal-B.md D5).
- (A, B, F, 2026-09-26 round, slots/ownership-model-merged.md) File-level ownership from the installed and incoming release trees. Relocation rejected by all three. Fable measured that `checkout --no-overlay` does not refuse path-type collisions. B measured that NUL pathspecs still expand wildcards. Rebuttal D1, D2, D5, D6 accepted.

## Taken
Operator 2026-09-26: "36a".
- Q36 A: the updater owns only files listed in the installed or incoming release tree (`ls-tree -r`). Release-derived paths run under `git --literal-pathspecs`. Before any write it refuses file/directory clashes in both directions (tracked, untracked and ignored), a release adding a path the consumer already tracks that the installed release did not ship (`--overwrite` cannot take it), and a release tree containing `.claude/installed-release`. Git commands exclude the protected root paths by fixed pathspecs. Relocating consumer files is foreclosed.
Reason: file-level ownership removes the whole deletion class (#45, #66) with no config list, and the refusals close the clashes git does not catch (Fable and B measurements, slots/ownership-model-merged.md).
Operator 2026-09-26: "37a - but this has to be automated, dont ask the operator to do anything".
- Q37 A, automated (B focused check, slots/first-run-check-B.md F1-F6): with no marker, the updater recognises unchanged framework files itself. It fetches the complete release chain (deepening a shallow clone, stopping on unavailable history), walks the published release snapshots on the first-parent chain back to a genesis fixed in framework code, and collects exact path + mode + blob tuples with `ls-tree -r -z` for incoming paths already in HEAD. A committed HEAD entry matching a shipped tuple is replaced. An unmatched overlap gets the Q36 clash refusal. Missing incoming files are installed. Nothing retired is deleted on this run. The marker is written only after the whole update succeeds. The operator never writes or selects the marker. Exact matching only, no CRLF normalization.
Reason: release history already travels with every fetch, so provenance needs no operator input and no stored table.

