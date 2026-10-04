Done. Commit `942e955aa`.

## Report (brief-8 section 8)

### Verdict table

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| `test/gates/dist-dir.test.ts` | `default dist dir is dist` | keep | proves default arg contract every gate relies on | `bun test ./test/gates/` 15 pass |
| `test/gates/dist-dir.test.ts` | `--dist-dir value wins` | keep | proves flag overrides default; all emdash gates pass `--dist-dir dist-emdash` | same |
| `test/gates/dist-dir.test.ts` | `--dist-dir without a value falls back` | keep | proves flag-without-value and flag-followed-by-flag degrade safely | same |
| `test/gates/dist-dir.test.ts` | `resolveDistDir joins flag onto project` | keep | proves join contract | same |
| `test/gates/dist-dir.test.ts` | `resolveDistDir accepts a plain dir name` | keep | proves empty→default, bare-name→join | same |
| `test/gates/run-gates.test.ts` | `exits 0 on the test crawl dir` | keep | proves all 16 gates run and aggregate green | 3 pass |
| `test/gates/run-gates.test.ts` | `exits non-zero naming the failed gate` | keep | seeds missing 404.html → `default-404: FAIL`, exit 1 | same |
| `test/gates/run-gates.test.ts` | `reports two independent gate failures` (added, D6) | keep | seeds missing 404.html + sitemap.xml → exit 1 with `default-404: FAIL` and `sitemap-shape: FAIL` | output below |
| `test/gates/script-execution-base-url.test.ts` | `--base-url runs against given origin` | keep | real local server + stub browser adapter, asserts report fields | 2 pass |
| `test/gates/script-execution-base-url.test.ts` | `--base-url rejects non-absolute URL` | keep | asserts `SCRIPT_EXECUTION_BASE_URL_INVALID` exit 1 | same |
| `test/gates/sitemap-emdash.test.ts` | 5 tests (pass / count mismatch / static bucket / served collection route / missing sitemap) | keep | each failure row seeds a real fixture break and asserts the gate's exact coded rejection | 5 pass |
| `test/spine.test.ts` | `exits 1 naming conversion stage on broken fill seed` | keep | proves stop-at-first-failure reports the stage and the seeded code | 13 s green |
| `test/spine.test.ts` | `runs four stages, fixture identical` | keep | proves the full conversion→launch→fixes→checks chain; asserts recordings, receipts, no token leak, fixture hash unchanged | 112 s green |
| `test/e2e.spec.ts` | scenario `admin shows branding; logo meets contrast check` | keep | real dev-bypass sign-in, CSP scoping, contrast check on served assets | not run (AC10) |
| `test/e2e.spec.ts` | scenario `croatian labels in picker and form` | keep | proves localized admin UI end to end | not run (AC10) |
| `test/e2e.spec.ts` | scenario `sidebar collections and list rows load` | keep | proves seeded content renders in admin | not run (AC10) |

Mapping table for non-keep rows: none. Every existing check is `keep`; the only new check is the D6 case. `e2e.spec.ts` stays Playwright — the `underBun` skip is correct (Playwright cannot register under Bun); judged by reading per AC10, it can run in this checkout.

### Runner audit

Audited `run-gates.ts`, `spine.ts`, `verify-first-boot.ts`. `run-gates` runs every blocking gate and prints each verdict plus one summary (no masking). `verify-first-boot` collects all `findings` across checks 1–6 and writes them to `first-boot.json` (no masking). `spine` stops at the first failed stage because later stages consume earlier outputs — a dependency, not masking; its report names the failed stage. **No first-failure masking found.** The audit did surface two real spine bugs: the new `listHeadFiles` guard (a25ea8fc3) ran the real `git ls-tree` against the non-repo scratch project (deterministic `LAUNCH_GUARD_FAILED` — the brief's "33 s flake" was this, not a flake), and `runStep`'s combined stderr+stdout 30-line tail could slice away the step's coded error line (why the broken-seed run lost `MANIFEST_COLLECTION_MISSING`).

### D6 case output

```text
(pass) run-gates reports two independent gate failures in one run [664.59ms]
```

Full log: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-emdash-u8/.temp/run-gates-test.log`

### Seeded-break red/green pairs

No removed/replaced/advisory rows, so no test-level seeded breaks were required. The spine repair itself has red/green evidence:

- Red (pre-fix, this checkout): `LAUNCH_GUARD_FAILED: bringup:conversion-receipt listHeadFiles failed: fatal: not a git repository` — `.temp/spine-test.log`
- Green (post-fix): `(pass) spine exits 1 naming the conversion stage on a broken fill seed [12794.67ms]` + `(pass) spine runs four stages … [111737.07ms]` — `.temp/spine-test-2.log`

### Changed files and reasons

- `test/gates/run-gates.test.ts` — D6 two-failure aggregation proof.
- `test/spine.test.ts` — `BROWSER_CORE_RUNTIME_DIR` short name + browser-launch retry (conversion-a repair), `result.out` printed on exit-code failures (observability gap from the flake).
- `scripts/spine.ts` — `listHeadFiles` replay dep (un-replayed a25ea8fc3 guard made gated-launch fail deterministically); `runStep` tails stdout and stderr separately so the step's coded error survives.

### Tests run

- `bun test ./test/gates/run-gates.test.ts` → 3 pass
- `bun test ./test/gates/` → 15 pass, exit 0 (`.temp/gates-dir-test.log`)
- `bun test ./test/spine.test.ts` → 2 pass, 125 s (`.temp/spine-test-2.log`)
- `AKROGON_BASE=23fe386… bun run hooks:parity` → 17 pass
- `bun run contracts:verify` → ok

### Known limitations

`e2e.spec.ts` not executed — Playwright run belongs to assembly (AC10); judged by reading, no evidence it cannot run in this checkout.

### Unverified criteria

None blocked. Criterion 2's verdict is keep-by-reading as the brief prescribes.

Commit: `942e955aa`