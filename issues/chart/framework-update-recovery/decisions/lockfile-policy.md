# Does the npm lockfile leave the protected set, and how is a halted regeneration recovered?

## Question
Q1: Remove `package-lock.json` from `PROTECTED_ROOT_ARTIFACTS` and `LOCKFILE_COMMANDS` in `run-root-artifact-merge.ts` and delete it from the repo, leaving `bun.lock` as the only regenerated lockfile?
Q2: On a regeneration failure after the connector has written manifests, does the doc name `git reset --hard <pre_merge_sha>` (the sha step 4 already captures) as the recovery, or does the connector restore the bytes it wrote so `git merge --abort` works as documented?

### Carries
- Report constraint: do not weaken the authoritative lockfile or merge-content guarantees; no silent success.
- No lock on these files from any open leaf.

## Findings
See ../slots/map-merged.md F1, F2 and ../slots/map-rebuttal-B.md.
- (A) `package.json` engines lists only bun; nothing outside the connector and its fixtures references `package-lock.json`; it entered in the "compact local history" commit with no rationale. B conceded: preserve-and-warn protects a consumer that does not exist.
- (A) Connector restore: the `ByteWrite` texts and local-ref bytes are already in memory; one catch around one command.
- (B, holds) Doc fix: rollback logic in the transaction core makes a degraded path indistinguishable from a clean abort; the typed per-file result already prints before the throw, so evidence survives; `git reset --hard <pre_merge_sha>` is smaller and honest.

## Resolution
Operator 2026-09-12: "1a | 2a".
- Q1: remove `package-lock.json` from `PROTECTED_ROOT_ARTIFACTS` and `LOCKFILE_COMMANDS`, delete it from the repo; `bun.lock` is the only regenerated lockfile. Reason: bun-only framework, no consumer surface reads the npm lockfile, the failure class disappears. Foreclosed: preserve-and-warn; usage-gated regeneration.
- Q2: doc fix. `admin-fetchmerge/SKILL.md` step 8 names `git reset --hard <pre_merge_sha>` as the recovery after a connector halt that wrote manifests; the connector does not restore the tree. Reason: smaller, the halted tree stays inspectable. Foreclosed: connector rollback.
