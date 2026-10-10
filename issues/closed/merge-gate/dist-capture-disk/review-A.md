# Review A: dist-capture-disk

Base: 5cb74c3c6002f12a5d463e5728dd5763cd828188
Reviewed head: 525b006b4 (bc445c798 + 525b006b4)
Debate: off (`debate: "no"`) — no positions/rebuttals exist; expected.

## Scope checked

Diff 5cb74c3c6..HEAD: `unchanged-output.ts` (+86/−25) and `deploy-core.test.ts` (+115/−1). Plan.md waves U1→U2 landed in order; `deploy-core.ts` untouched as designed; `Test-Change:` trailer present and correct on the test commit; implementation commit needs none.

## Verification evidence

- `bun run test:cf-workers-deploy`: 355 pass / 0 fail on second run (run 1 flaked `pinned Wrangler bundles` at its internal 5s timeout under concurrent suite load; same command on base worktree at 5cb74c3c6: 352 pass / 0 fail; isolated rerun in lane: pass in 1.5s — load flake, no leaf cause).
- `test_changed` gate (hooks:parity + contracts:verify): pass both after each pick.
- `test:migrate-deploy-workers:typecheck`: clean.
- `hooks:selftest`: 3490/1 fail — `video intake C8` only. Base-run executed: C8 fails at base SHA in a nested worktree (same material path as the leaf), passes at base in /tmp; full base selftest green. Mechanism proven: hiding `node_modules/ffmpeg-static` in the worktree doesn't unresolve it because `createRequire` climbs to `framework/node_modules`. Pre-existing nested-worktree incompatibility (c66110984, 2026-10-09), unrelated to this diff. See report.md command table.
- Deliberate-break evidence recorded: removing the traversal guard turns both new traversal tests red.

## Findings

### Nits

- N1: `captureRoute` takes `observe` as a parameter but never reads it — the count increments inside `handle`'s fetch branch which closes over `observe`… verified: `observe` IS read in `handle` (`if (observe !== undefined) observe.routeFetchCount += 1`). Withdrawn — no defect.
- N1 (final): `resolveDistFile` resolves `root` per call via `path.resolve`, so the traversal guard holds even for a relative `root` argument; correct but redundant given callers pass resolved dirs. No consequence today.
- N2: Module docstring still says "captureSite serves a dist dir" — the dist path no longer starts a server. Prose-only staleness; the mechanism comment at :573 was updated where it matters. Evidence to promote: a reader implementing a second caller could assume a listener exists; no behavior or contract impact today.
- N3: `hooks:selftest` is a `checks` command and is red in nested worktrees at leaf and base SHA alike (C8). Not caused by this leaf and not fixable inside its owned surface; recorded here so the merge seat sees it explicitly. If check.repair's rerun gate insists on a green selftest inside this leaf's worktree, the leaf is blocked by a harness/test-environment defect, not by the diff — flagged for operator attention rather than as a Fix against this leaf.
- N4: Disk-mode 404 fulfills omit `content-type`; server 404s inherit `text/plain` from node by default. Digest/status parity holds (tested); a consumer reading `content-type` of a missing page would differ. No such consumer exists — `documentStatus` is the only status consumer.

### Fixes

None. Every done-criterion has a proving test at the real boundary; the removed path (`serveDistDir` in dist mode, `route.fetch` for local pages) is covered by the 5a(b) equivalence evidence: extracted resolver shared verbatim by both surfaces, parity tests green, fetch-count instrumentation proving zero local socket use.

### Docs

- Module header docstring — see N2 (stale "serves a dist dir" claim, Nit).
- No AREA.md in the diff; the leaf touches a single skill library and its test. No index entries reference the mechanism.
- `learnings/LESSONS.md` untouched; no lesson claimed.

## Verdict

`nits` — no Fix-level defect. The selftest C8 red is pre-existing on base in the nested-worktree environment and carries no leaf cause; merge gating on it is a command/environment concern, not a code defect in this diff.
