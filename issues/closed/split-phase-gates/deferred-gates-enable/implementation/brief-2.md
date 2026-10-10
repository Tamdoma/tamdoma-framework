# Brief-2: correct-build fixture template (U2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/deferred-gates-enable-u2

## 1. Goal

Plan D4/D7: a committed static fixture project that all four real verifier scripts accept (exit 0) with gate-list args, plus four verified single-break mutations recorded for the test unit. Serves brief criteria C1-C3.

## 2. Numbered acceptance criteria

1. Every file below exists under `.claude/hooks/tests/fixtures/deferred-gates-enable/` and each of the four section-4 commands exits 0 against the template.
2. `MUTATIONS.md` in that dir documents four single-break mutations (one per gate) with exact file edit and expected finding; each was verified on a scratch copy to fail only its own script with that finding while the other three still exit 0.
3. The template holds two populated build dirs (`dist/` correct, `dist-stale/` populated and different); running one dist-reading script with `--dist-root` pointed at each dir gives different outcomes, proving the arg selects the build.
4. The section 7 command passes.

Expected findings (plan D7): architecture Check 10 truncation; `SITEMAP_MISSING_ROUTE`; `CONSENT_LIFECYCLE_OPEN`; `SCHEMA_PLANNED_ROUTE_MISSING`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` (the four entries and their args)
- The four scripts: `.claude/skills/dev-build-astro/scripts/verify-{astro-architecture,sitemap,consent-lifecycle,schema-conformance}.js` (blocking findings only; form verdicts do not block)
- Pass corpora to reuse, not reinvent: `scripts/fixtures/consent-lifecycle/*-pass/`, `scripts/fixtures/schema-conformance/{local,national,ecommerce}/`, `scripts/fixtures/sitemap/{base-directory-pass,base-file-pass,directory-format-pass}/`, arch sub-fixtures under `test/{markdown-field-fixtures,layout-head-slot-fixtures,sitemap-finalizer-fixtures,site-url-fixtures}` and `scripts/fixtures/font-delivery/`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: one coherent route inventory shared by all dist reads (sitemap.xml, `.build-origin.json` routes, dist html files, schema plan bindings, consent wiring in the same html).

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/fixtures/deferred-gates-enable/**` only (template files plus `MUTATIONS.md`).
- Chunks that must land first: none. Shared test resource: none. Wave: 1. Consumed output: none; produces `MUTATIONS.md` for U3.
- Gate-list invocations (run from repo root, `<t>` = template project dir):
  - `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <t> --composition-maps-path <t>/composition-maps --component-library-path <t>/component-library.html --strict --dist-root <t>/dist`
  - `bun .claude/skills/dev-build-astro/scripts/verify-sitemap.js <t> --dist-root <t>/dist`
  - `bun .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js <t> --analytics-config-path <t>/analytics-config.yaml --dist-root <t>/dist`
  - `bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <t> --schema-recommendations-path <t>/schema-recommendations.md --dist-root <t>/dist`
- Template notes: keep it self-contained under one project dir; exclude `.build-published.json` (the test writes it with an absolute `built_root` at runtime); keep routes minimal (2-3) but coherent across every reader; architecture Check 26/27 need the kit-pair files (`astro.config.mjs`, `sitemap-finalizer.cjs`, `site-url.cjs`) byte-consistent with the kit contract, copy them; consent needs a closed lifecycle with real wiring, not string mentions.

## 5. Do-not, reasons and exceptions

- Do not edit any script, lib, hook, skill doc, or gate list: verifier behavior belongs to prerequisite leaves; this unit only assembles data the current scripts accept. Exception: none.
- Do not invent new verifier behavior or relax a check to make the fixture pass: a script that cannot pass on a reasonable fixture is a mismatch with the failing output as evidence. Exception: a revised brief from A.
- Do not commit `node_modules` or toolchain products: the committed `dist/` is hand-placed fixture data, so keep every file small and intentional. Exception: none.
- Do not widen scope on surprises: return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing the change.
- Restated: data only inside the owned dir, scripts stay untouched, unpassable checks are mismatches; anything beyond that needs a revised brief.

## 6. Ordered steps

1. Inventory the pass corpora and each script's blocking findings; sketch the coherent route inventory (criteria 1, 3).
2. Write the template project files (criterion 1).
3. Run the four section-4 commands; iterate on data only until all exit 0; paste all four results (criterion 1).
4. For each gate, copy template to scratch, apply one single-break mutation, run all four scripts, record pass/fail per script; write the four verified mutations plus expected findings into `MUTATIONS.md` (criterion 2).
5. Point one script at `dist/` vs `dist-stale/` with differing content; paste both outcomes (criterion 3).
6. Run the section 7 command; paste output. Commit only the owned dir.

Advisory size: about 20 small files, under 60 turns.

## 7. Commands

```sh
export AKROGON_BASE=0892ca8e2e395504a1bafdbf727d74a50714faa8
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the chunk is committed. Report the commit ID, template layout, the four green command outputs, the four mutation verifications, the dist-root selection outputs, and section 7 output. No Test-Change trailer (no existing test file touched).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
