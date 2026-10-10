# Sub-brief 2: disk-capture tests in deploy-core.test.ts

Leaf: dist-capture-disk (framework repo). Plan unit U2, wave 2 of 2. Depends on U1 which has landed: `resolveDistFile` is exported from unchanged-output.ts and `captureSite` accepts `observe?: { routeFetchCount: number }`.

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-capture-disk-u2 (detached at lane HEAD bc445c798 which includes U1; dependencies NOT installed — run setup first).

## 1. Goal

Prove the four done-criteria of the leaf inside `deploy-core.test.ts`: disk-vs-server parity (digests, statuses, missing routes, external requests), protected-route 404 parity, zero local `route.fetch` calls, and traversal refusal. Plan D6-D8.

## 2. Acceptance criteria

1. The existing test "gate wiring: URL capture equals dist capture" (~:7316) gains a per-route `documentStatus` equality assertion alongside the existing `htmlNormalized`/responses/`formKeys` asserts. The `{ distDir }` leg now exercises the disk path automatically (U1 already landed) — no change to how it is invoked.
2. New test: a temp dist (built with `mkdtemp` under `os.tmpdir()`, cleaned in `finally`) containing `index.html` that requests an encoded traversal (`/%2E%2E%2Fsecret.txt` via `<img src>` or `fetch`) plus a real `secret.txt` one level ABOVE the dist root. `captureSite({ distDir })` must record the traversal URL with the sha256 of the 404 "Not found" body — i.e., it is refused, and `secret.txt`'s bytes/digest never appear. Compute the expected 404 digest with `createHash("sha256").update(Buffer.from("Not found"))` (import exists in the file).
3. New test: `resolveDistFile` lexical traversal — `resolveDistFile(distRoot, "/../secret.txt")` (and a `/%2e%2e` decoded form if useful) returns `{ status: 404 }` while `secret.txt` sits one level above `distRoot`. Direct unit call, no browser.
4. New test: temp dist whose `index.html` references an asset on a different origin served by the existing `serveHttp` helper (~:7340) plus a missing route. `captureSite({ distDir }, observe)` where `observe = { routeFetchCount: 0 }`: after the capture, `observe.routeFetchCount` is exactly the count of external requests the page made (assert `>= 1` and that the external URL's sha256 is recorded). Then run `captureSite({ baseUrl: servedLocal.url, routes })` on the SAME temp dist through a real `serveDistDir` and compare the external asset's sha256 and the missing route's `documentStatus` — proving external handling and missing-route results match the server path. Assert `routeFetchCount` was 0 for all local-origin requests by checking the counter equals exactly the number of external requests recorded in `responses` whose origin is not the local one.
5. All new tests fail appropriately if the disk path regresses (e.g., traversal test fails if the guard is dropped). No weakening of existing assertions.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/dist-capture-disk-u2/.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — landed U1 API: `resolveDistFile` (:113), `LOCAL_ORIGIN` (:527), `handle` disk branch (:573-597), `captureSite` observe param (:728).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `serveHttp` (:7340), url-equality test (:7316), `captureFixtureSite` (:7277), imports (:24: add `resolveDistFile`).
- Fixture `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/11-url-equality/` — the parity vehicle.
- ponytail.md (skills/implement-issue).

## 4. Change list and needed interfaces

Owned path: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` only. No committed fixture changes; temp dists are built at runtime.

Interfaces to consume (already landed, do not re-derive):
- `resolveDistFile(root: string, pathname: string): { status: 200; file: string; body: Buffer } | { status: 404 }` — add to the existing import from `../scripts/libraries/unchanged-output`.
- `captureSite({ distDir }, observe?: { routeFetchCount: number })`.
- `serveDistDir` unchanged for the server leg.

## 5. Do-not, reasons and exceptions

- Do NOT edit unchanged-output.ts or any file outside deploy-core.test.ts. Implementation is landed.
- Do NOT weaken, delete, or reword existing assertions. Extending the url-equality test with `documentStatus` equality is an addition only; if it fails, that is a real disk/server divergence — return a mismatch with the evidence, don't patch the expectation.
- Do NOT rely on external network: the "external request" must be another local `serveHttp` server (different port = different origin). Real internet is forbidden in tests.
- Do NOT add committed fixture files. Temp dists via `mkdtempSync(path.join(os.tmpdir(), ...))` with cleanup in `finally`.
- Chromium percent-decodes `%2F` in some contexts; if the traversal URL the handler sees is already decoded (`/../secret.txt`), the test still works — assert on the recorded sha256 vs the 404-body digest and on `secret.txt` never being served, not on the exact request spelling. If Playwright refuses the URL outright or Chromium normalizes encoded dots away, document the observed behavior and pick the smallest form that still reaches the resolver as a traversal (e.g. a real file named such that `path.join` produces `..` after decode is not possible; the e2e must prove the guard holds for whatever spelling arrives). Return a mismatch if no spelling works.
- If a requirement conflicts with real code/behavior, return a mismatch with evidence and the smallest correction — do not change scope. Exception: a revised brief authorizing it.

## 6. Ordered steps

1. `cd` worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.
2. Add `resolveDistFile` to the existing unchanged-output import (:24).
3. Extend the url-equality test with the `documentStatus` per-route assertion.
4. Write the traversal e2e test, the `resolveDistFile` lexical unit test, and the external-request + `routeFetchCount` test per criteria 2-4.
5. Deliberate-break check (standing design): with the new tests green, temporarily remove the `f.startsWith(resolved + path.sep)` guard from `resolveDistFile` in this worktree, confirm the traversal test goes red (proves the test bites), restore the guard. Record before/after in the report.
6. Run the targeted tests (section 7) — all must pass.
7. Commit only deploy-core.test.ts. The commit message MUST end with a `Test-Change:` trailer in the final trailer block, naming what was added and that no existing expectation changed, e.g. `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added disk-capture traversal/external/documentStatus cases; no existing expectation changed`.
8. Sanity: `git status` clean after commit (temp files under os.tmpdir only).

Advisory size: 1 file, under 16 turns.

## 7. Commands

Targeted tests (the changed-tests gate is too coarse for one file; run these in the worktree after install):

```
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "URL capture equals dist capture" --timeout 300000
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "disk capture" --timeout 300000   # name your new tests with this prefix
```

Also run the configured changed-tests gate once:

```
export AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when: url-equality asserts `documentStatus`; traversal e2e and lexical tests prove refusal; external-request test proves `routeFetchCount` counts only non-local requests and external sha256/status parity holds; deliberate-break red observed and reverted; commit landed with the `Test-Change:` trailer.

Report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
