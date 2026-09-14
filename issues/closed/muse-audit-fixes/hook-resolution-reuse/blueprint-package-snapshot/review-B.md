# Review B: blueprint-package-snapshot

Base: `e29d584ff` (AKROGON_BASE). Reviewed head: `225522d7a` on branch `blueprint-package-snapshot`.

## Scope inspected

Diff of `.claude/hooks/infrastructure/blueprint-resolution.ts`, `.claude/hooks/tests/blueprint-resolution.test.ts`, `.claude/hooks/checksums.json` against plan D1–D6 and brief criteria 1–5. No AREA.md files in the diff; grep confirms no docs or index entries name the touched private functions, so no doc/index updates owed.

## Verification evidence

- `bun run hooks:selftest` (run by B): 1352 pass, 0 fail across 91 files. One earlier run had a 5s timeout in `write-lane-reachability.test.ts` under parallel load; that file passes isolated (34/34) and the rerun is fully green — load flakiness.
- `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify` (run by B): parity 13/0, contracts ok; `outputs_written` warnings pre-existing.
- Worker evidence: counting case red before refactor (expected 1 root scan, got 11), green after (9/9 owner tests); dependent suites 292/292 under `--isolate` and per-file. The non-isolated 4-file form fails identically on the clean base (verified via stash) — pre-existing cross-file cache contamination, not a regression.
- Checksums: sha256 of both touched files matches `checksums.json`; generation was the last write.

## Findings

- N1 (Nit): `buildResolvedBlueprint` keeps an unused `packageName` parameter. The brief prescribed the `(packageName, name, resolvedPath, manifest)` signature, so this is spec-conforming, but the parameter is dead and could be dropped in a later cleanup.
- N2 (Nit): the brief's step-3 dependent-suite command lacks `--isolate` and cannot pass on base or head; the repo-standard runner (`hooks:selftest`) uses `--isolate`. Plan-level wording issue only, already documented in the report.

## Criteria check

1. One root `readdirSync`, ≤1 `readFileSync` per manifest per call — asserted by the new counting case, green.
2. Invalid reference performs no directory scan — asserted, green; `resolveBlueprint` returns before `snapshotWorkspacePackages()`.
3. Precedence, reserved names, ambiguity rejection, candidate order unchanged — diff preserves membership (`snapshot.get`), sort order, and the `length === 1` cross-package rule; all five named suites pass unedited except the two new cases.
4. Parity and contracts exit 0 — verified.
5. Checksums regenerated last, matching committed bytes — verified.

## Verdict

nits
