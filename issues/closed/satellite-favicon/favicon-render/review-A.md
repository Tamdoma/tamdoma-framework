# review-A: favicon-render

Base `5870a83d`, reviewed head `f2ee6a31d` (8 commits). Diff inspected
against plan D1–D16, brief criteria 1–10, design binding decisions and
exclusions. AREA.md check: no AREA.md files touched by the diff. Docs
check: SKILL.md gains the record description at :130; behaviour matches.

## Verdict: fix

## Fixes

- F1 — `renderer_upgrade` intent is written to the ledger before
  `planFavicons` runs (`render-sites.ts`: the `updateNetworkLedger` block
  at ~:477 precedes `planFavicons` at ~:512).
  - Source: a real operator command — `run-sites.ts --upgrade <file>` in
    the same run that hits `FAVICON_MARKS_EXHAUSTED` (a fresh site or
    `--favicon-reassign` site whose letter has no free mark) or
    `FAVICON_REASSIGN_NOT_TARGET`.
  - Consequence today: the ledger gains a `renderer_upgrade` intent with
    `status: "requested"` for a run that never rendered. Criterion 5
    explicitly names upgrade intents among the writes the halt must
    precede ("before any write of the run (records, dists, upgrade
    intents, variant assignments)"), and design leaf architecture states
    the plan phase runs "before any write of the run, including the
    upgrade intent". The e2e clean-tree proofs cover records/dists/variant
    assignments but not the ledger intent, so nothing catches this.
    `operator_intents` is an audit log (no consumer auto-executes
    `requested` entries), so the stale entry is misleading history, not a
    runaway action; a retry writes a second intent.
  - Repair: compute `versionBySiteId` and `faviconPlan` before the
    `updateNetworkLedger` block (planning only reads config, ledger and
    build records — it does not depend on the intent write).

## Nits

- N1 — `verifyFaviconRecord` never compares `record.site_id` to the site
  being rendered; a record carrying another site_id still passes the byte
  compare. Deferred: no reachable path today places a record at another
  site's `siteArtifactRoot`; promotion evidence would be a real site move
  or clone that renames the config id.
- N2 — `commitFavicon` for a new/reassigned site writes the record before
  `dist/favicon.png`; a PNG-write failure leaves a record without its PNG.
  Self-healing (the next render takes the verified path and rewrites the
  PNG); `writeAtomic` file failures are rare.
- N3 — a `renderer_upgrade` downgrade to <1.7.0 on a recorded site
  re-renders without writing `dist/favicon.png`; the record stays and the
  next 1.7.0 render self-heals. Deferred: upgrade intents are
  forward-only in practice.
- N4 — recipe `font_file`/`font_sha256`/version fields are recorded but
  never consulted at verify; draw always uses the committed font path and
  the running sharp. The byte compare covers the invariant; the fields
  are evidence, not inputs.
- N5 — `sharp` is `^0.35.4` in package.json: a later `bun update` that
  moves sharp/libvips and changes PNG bytes halts every recorded site
  with FAVICON_RECORD_MISMATCH, and no operator path re-baselines a
  recipe in place (`--favicon-reassign` also changes the mark). Detection
  is by design; the re-baseline gap is the nit.
- N6 — `FAVICON_MARKS_EXHAUSTED` reports `remaining=0` per blocked
  letter even when a reassigned site's own released mark was the only
  free candidate; the number names candidates for that site, not total
  letter capacity. Wording nit.
- N7 — `run-sites.ts` usage line prints `[--favicon-reassign site-id ...]`
  but the flag takes exactly one id per occurrence (repeatable).
- N8 — SKILL.md lists `favicon-assignment.json` and mentions
  `--favicon-reassign` under outputs but never adds `favicon_reassign` to
  the optional handoff inputs list at :94-97; the flag is reachable only
  via the direct CLI.

## Evidence

- Diff vs `5870a83d...f2ee6a31d` (159 files): favicon-marks library,
  favicon-assign plan/verify/commit, render-page/site-dist emission,
  renderer frozen at 1.7.0, fixture spine re-recorded, --favicon-reassign.
- `render.js` 1.7.0 contains no sharp/fontkitten (grep count 2 = the
  catalog import only); 1.6.3 bundle still emits logo-as-icon, matching
  criterion 8's byte-identical promise.
- Report claims test_changed/selftest/cheap exit 0 under the gate at
  `4b9eacef4`; two trailer-citation commits since then carry no code.
- Planned tests exist and map to every criterion (favicon-e2e.test.ts
  names criteria per test); favicon-marks.test.ts covers catalog
  cardinality and the FONTCONFIG_FILE font-independence case.
- Ordering trace for F1: `renderSites` lines ~469-490 write the intent
  before `planFavicons` at ~:510-520; `planFavicons` reads only
  `versionBySiteId` (:493) plus config/ledger/build records, so moving it
  first changes no behaviour.
