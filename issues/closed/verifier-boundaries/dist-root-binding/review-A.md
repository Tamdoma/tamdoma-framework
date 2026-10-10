# Review A — dist-root-binding

Lane head `ffb81267b` (11 commits over `10aedf84c`). Scope checked: reader/writer unit, all 11 verifier CLIs, `verification-gates.json` for both skills, run-gates/gate-script-execution passthrough, coverage handoffs, fixtures, subroutine docs, mpa-navigation proof.

## Verdict: FAIL — one defect must be fixed

### Fix 1 — `gate-script-execution.ts` bypasses binding refusal via live-server fallback
`.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts:126-129`

`needsLive` now includes `probeOut.includes("DIST_ROOT_")`, which widens the probe-failure fallback to every binding refusal, not just "dist not built yet":

- `inputs.dist_root` absent → `${dist_root}` resolves empty → gate sees dangling `--dist-root` → `args.distRoot = ''` → probe exits `DIST_ROOT_MISSING` → **falls into live-server pass** instead of failing. Every other built-output gate in the same file fails `DIST_ROOT_MISSING`; this one silently re-creates the verification source.
- `DIST_ROOT_FOREIGN_BUILD` / `DIST_ROOT_EMPTY` / `DIST_ROOT_NOT_DIRECTORY` → same live fallback, so a bound-tree mismatch the leaf exists to refuse can produce a passing gate.

Fix: keep the fallback only for `DIST_ROOT_NOT_FOUND` (dist legitimately not built). `DIST_ROOT_MISSING`, `DIST_ROOT_NOT_DIRECTORY`, `DIST_ROOT_EMPTY`, `DIST_ROOT_FOREIGN_BUILD`, `DIST_ROOT_LEGACY_FLAG` must propagate the probe failure.

This is the one place the conversion makes the system weaker than the old behavior, which fell back only on `SCRIPT_EXECUTION_DIST_MISSING`.

### Verified correct

- Reader (`scripts/lib/dist-dir.js`): codes, refusal of `--dist-dir`, pointer/origin build_id match, `assertDistRoot` shape all correct; `readPublishedBuild` only fires on foreign-project fast-path.
- `pattern-build-origin.cjs`: hash computed before record write; record pair complete.
- All 11 verifier mains: uniform `parseDistRoot` → `assertDistRoot` → `CODE: message` exit-1 shape; self-tests call internals directly (allowed).
- `verification-gates.json` (both skills): every built-output gate args now `--dist-root ${dist_root}`; `dist_root` declared in both input manifests; `post-build-gate`/`build-verify` docs updated. Unresolvable `${dist_root}` correctly fails closed (`DIST_ROOT_MISSING`) — matches old empty-`${project_path}` semantics but now refuses instead of drifting to `cwd/dist`.
- `run-gates.ts`: `--dist-root` passthrough correct.
- Coverage handoffs: `dist_root` consumed across test-verify/producer/previous-producer chains, `assertDistRoot` re-bound on each candidate, `dist_path` report field preserves verified-folder naming.
- Fixtures ship records; negatives (`foreign`, `file-not-dir`, `empty`, `project-root-html`) are real.
- mpa-navigation proof uses real `dist-mpa` build + planted decoy `dist/` — strongest criterion-6 evidence.
- No `--dist-dir` caller remains outside the reader's refusal and its test.

### Notes (not blocking)

- `resolveDistPath` (image-slot `handoff.ts`) silently `existsSync`-skips a supplied-but-nonexistent `dist_root` candidate to try the next handoff layer. Defensible (report `dist_path` names the actual folder), but a bad parent-supplied root is absorbed rather than surfaced.
- `assertDistRoot` non-existence errors are remapped to `MISSING_INPUT`/`MISSING_DIST` in coverage runners — less precise than `DIST_ROOT_NOT_FOUND`, same fail-closed outcome.
- `verify-astro-data-granularity.js` keeps an unreachable `!fs.existsSync(distPath)` skip branch inside `verifyGranularity` (assert runs first in main); harmless.
- `built_root` can carry a trailing slash so `resolve(record.built_root) !== distRoot` can differ cosmetically; only used for the foreign-project message path, not the pass/fail decision.
