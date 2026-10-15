# Review A — playback-one-browser

Base: `3008d9008bf73b20cba2d208b96dd3b945db2534` (AKROGON_BASE, unchanged)
Reviewed head: `094961175` (3 commits over base: `042bc9e0b`, `0a896773d`, `094961175`)
Diff scope: only the two owned test files. No product or doc changes.

## Evidence reviewed

- `plan.md` (D1–D7), `design.md`, `brief.md`, `implementation/report.md`, `implementation/reentry-red.log`, run-check logs `check-probe-green-*`, `check-launch-failure-*`, `check-cheap-*`.
- Diff read in full (`git diff 3008d9008...HEAD`): probe file 177 lines changed, launch-failure 52.
- Live surface checks: `launchIsolatedBrowser` appears once in the probe file (`beforeAll`); no `PROOF_PATH`/`bun test` spawn remains in the launch-failure file; `openCaseBrowser`/`closeCaseBrowser`/`openBlankTab` signatures verified in `page-measure.mjs`; `serveStatic` reads live from disk (shared-root `page.html` write is sound); `requests.slice(base)` in `reducedMotionPass` tolerates the shared accumulating request log.
- `Test-Change` trailers: all 3 commits carry the correct trailer per `src/test-files.ts` rule (both touched files match `*.test.*`).

## Verdict criteria

1. **Context per case (C1):** every case's tabs run inside `withProbe` → `openCaseBrowser` context, disposed in `finally`. Isolation itself is library-level and already proven by `dev-render-satellite/test/page-measure-case-browser.test.ts`. Sound.
2. **Re-entry red proof (C2):** the criterion-2 correction is itself verified — `reentry-red.log` shows the exact pre-`ca93f3b52` geometry-only bug failing on `resumed === false` (`Received: undefined`), then green after revert. The added assertion is a field-shape discriminator, documented in the test comment; it does not weaken the callback-window assertions below it. Correct under the planned-test-correction rule.
3. **One launch for missing binary (C3):** test 1 now spawns one `playback-probe.mjs` CLI launch; all assertion intents (non-zero, ≠3, `BROWSER_UNAVAILABLE`, binary name, ENOENT-class text, private-TMPDIR leftover scan) preserved. Tests 2–3 byte-identical.
4. **One launch per run (C4):** run `e586bcfa` log shows exactly one `page-measure: runtime` create/remove pair. Baseline run on `3008d9008` showed four.
5. **cheap lane:** `akrogon verify` receipt `verify leaf 094961175…: green` in `check-cheap-*.log`.

## Findings

### Fixes

None.

### Nits

- **N1 — `beforeAll` assertions report unattributed.** If the real-Chrome binary assertions fail, Bun reports an "Unhandled error between tests" rather than a named case failure. Cosmetic; the failure still fails the file and the operator reads the message. Would promote only if the pin mechanism changes.
- **N2 — `withProbe` callback typed `IsolatedBrowser`, hiding `browserContextId`.** Runtime-correct (ops branch on the field's presence); a `CaseBrowser` type would make the isolation visible to readers. Deferred: no behavior consequence today.

## Docs

`rendered-variant-review.md` and SKILL.md describe the CLI contract and record schema — unchanged by this diff (no flag, field, or output wording changed). No documented behavior changed; no AREA.md names these test files.

## Verdict

**ready**
