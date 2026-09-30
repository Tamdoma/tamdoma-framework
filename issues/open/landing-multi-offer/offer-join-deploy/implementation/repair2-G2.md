# Repair2 G2: scoped normalization, redirect keys, parent refs (B-F12, B-F13, B-F6)

## 1. Goal

Scope gate normalization to URL references (B-F12), scope form-key extraction to `_redirect` controls (B-F13), and enable `../` needles inside the safe scoping (B-F6 continued).

## 2. Numbered acceptance criteria

1. Needle substitution applies only inside URL attributes (`href`, `src`, `srcset`, `action`, `poster`, case-insensitive, both quote styles) and `script`/`style` element text. Element prose is never substituted, even when it equals a loaded resource name.
2. `../` relative needles are generated (both base interpretations, query preserved) and the dot-exclusion plus its ponytail limit note are removed. B's repro (route `/offer-a/v/a`, `../shared/old.css` renamed to `../shared/new.css`, identical bytes) passes.
3. Form keys extract only from hidden `_redirect` input controls: find `input` tags whose `name` is `_redirect` (either attribute order, case-insensitive), take the `value`, parse `?form=<key>`. A support link `https://example.test/support?form=contact` alongside a declared form no longer yields a key.
4. New fixtures (auto-discovered `compare` mode): `16-text-equals-resource` (prose contains a loaded resource name, asset renamed same bytes → pass), `17-hidden-content-change` (B's Alice/Bob: heading + fetched bytes change → fail), `18-support-link-with-form-query` (declared form + support `?form=contact` link → pass), `19-parent-relative-rename` (B's `../` repro → pass).
5. All 15 existing fixture verdicts unchanged; `deploy-core.test.ts` gate-wiring block green (auto-discovers the new cases).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (captureRoute needles/substitution, FORM_KEY_RE, captureSite)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/run-fixtures.ts` (discovery)
- An existing `14-relative-asset-rename` + `09-undeclared-form-entry` case (patterns to mirror)
- Leaf `plan.md` check-fix notes round 2 (binding rules copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Wave 1.
Owns: `scripts/libraries/unchanged-output.ts`, `test/fixtures/unchanged-output/`. No other file (not deploy-core, not docs).
Consumes: nothing. Produces: repaired gate semantics (no interface change: same exports and `compareSites` signature).

Implementation notes: split raw HTML into substitutable spans (script/style element text + URL-attribute values) vs literal spans; apply the existing longest-first literal substitution per substitutable span and rejoin. Keep absolute + root-relative + relative needles; drop the dot-exclusion. Keep `?form=` value parsing but feed it only `_redirect` control values.

## 5. Do-not, reasons and exceptions

- Do not touch deploy-core or its tests; D2 owns them in wave 2. Reason: independent picks. Exception: none.
- Do not touch docs, reservation, or other fixtures. Reason: same-file conflicts. Exception: none.
- Do not weaken any existing fixture verdict. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Library for criteria 1-3: scoped substitution, `../` needles, `_redirect`-only keys. Derive each fixture's expectation before its code; show red then green per fix (new fixtures fail on unfixed code).
2. Fixtures 16-19 for criterion 4 following the 01-15 layout (`expect.json`, `offers.yaml`, `live/dist`, `candidate/dist`).
3. `run-fixtures.ts` plus the `deploy-core.test.ts` gate-wiring block for criterion 5.
4. Run section 7 command.

Advisory size: about 6 files plus fixtures and under 26 turns; single-theme gate work.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
