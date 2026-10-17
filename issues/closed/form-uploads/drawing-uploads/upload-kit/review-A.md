# Review A: upload-kit

- Base: `28d1f011c` (origin/main, unchanged through the pass)
- Reviewed head: `5fede8136`
- Diff scope: 3 new files, +463 — `kit/upload-settings.json`, `kit/upload-worker.mjs`, `test/upload-worker.test.ts`. Nothing else touched.

## Verification evidence

- `akrogon run-check --name 'upload-kit-tests' -- bun test --timeout=30030 ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts` on `5fede8136`: 25 pass / 0 fail (report.md).
- `akrogon verify` on `5fede8136`: `verify cheap: 0`, green (report.md; first attempt on `1320ed21e` red on lint, fixed by `5fede8136`).
- Local re-check this pass: `npx biome lint` on the three leaf files — clean.

## Judged against plan/brief

- D1–D2 (paths, bindings, namespaces, limits): settings file matches plan values exactly; worker reads all binding names from `settings`, so the file stays the single home the sibling leaves consume.
- D3 keys: per-IP `<host>:<ip>`, site `<host>` — asserted by tests.
- D4 sanitize: prototype `safeFileName` verbatim plus `''` → `'file'`; metadata-only, key carries `<uuid>.<ext>` — DC1 test asserts no client-name part in the key.
- D5 statuses: 403/415/413/429/400/404/405/410 all covered by named tests.
- D6 key grammar: anchored regex from `settings.types` keys; malformed → 400 before any bucket read; retention day-math is UTC-anchored both sides, future keys can't spuriously expire.
- D7 received-bytes cap: `readCapped` streams and cancels past the cap; test streams cap+1 with no `content-length` → 413. No header trust.
- D8 check order: Origin → name → type → limits → body → empty → put.
- DC2: every refusal the criterion names has a named test, plus ASSETS passthrough asserting the marker and recorded call.
- DC3: per-binding fakes; 200s then 429 after reported limit; key shape asserted.
- DC4: 410 with object still present; boundary key at exactly `retentionDays` still serves.
- DC5: console spies through upload/download/refusals; no key or body marker in logged args.

## Doc/index review

No `AREA.md` touched. Plan states no doc is affected: `SKILL.md` frontmatter lists only `kit/quickref.md`, and nothing enumerates kit members. Verified by grep — no documented behavior changed by this diff.

## Findings

None blocking.

- Nit: `handleDownload` reads `customMetadata?.name` with a key-suffix fallback. Only this worker writes the bucket under its own put (which always sets `customMetadata.name`), so the fallback is dead code today, not a defect. Promotes to a Fix only if another writer to the same bucket is introduced.
- Nit: `upload-worker.mjs` is not linted (repo `lint` script checks `.claude` but biome skips `.mjs` here — observed "Checked 1 file" for the test only). Styling defects in the worker escape lint; the test suite still enforces behavior. Deferred because widening the lint glob is scope outside this leaf.
- Nit: `x-file-name` uses `decodeURIComponent`, so `+` stays a literal plus rather than a space. Matches the prototype and the declared browser script uses `encodeURIComponent` (which emits `%20`), so no real client path produces `+`. Would matter only for a hand-rolled sender that form-encodes the header.

## Verdict

ready
