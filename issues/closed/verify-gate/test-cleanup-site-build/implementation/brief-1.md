# Sub-brief U1: dev-build-astro scripts + consumed fixtures judgment

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u1` (detached at base `23fe38631`).
Leaf folder (artifact target, NOT a code tree): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.

## 1. Goal

Judge every assertion/scenario in the test surface owned by this unit of leaf `test-cleanup-site-build`, repair kept checks at the cheapest level, and produce evidence artifacts per plan.md decisions D1–D5, D9. Verdict question (locked): "if a real guarantee broke — required behavior, security, money/spend, data — would this check catch it?" Verdicts: `keep` (repair brittle wiring at cheapest level) / `merge` or `replace` (name the surviving or replacement proof; it lands and passes before the old check is removed) / `advisory` (name who uses the signal) / `delete` (protects no guarantee) / `open` (missing evidence, keeps running unchanged). Split mixed files. Slow, old, red or snapshot are never reasons. Exact-output checks keep blocking only for a named contract or consumer; otherwise check meaning or become advisory. Rows with missing evidence keep running unchanged.

## 2. Acceptance criteria

1. Every owned file/scenario has one verdict row with evidence in the verdict artifact (§8).
2. Every removed/replaced/advisory-ized check has a seeded-break proof per D3: a fixture-mode break (new negative fixture under the proof's own fixture root, or a seed-break scenario in the proof runner). Never mutate production code to seed. Expected answers hand-written, never derived from the code under test.
3. Every runner you change that runs multiple cases reports all failures: a meta-test under `dev-build-astro/test/` copies the fixture root to `os.tmpdir()` scratch (outside any git repo), corrupts two cases, runs the runner as a child process, asserts exit≠0 and both case names in output. A runner you do NOT change needs no meta-test.
4. All owned scripts exit 0 alone after your change (list in §4).
5. No `package.json` edits; no edits outside owned paths; no files under `issues/` anywhere in the worktree; no new test files beyond what seeded-break fixtures and meta-tests require — extend existing tests first.
6. `bun run hooks:parity && bun run contracts:verify` pass after your change.
7. Commit your chunk only; return the commit ID.

## 3. Read-first

- `learnings/LESSONS.md` (worktree root) — esp.: `bun test <path>` needs `./` prefix; fixture shims need `chmod 0755`; fixture servers for blocking spawns go in a Worker thread; git-negative fixtures need scratch outside repositories.
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — reference fixture-runner shape (walk case dirs, materialize to tmpdir, run real verifier, report).
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — multi-mode `--self-test-*` runner.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/dev-build-astro/scripts/verify-*.js` and `verify-*.ts` — ALL of them, including orphans not referenced in package.json (`verify-404.js`, `verify-archetype-intent.js`, `verify-astro-checksums.js`, `verify-astro-data-granularity.js`, `verify-composition-coverage.js`, `verify-consent-lifecycle.js`, `verify-content-specimen.js`, `verify-emdash-queries.ts`, `verify-emdash-seed.ts`, `verify-h1-meta-content.js`, `verify-markdown-leak.js`, `verify-metadata-boundary.js`, `verify-mockup-fidelity.js`, `verify-route-source-fixtures.js`, `verify-variant-parity.ts`, plus the registered ones). Runtime gates (no self-test mode and not referenced by any test) are production code — record one informational row each, judge only whether they have test coverage; if their `--self-test` exists but is unregistered, verdict the test-coverage row (register = a wave-2 note, do not edit package.json).
- `.claude/skills/dev-build-astro/scripts/fixtures/**`
- `.claude/skills/dev-build-astro/test/` fixture dirs consumed by scripts: `canonical-data-source-fixtures`, `extract-template-family-fixtures`, `image-prop-wiring`, `layout-head-slot-fixtures`, `markdown-field-fixtures`, `n1-content-source-fixtures`, `route-source-fixtures`, `section-content-purity`, `section-required-fields`, `sitemap-finalizer-fixtures`, `site-url-fixtures`, `variant-parity-fixtures`
- `.claude/skills/dev-build-astro/scripts/lib/**` — only to repair wiring a kept proof needs (e.g. a shared helper); never to weaken a check.
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js`, `transform-mockup-prefix.js`, `migrate-to-baseline.js` — judge their role in owned checks.
- `skills:generate-schemas` target: `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts` (generator, not a check — informational row).
- New meta-tests/seeded fixtures may be added under the owned dirs above.

Owned package.json scripts whose exit-0 you must preserve (do not edit the file; verify by running): `test:motion-coverage` (first half only — `dev-create-pitch` half is U3), `test:mockup-prefix`, `test:script-execution-gate`, `test:canonical-data-sources`, `test:section-required-fields`, `test:section-content-purity`, `test:analytics-id-gate`, `test:schema-conformance`, `test:sitemap-finalizer`, `test:site-url`, `test:sitemap-shape`, `test:nav-closure`, `test:nonindexable-archetypes`, `test:image-prop-wiring`, `test:extract-template-family`, `test:page-map`, `test:variant-parity`, `test:font-delivery`.

Note: `test:motion-coverage` and `test:sitemap-finalizer` are `A && B` chains that hide B's failure when A fails — record this for wave 2 (U4 restructures the script entry); if the underlying verifiers already aggregate cases, the restructure is trivial.

Baseline (at base commit): all listed scripts PASS except `test:emdash-kit` (U2's problem, not yours).

Shared resources: none beyond the wave-2 package.json handoff. Prerequisite for: U4 wiring.

## 5. Do-not

- Do not edit `package.json`, `issues/config.yaml`, or anything under `issues/` in the worktree — registration happens in wave 2 (reason: serial edit; leaf artifacts are rejected on the branch).
- Do not touch `dev-build-astro/test/` dirs outside the fixture list in §4 — U2 owns them (reason: disjoint paths).
- Do not delete a check whose replacement has not landed and passed (locked design: replacement before removal).
- Do not weaken kept checks to green the suite — repair wiring at the cheapest level instead.
- Do not add fallbacks, broad try/catch, or new abstractions; smallest diff (ponytail).
- Do not weaken the SKILL.md line-budget check in `scan-skill-shape.ts` — held decision, not in scope anyway.
- A scenario physically needing operator credentials you cannot obtain: verdict `open`, record why.
- Return a mismatch (conflicting requirement + evidence + smallest brief correction) instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Inventory owned files; for each `--self-test`/fixture runner, enumerate case dirs and assertion sites (per-assertion verdicts only where a file mixes protected and unprotected checks — else file-level rows).
3. Verdict each row; for `keep` rows needing repair, repair at cheapest level.
4. For `replace`/`merge`: land the named proof first, prove seeded-break fail + clean pass, then remove the old check.
5. For every runner you changed: build the two-failure meta-test per criterion 3.
6. Run your owned scripts; paste results.
7. `bun run hooks:parity && bun run contracts:verify`.
8. Write verdict artifact (§8), commit, return.

Advisory size: ~35 verifier scripts + 12 fixture dirs, under ~120 turns. Clearly beyond that: return mismatch.

## 7. Commands

Changed-tests command (run after edits): `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Targeted proof: `bun run test:<name>` / `node .claude/skills/dev-build-astro/scripts/<v>.js --self-test` for each script you touched; `bun test ./<meta-test path>` for new meta-tests.

## 8. Done-when, evidence and report

Write verdict rows to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/implementation/verdicts-u1.md` (plain file write; NOT committed): per row `file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command`. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
