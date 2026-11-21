# Review A: first-paint-reuse

Base: `ba779b22280a8f2ddee21e125ed0e0ebac45d049` · Reviewed head: `c27dcd813a641b169c82d87e1c0de6a8059344c5`

## Verification evidence read

- `check route-verdicts: 0` — 11/11 helper tests pass (`check-route-verdicts-1795210683717-2175579.log`).
- `check hero-first-paint: 0` — 32/32 suite cases pass incl. all 9 reuse cases (`check-hero-first-paint-1795210806879-2178581.log`).
- `akrogon verify` green on `c27dcd813` (cheap group incl. `test:route-verdicts`).
- Plan's red-at-planning logs show all new cases failed for the intended reason before implementation.
- Red rerun not needed: everything green on the reviewed head.

## Judgment vs plan/brief/design

- D1–D7 implemented as planned; `key()` is the same memoized read `reused`/`pass` use (criterion 5 proven).
- D7 save ordering verified: sentinel return precedes pass/save; findings-failure run still records passes (D6 tracing sound).
- C4 applied: `integrations/lens/mockup-types.ts` in `dependsOn`.
- Criterion 6 held: exit codes, failure codes and finding lines untouched; all existing cases pass.
- No AREA.md touched. Doc claim audit: only `verification-gates.json` first-paint description changes; it states the reuse rule accurately (lock item 6). `post-build-gate.md` describes check semantics which are unchanged. No documented behavior changed beyond that line.
- Buffalo font-holding hunks correctly excluded (`motion-arms-after-fonts` scope).

## Findings

### Fix

**F1 — `dependsOn` omits `reaper.mjs`, a real checker dependency.** `verify-first-paint.js` launches the browser through `fileURLToPath(BROWSER_OWNER)` = `browser-owner/index.mjs`, which `spawn(process.execPath, [REAPER, ...])`s `browser-owner/reaper.mjs` (index.mjs:20,42). The lock's key must cover "the checker's code" — the same reasoning C4 applied to `static-http.mjs`'s `mockup-types.ts` import. An edit to `reaper.mjs` keeps every stored pass warm, so a reaper regression in process management would be masked by reuse until an unrelated input changed. Buffalo has the identical gap in all four consumers (grep: only `index.mjs` is ever listed), so this is a port-faithfulness gap the leaf should not inherit. Hits criterion 3 ("a change … to the checker or helper code … runs every route"). Repair: add `reaper.mjs` (or the `browser-owner/` directory, which `dependsOn` hashes recursively) to `dependsOn`, and extend the run.js static case to name `reaper.mjs` if the file form is chosen — actually prefer the directory form so future sibling files are covered automatically.

### Nit

None recorded.

## Verdict

fix

One Fix; repair is a small `dependsOn` change plus rerunning the first-paint suite.
