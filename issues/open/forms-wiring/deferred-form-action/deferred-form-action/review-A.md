# Review A — deferred-form-action (#248)

- Base: `54e11496320a27c0ee5b94220a15cd54b9631168` (AKROGON_BASE)
- Reviewed head: `b844a3ce6`
- Diff: `git diff 54e114963..HEAD` — 40 files, +509/−6. Product diff is two files:
  `candidate-binding.js` (+`PROVIDER_MARKERS`, +`submitBound` skip), `action-check.js`
  (marker provenance branch); plus `blueprint-fixture.ts` planter repair, 7 fixture
  case dirs, and two doc lines (`forms-provision.md`, `composition-validator.md`).

## Evidence

- `verify-action-check-fixtures.js`: 35/35 PASS on `b844a3ce6` (`implementation/check-action-check-1792297303575-1859291.log`). Fixture set covers every criterion-2 failure shape by name plus admission and provenance success.
- `bun test action-function-regressions.test.ts`: 16/0 on `b844a3ce6`.
- `bun run hooks:typecheck`: clean.
- `akrogon verify`: green on `b844a3ce6` (`implementation/check-cheap-1792297335543-1861314.log`).
- Live `real-site-form-marker` on `b844a3ce6` (`implementation/check-live-marker-1792297931156-1872405.log`): `gate-12-marker`, `page-wired`, `built-page`, `forms-yaml-entry`, `form-keys-published`, `get-only-budget`, `no-browser-submit`, `retained-form-identity`, `read-back-ready` PASS; only `post-build-gate-clean` red (fixture fidelity — nav spec shape, `/about` hrefs, `home`-vs-`index` composition slug, schema route keys, missing `comp-rich-text`), unchanged from the sibling leaf's merged state and outside this diff.
- Red-first ordering: fixture commit `c9a9c5fb3` precedes all product commits; `git diff c9a9c5fb3..HEAD` touches no fixture file.
- Frozen-file integrity: all 35 `state.yaml` `frozen:` entries match `git hash-object` at the reviewed head.
- `Test-Change:` trailers: `c9a9c5fb3` carries a real trailer citing the new cases; `b844a3ce6` changed `blueprint-fixture.ts`, which the `src/test-files.ts` path rule does not match — no trailer owed (the `Test-Change:` text in its body is harmless surplus).

## Judgment

- Admission predicate is binding-side (`ACTION_PROP` + bound non-blank `SUBMIT_PROP` on the bound props), matching the locked contract "form action with its submit binding"; the Props-keyed earlier version was corrected in-branch with a recorded implementation note. Component Props are legitimately unreadable when the map entry is not `matched`, so the repair is the right boundary, not a loophole: `marker-missing-submit` (unbound/blank submit) still fails both gates.
- Marker provenance matches `(provider, normalized source)` then `form_key` → receipt `protection === 'ready'`, mirroring the existing (route + action) match structure and its named finding formats in plan D3. Multi-match, no-match, untraceable, and unready shapes each carry their own target string.
- Criterion 3's "final page with `action="formspark"` fails" is proven by `marker-final-declaration` (entry exists for a different route → `no forms.yaml entry`), and the live case shows the composition-level marker surviving to emit the real endpoint end-to-end.
- Docs: `forms-provision.md` now names the literal marker where it prescribes it; the Gate 13 paragraph in `composition-validator.md` matches the implemented match rule. No documented behavior otherwise changed. No `AREA.md` in the diff. No `learnings/` changes.

## Nits (deferred, non-blocking)

- **N1 — malformed marker entry passes as `UNVERIFIED` with a junk action.** A matched `forms.yaml` entry lacking `action` (or literally `action: formspark`) yields `UNVERIFIED <page> <id> delivery-unverified undefined|formspark` instead of a provenance finding. Deferred: only a handcrafted declaration produces it — the declaration writer emits `action` per `forms-config.md` (required field) and no pipeline path drops it. Promotes to Fix if a real run is shown to write an action-less or marker-valued entry.
- **N2 — two same-provider markers on one route fail.** Marker resolution is `(provider, route)` because the marker carries no `form_key`; two formspark forms on `/contact/` produce `(2 forms.yaml entries)`. Deferred: same-route dual-provider-identical forms are not in the fixture or live evidence; failing loudly on ambiguity beats silently choosing an entry. Promotes if a real page binds two same-provider forms on one route.
- **N3 — `post-build-gate-clean` red on the live case.** Fixture-fidelity gaps in the planted harness (nav spec, `/about` hrefs, planted `home` slug, schema route-key shape, `comp-rich-text`), identical on the merged sibling leaf; outside this diff. Worth its own leaf only if a criterion needs a clean finalize gate.

## Verdict

`nits` — no Fixes. All three done-criteria hold on the reviewed head.

## Test-Change trailers in `54e114963..HEAD`

- `c9a9c5fb3` — `Test-Change:` citing the new marker cases; consistent with the red-first evidence in `implementation/check-action-check-1792292406942-3976375.log`.
