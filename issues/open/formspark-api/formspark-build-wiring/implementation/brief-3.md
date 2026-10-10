# Brief 3 — U3: form-provenance route+action match

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u3`
Plan: `plan.md` D6 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`.

## 1. Goal

Fix the `form-provenance` rule so provisioned forms shared across routes stop false-flagging. The rule today flags a wired action matching zero or 2+ `forms.yaml` entries — under the new contract the same `form_id` legitimately renders on several routes (one `forms.yaml` entry per route+action). Match becomes (page route, action): flag when zero entries match both, or 2+ entries match both on the same route.

## 2. Acceptance criteria

1. `action-check.js` `checkActionSection`: for each wired `action` prop value, first filter `formsConfig.entries` by `entry.source` normalized to the same form as `page.route`/`page.slug` (reuse the same normalization the CLI applies to routes — `normalizeRouteValue` semantics: lowercase, strip `#`/`?`, leading `/`, strip trailing `/`), then match on `entry.action === value`. Zero matches → `form-provenance` `action=<v> (no forms.yaml entry)`; 2+ matches → `... (<n> forms.yaml entries)`; exactly 1 → existing `source_ref` resolution check under `intakeRoot` unchanged (an unresolvable `source_ref` still flags). When the page has no resolvable route, keep action-only matching (no regression on template/unknown pages). `unverified` recording unchanged.
2. `check-candidate-bindings.js`: doc comments updated (`--forms-config`, `--intake-root` flag docs and the header comment describing provenance matching) to say match is by page route + action and `source_ref` resolves under `--intake-root` against the provision receipt; no flag rename needed (`--intake-root` stays the resolution root — it resolves `.spec/...` receipt refs just as it resolved intake refs).
3. `composition-validator.md` (~lines 320-327): same wording updates — `form-provenance` description says route+action matching and receipt `source_ref`.
4. Fixtures: update `provenance-ok`, `provenance-mismatch`, `provenance-unverified` — `forms.yaml` entries gain `form_key` (e.g. `site/quote`) and `source_ref` pointing at a `formspark.yaml` receipt file under the case's intake-root (add the receipt file, drop `formspark-quote.txt`). Add one NEW case `provenance-shared-form`: two pages (or one composition whose writer route maps to a page) render the same `action` on different routes, `forms.yaml` has one entry per route each with a distinct `form_key` and receipt `source_ref` → `expectFindings: []`, `expectUnverified` records both, `expectExit: 0`. Verify `verify-action-check-fixtures.js` needs no runner changes (flags reuse).
5. `action-function-regressions.test.ts`: only if it constructs `formsConfig` inline — update to the new entry shape.

## 3. Read-first

- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` (whole file)
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (normalizeRouteValue ~133, formsConfig build ~181, checkActionSection call ~361, pageArg ~301)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (~320-327)
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` and `test/action-check-fixtures/cases/provenance-*` (full case shape), `test/action-function-regressions.test.ts`
- `integrations/formspark/receipt.ts` (receipt field names for fixture YAML)
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (comments/flag docs only — no logic change beyond what matching needs)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-{ok,mismatch,unverified}/` + new `provenance-shared-form/`
- `.claude/skills/design-create-compositions/test/action-function-regressions.test.ts` (only if needed)

Interface note: `checkActionSection` signature unchanged; `formsConfig.entries[]` now carry `form_key` + receipt `source_ref` but only `action`, `source`, `source_ref` are read.

## 5. Do-not

- Do not rename the `--intake-root` flag or `form-provenance` rule id — consumers and recorded vocabulary depend on them.
- Do not add receipt-schema parsing to the checker (it checks `source_ref` resolvability only; receipt field checks live in `validation/form-integration` docs and the build).
- Do not touch other rules (action-missing, placeholder, contact) or fixture cases outside provenance-*.
- Do not edit `forms.yaml` consumers in other skills.
- Mismatch rule: if `page` carries no usable route for non-template compositions, return a mismatch describing the actual `pageArg` shape rather than inventing a route source.

## 6. Ordered steps

1. Read read-first files; locate route normalization to reuse.
2. Edit `action-check.js` (criterion 1).
3. Update comments in `check-candidate-bindings.js` + `composition-validator.md` (2-3).
4. Rewrite the three provenance fixtures + add `provenance-shared-form` (4-5).
5. Run commands; fix until green. Deliberate-break check: point one fixture entry's `source` at a wrong route → `form-provenance` fires; revert.

Advisory size: ~8 files + 1 new case dir, under 40 turns.

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun run test:action-check
```

## 8. Done-when

`test:action-check` green including the new shared-form case; route+action match proven by the deliberate-break check; `Test-Change:` trailer naming the changed fixture/test files with reason "provenance matches route+action; forms.yaml entries carry form_key + receipt source_ref".

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
