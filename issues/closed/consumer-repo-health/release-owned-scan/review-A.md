# Review A — release-owned-scan

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Reviewed head: `33d502234` (three wave commits, all in the lane; the U2 pick was amended to drop one unused import — diff verified, partition logic identical).

## What was reviewed

- Diff `09f8b8047..HEAD`: `run-factory-update.ts` (+70/−12), `default-browser-policy.ts` (+32/−3), `default-browser-policy.test.ts` (+112/−12), `browser-default.md` (+4/−1). No `issues/` files, no `AREA.md` touched.
- Plan decisions D1–D6, brief done-criteria 1–5, design exclusions, implementation/report.md.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts` at head: 11 pass, 0 fail (rerun for review, 1.6s).
- Earlier lane runs (implement pass): `hooks:selftest` 2208 pass; `test:factory-update` all 46 fixture files pass; `hooks:typecheck`, `skills:typecheck`, `hooks:parity` 17/17, `contracts:verify` ok.
- Owned-set extraction compared line-by-line to the pre-change block: verbatim move, `planUpdate` delegates, downstream code untouched. `readMarker`/`readTree` exit behavior preserved via `parseTreeRecords` + `failBoth` wrap (same message text).
- Consumer semantics confirmed against the design: `loadReleaseTrees` throws `ReleaseIdentityMissing` on absent/unreadable/non-hex marker and on unreadable installed/HEAD tree; scan partition is name-based `installed ∩ head` minus protected, matching D1 and the updater's fixture-harness `ownedFiles` reference.
- Docs: `browser-default.md` now states the consumer scope; grep across `.claude/docs/`, `docs/`, `README.md`, `.claude/hooks/AREA.md` found no other page claiming whole-tree blocking for this scan, so no other doc is stale. No AREA.md in the diff → dead-pointer listing not applicable.
- `Test-Change:` trailer present and accurate on the test-file commit.

## Findings

No Fix findings.

### Nits

- N1 — `ReleaseIdentityMissing` throw on `EACCES`/`EISDIR` marker is covered only by the garbage-marker test (same branch family, different throw site: `existsSync` true then `readFileSync` throws). Consequence today: none — outcome identical (named error, never empty pass); criterion-2 wording ("missing or unreadable") is satisfied by both covered branches. Deferred: a chmod-000 case adds fixture fragility for a covered outcome. Promotes to Fix if the loader ever needs to distinguish unreadable from malformed.
- N2 — `summary` prints `, 0 migration findings` in source mode (cosmetic). Promotes only if a check starts asserting summary wording.

## Verdict

`ready` — every done-criterion has a passing leaf-owned proof; no Fix, two recorded Nits.
