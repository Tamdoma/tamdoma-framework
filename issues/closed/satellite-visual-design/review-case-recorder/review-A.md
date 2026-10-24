# Review A: review-case-recorder

Base: `a66a2ff9e` · Reviewed head: `3d45fffa2` (implementation `385f277e3` + trailer-only `3d45fffa2`)

## Verification evidence

- `akrogon run-check --name check-unit-outcome-proof -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
  → `check check-unit-outcome-proof: 0 …/check-check-unit-outcome-proof-1792617409164-2871547.log` — 22/22 green on `385f277e3`, incl. all six case-machinery tests and the per-case replay with `assertCaseResult`.
- `akrogon run-check --name unit-outcome-spine -- bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts`
  → `check unit-outcome-spine: 0 …/check-unit-outcome-spine-1792617409419-2871717.log` — 29/29 green on `385f277e3`.
- `akrogon verify` → `verify cheap: 0 …/check-cheap-1792617499043-2882734.log`, `verify leaf 385f277e3: green`.
- Dry-run spot check: `--kind rendered-review --dry-run` prints the recorded handoff shape and argv (observed during implement).
- Malformed-case probe (run during review): `loadRenderedReviewCase` on a case missing `sites/`, missing `review-manifest.yaml`, or missing `sites/<reviewed>/` throws raw `ENOENT` `Error`, not `RenderedReviewCaseError` — trace for F1.
- `Test-Change:` trailers on `a66a2ff9e..HEAD` cover every deleted/moved fixture path, the two modified `.test.ts` files, and the added transcript path (`1fa3ac75e`, `385f277e3`, `3d45fffa2`).

Docs: no AREA.md names the proof driver or fixture tree; `.claude/workflow/AREA.md` has no claim the diff makes stale. The recording README and driver/test header comments were updated in the diff. No documented behavior changed beyond those.

## Findings

### Fix

- **F1 — Case validation escapes the named-error contract for three common malformations.**
  `loadRenderedReviewCase` throws a raw `ENOENT` `Error` (not `RenderedReviewCaseError`) when
  `sites/` itself, `sites/<id>/` for a config-listed site, or `review-manifest.yaml` is absent:
  the `fs.statSync(siteCaseDir(...))` loop, the `fs.readdirSync(sitesDir)` and the
  `loadYaml(fs.readFileSync(review-manifest.yaml))` reads have no existence checks. The driver
  then prints the uncaught stack (`[run-unit-outcome-proof] FAILED: …ENOENT…`) instead of
  `case '<dir>' refused: <field>: <detail>`; the refusal still exits 1 before launch.
  Realistic source: an operator hand-edits a committed case — a mistyped `sites/<id>` rename or
  a deleted `review-manifest.yaml` — and gets an unhandled stack naming a syscall, not the field
  that is wrong. Consequence today: the refusal path this leaf ships produces an
  undiagnosable error on ordinary malformed input; criterion 4 establishes the named-error
  refusal style (`is refused … with a named error`) that these paths break. Fix: existence
  checks before the `statSync`/`readdirSync`/`readFileSync` calls throwing
  `RenderedReviewCaseError` with the field (`sites`, `sites/<id>`,
  `review-manifest.yaml`). Location: `lib/rendered-review-case.ts` `loadRenderedReviewCase`.

### Nits

- **N1 — Spine stage 1 replays only the first rendered-review case.** `recordingDirOf` returns
  `cases[0]`, so when `review-profile-teeth` commits its two cases the spine replays none of
  them (the sibling checker does enumerate every case). No consequence today — only `stub`
  exists — deferred; promotes to a Fix when a second case lands silently unreplayed.
- **N2 — `case.yaml` `name` is not sanitized.** `fixtureRelFor` interpolates it into the fixture
  path; a `name` containing `/` or `..` writes a recording outside `<kind>/<name>/`. Operator-
  authored input only, no attacker reachability; defer.
- **N3 — `dryRun` test helper lost its timeout.** `Bun.spawnSync` in the rewritten helper has no
  `timeout`; a hung driver hangs the test file instead of timing out. Minor test-machinery gap.
- **N4 — `measured_json`/`*.png` payloads are not validated at load.** A malformed measured JSON
  passes pre-launch validation and fails only inside the worker session. Criterion 4 names only
  the two refusal cases; coverage gap, defer.
- **N5 — Case is loaded three times on the live path** (`main` validation, `seed` inside
  `runKind`, `fixtureRelFor`). Trivial cost; no consequence.

## Verdict

`fix` — one Fix (F1), five Nits.

## Requested next

`check.repair` → check-issue slot B.
