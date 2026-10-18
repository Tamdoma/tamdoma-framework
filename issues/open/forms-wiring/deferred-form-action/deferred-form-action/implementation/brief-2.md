# Sub-brief: deferred-form-action U2 — Gate 13 marker provenance

Worktree: `/home/ivan/.akrogon/worktrees/framework/deferred-form-action-u2`

## 1. Goal

Implement plan D3: in `lib/action-check.js` (`checkActionSection`, the Gate 13 form-provenance
check), resolve a bound literal action that is a deferred provider marker through
(`provider`, `route`) on `forms.yaml` entries, then receipt key under `--intake-root`, so the
marker carries real provenance and its named failures fire.

## 2. Acceptance criteria

1. Fixture `marker-provenance-ok` green: marker + matching `forms.yaml` entry + ready receipt →
   exit 0, UNVERIFIED `UNVERIFIED page1 form delivery-unverified https://submit-form.test/abc123`
   (the resolved endpoint, not the token).
2. Fixture `marker-final-declaration` green: marker + bound `forms.yaml` with no matching
   (provider, route) entry → `page1 form form-provenance action=formspark (no forms.yaml entry)`,
   exit 1.
3. Fixture `marker-unready-receipt` green: matched entry whose receipt entry `key=site/quote`
   has `protection: pending` →
   `page1 form form-provenance action=formspark (receipt site/quote pending)`, exit 1.
4. All other fixture cases green, including `marker-deferred-ok` (Gate 12 admission landed in a
   prior commit on this worktree's HEAD) and every `provenance-*` case byte-identical.
5. `action-function-regressions.test.ts` green.

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` — whole file (137
  lines); provenance match on (route, action) `:78-120`, header contract comment
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — its head for the
  exported `PROVIDER_MARKERS` (added by the preceding commit on this worktree) and
  `resolvePropValues`, `normalizeRouteValue` already required at `:34`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — `formsConfig`
  shape `{ entries, intakeRoot }` built `:195-205`
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/marker-provenance-ok/`,
  `marker-final-declaration/`, `marker-unready-receipt/` — the three cases
- `.claude/skills/_shared/schemas/forms-config.md` — entry fields `provider`, `form_key`,
  `action`, `source`, `source_ref`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-create-compositions/scripts/lib/action-check.js` only.

Inside the `for (const prop of Object.keys(props))` loop over `ACTION_NAME` props, where the
resolved literal `text` is non-empty:

- `const isMarker = PROVIDER_MARKERS.has(text)` (add `PROVIDER_MARKERS` to the existing
  `require('./candidate-binding.js')` destructure).
- Non-marker path: unchanged byte-for-byte.
- `formsConfig === null` branch: unchanged — UNVERIFIED with `text` for both paths.
- Marker path when `formsConfig` bound:
  - `matches = entries.filter(e => e.provider === text &&
      (pageRoute === null || normalizeRouteValue(e.source) === pageRoute))` — provider + route,
      with the existing action-only fallback mirrored to provider-only when the page carries no
      usable route.
  - `matches.length === 0` → `form-provenance`, target `action=' + text + ' (no forms.yaml entry)'`.
  - `matches.length > 1` → `form-provenance`, target `action=' + text + ' (' + n + ' forms.yaml entries)'`.
  - `matches.length === 1`: `sourceRef = matches[0].source_ref`; reuse the existing missing/
    unresolvable-under-`intakeRoot` shape → `action=' + text + ' (untraceable declaration)'`.
    Otherwise parse the receipt file with `yaml.load` (add `const yaml = require('js-yaml');` at
    the head, guarded by `try`/`catch` → same untraceable finding); find
    `receiptDoc.entries` entry with `key === matches[0].form_key`. Missing doc entries/missing key
    → untraceable. Entry with `protection !== 'ready'` → `form-provenance`, target
    `action=' + text + ' (receipt ' + form_key + ' ' + (protection || 'missing') + ')'`. Ready →
    `unverified.push({ page, consumerId, action: matches[0].action })`.
- Header contract comment: extend the `formsConfig` paragraph with the marker match rule
  (provider + route, receipt `form_key` + readiness) — keep it two lines.
- `checkActionSection` signature, finding shape, and non-marker behavior unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `candidate-binding.js` or any file under `test/` — Gate 12 admission landed in the
  preceding lane commit; the tests are locked. Exception: a red test that is wrong returns a
  mismatch, never a test fix.
- Do not add CLI flags, new finding rules, or provider calls — the gate stays offline and
  `form-provenance` is the only rule name this check emits for these paths. Exception: none.
- Do not hardcode `form_id`/endpoint derivation — the declaration's `action` is the recorded
  endpoint; receipt `form_id` consistency is the wiring layer's job. Exception: none.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception
  is a revised brief from A authorizing that change.

Restating: all exclusions above stand as written; only a revised brief from A authorizes a change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (its HEAD already carries
   the `candidate-binding.js` export).
2. Run `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` —
   confirm `marker-provenance-ok`, `marker-final-declaration`, `marker-unready-receipt` red.
3. Apply section-4 edits to `action-check.js`.
4. Re-run the verifier — all marker cases and every prior case green.
5. Run `bun test ./.claude/skills/design-create-compositions/test/action-function-regressions.test.ts`.
6. Commit `action-check.js` alone with message
   `fix(deferred-form-action): resolve deferred marker provenance by provider and route` (#248).

Size: 1 file, under ~12 turns.

## 7. Commands

Run inside the worktree, keep output via `akrogon run-check`:
- `akrogon run-check --name marker-gate13 -- sh -c 'node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js && bun test ./.claude/skills/design-create-compositions/test/action-function-regressions.test.ts'`

## 8. Done-when, evidence and report

All criteria in section 2 observed, the commit lands, and the run-check line cited. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
