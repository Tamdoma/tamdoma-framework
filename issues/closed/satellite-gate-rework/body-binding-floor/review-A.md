# review-A: body-binding-floor

Base `042d4644d`, reviewed head `72fb8e31a`.

## Verdict: fix

## Fix

- F1. `contact-page-e2e.test.ts` red: `renderSites` halts `SATELLITE_BODY_BINDING_STALE ... detail=body_missing` for every page (100+ rows). Source: a real render run on the leaf head — `check review-contact-e2e: 1 check-review-contact-e2e-1792613922207-1178417.log`. Cause: the test's own harness (`contact-page-e2e.test.ts` ~L195-212 + `writeManifest`/`writeEvidence` helpers) stores session bodies under `<root>/session-bodies/` and never writes `04-content/bodies/` or `04-content/evidence/`, so the new check sees bindable `pages[]` with no body file. Consequence today: one e2e in `test:render-satellite` (a configured merge check via `merge_covers`/`verify`) is permanently red on this leaf. Criterion 3 (unedited network proceeds) broken on this consumer path. Repair: materialize `04-content/bodies/<slug>.body.md` (and evidence `generation.body_sha256` if the helper doesn't already write it to `04-content/evidence/`) in the same helper, mirroring `fixture-ctx.ts` `synthesizeBodyBindings`; the session body written is already pre-assemble input so `finalBodyFor` parity holds.

## Nits

- N1. `staleBodyBindings` skips a `weave-manifest.json` that exists but is corrupt/non-JSON, or non-object entries in `pages[]` — `readJsonOrNull` returns null, `pages` isn't an array, the site checks nothing. Consequence: a corrupt manifest sails through a check whose stated rule (D5) is "unverifiable flag, never skip" — but D5's literal text says "a manifest without `pages[]` checks nothing," and a corrupt manifest is not shown reachable from a real producer (weave writes atomic JSON). Promote to Fix if a realistic corrupt-manifest source appears or if reviewers read D5 as covering parse failure.
- N2. `report.md` criterion-4 row names `bun test` without the planned `--isolate` flag; the run was a superset of the same files on the same head, all green, so the criterion is proven — flagged only as a report/command fidelity nit.

## Evidence

- `check review-contact-e2e: 1` (above) — the F1 red run.
- `check review-ws-suite: 0` — 103/103 workspace tests green.
- `check review-photogate: 0` — fixture-ctx synthesis covers it.
- `check c1-c3-render: 0`, `check c2-c3-discard: 0`, `check c2-gate: 0`, `check c4-parity: 0`, `check v2-blocked-entry: 0`, `check cheap: 0` (implement's runs, reviewed in `report.md`).
- `git diff` reviewed: `assemble-page.ts` extraction is behavior-equivalent (swap branch returns `'\n' + sessionBody.trimStart()`; sentinel check moved to `final_body`, equivalent since sentinel survives `'\n'+trimStart`); `body-binding.ts` reads real manifest fields (`kind`, `links[].position='body'`, `generation.body_sha256`, `anchor_judgments_body_sha256` — verified against the checked-in fixture manifest); call sites land per plan D4; reject reaches the check via `assertReviewedBuilds` and `haltReject(message.split(':')[0])` surfaces the code because `BodyBindingHalt.message` leads with `SATELLITE_BODY_BINDING_STALE:`.
- Test-Change trailers in `c13538d8c` checked against the path rule: 4 fixture/test paths, all correctly cited as additions with "no existing expectation changed" — verified true in the diff (fixture.ts adds fields, fixture-ctx adds a function, render-fixture-run adds a flag, test file adds one case).
- AREA.md/index: no `AREA.md` names satellite paths; `docs/reference-index.md` has no satellite lib listing — nothing stale.
- Docs: SKILL.md/quickref lines name the code and the rebind entry; consistent with the new behavior.
