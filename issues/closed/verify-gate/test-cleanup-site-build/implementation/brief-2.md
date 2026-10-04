# Sub-brief U2: dev-build-astro test suites judgment

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u2` (detached at base `23fe38631`).
Leaf folder (artifact target, NOT a code tree): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.

## 1. Goal

Judge every assertion/scenario in this unit's owned test files of leaf `test-cleanup-site-build`, repair kept checks at the cheapest level, and produce evidence artifacts per plan.md D1–D5, D9. Verdict question (locked): "if a real guarantee broke — required behavior, security, money/spend, data — would this check catch it?" Verdicts: `keep` / `merge` or `replace` (name the surviving or replacement proof; it lands and passes before removal) / `advisory` (name who uses the signal) / `delete` / `open` (missing evidence, runs unchanged). Split mixed files. Slow, old, red or snapshot are never reasons. Exact-output checks block only for a named contract or consumer; otherwise check meaning or go advisory.

## 2. Acceptance criteria

1. Every owned file/scenario has a verdict row with evidence in the verdict artifact (§8).
2. Every removed/replaced/advisory-ized check has a seeded-break proof per D3: fixture-mode break under the proof's own fixture root or a seeded scenario in the runner; never mutate production code to seed; expected answers hand-written.
3. Every multi-case runner you change reports all failures: meta-test copies fixture root to `os.tmpdir()` scratch (outside any git repo), corrupts two cases, runs runner as child process, asserts exit≠0 and both case names in output. Unchanged runners need no meta-test.
4. `test:emdash-kit` currently fails at BASE with `Cannot find package 'workerd'` from `test/emdash-kit/site/node_modules/miniflare`. Repair the dependency wiring at the cheapest level (likely `workerd` missing in the fixture site's package.json; inspect before assuming) so it exits 0 — this is criterion-1 work, and fixing broken wiring of a kept check is `keep`, not `replace`.
5. Owned scripts exit 0 alone after your change (§4 list). Playwright legs: `run.js` files spawn `bunx playwright test` against local fixture servers — the global playwright install exists; if a leg needs `playwright install chromium`, run it.
6. No `package.json` edits; no edits outside owned paths; no files under `issues/`; extend existing tests before adding files.
7. `bun run hooks:parity && bun run contracts:verify` pass.
8. Commit your chunk only; return the commit ID.

## 3. Read-first

- `learnings/LESSONS.md` — `bun test <path>` needs `./`; fixture shims `chmod 0755`; blocking-spawn fixture servers go in a Worker thread (`test/mpa-navigation/run.js` pattern: `http.createServer` + `spawn` + aggregate `failed` flag).
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — reference shape for aggregate runner.
- `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` + `test/emdash-kit/site/package.json` — fixture app deps.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/skills/dev-build-astro/test/emdash-kit/**` — 13 `.test.ts` + `e2e.spec.ts` (playwright) + `site/` fixture app + `negative/` fixture dirs. NOTE: `e2e.spec.ts` sits inside the `bun test` dir — check whether bun picks it up (`test:e2e:emdash-kit` runs it via playwright; `test:emdash-kit` runs the dir under bun). If bun runs the playwright spec and it can't work there, verdict + fix the wiring (cheapest: exclude/rename so bun skips it, keeping the playwright registration intact).
- `.claude/skills/dev-build-astro/test/mpa-navigation/**`, `test/lead-trigger/**`, `test/version-migration/**` — run.js aggregate runners + playwright specs.
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`, `offer-privacy/`, `offer-reservation/`, `offer-scoping/` — bun fixture runners, UNREGISTERED in package.json (verdict per D2: if guarding real guarantees, note for wave-2 registration; else delete/open).
- `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` — unregistered sibling of `pattern-page-url.ts` (emdash middleware URL logic); same D2 verdict question.
- New meta-tests/seeded fixtures under owned dirs.

NOT owned: `dev-build-astro/test/` fixture dirs consumed by `scripts/` verifiers (`canonical-data-source-fixtures`, `extract-template-family-fixtures`, `image-prop-wiring`, `layout-head-slot-fixtures`, `markdown-field-fixtures`, `n1-content-source-fixtures`, `route-source-fixtures`, `section-content-purity`, `section-required-fields`, `sitemap-finalizer-fixtures`, `site-url-fixtures`, `variant-parity-fixtures`) — U1 owns them; do not edit.

Owned scripts to keep exit-0: `test:emdash-kit`, `test:e2e:emdash-kit`, `test:mpa-navigation`, `test:lead-trigger`, `test:version-migration` (all PASS at base except `test:emdash-kit` per §2.4).

Shared test resource: none (global playwright binary, external). Prerequisite for: U4.

## 5. Do-not

- Do not edit `package.json`, `issues/config.yaml`, anything under `issues/` — wave 2 registers verdicts; leaf artifacts on the branch are rejected.
- Do not touch `dev-build-astro/scripts/**` (U1) or the fixture dirs listed as NOT owned (U1).
- Do not delete a check before its replacement lands and passes.
- Do not weaken kept checks to green; repair wiring at cheapest level.
- `site/` fixture app node_modules are gitignored; `bun install` inside `test/emdash-kit/site/` is the normal workflow (its package.json is tracked).
- Mismatch on scope/interface conflicts goes back to A with evidence; exception: revised brief.

## 6. Ordered steps

1. `bun install` in worktree root AND inside `test/emdash-kit/site/`.
2. Reproduce `test:emdash-kit` failure; repair the workerd wiring (§2.4).
3. Inventory + verdict each owned file/assertion.
4. Land replacements before removals; seeded-break proofs; meta-tests for changed runners.
5. Run owned scripts; paste results.
6. `bun run hooks:parity && bun run contracts:verify`.
7. Verdict artifact, commit, return.

Advisory size: ~18 test files + 4 run-fixtures + fixture app, under ~100 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun run test:emdash-kit` `bun run test:mpa-navigation` `bun run test:lead-trigger` `bun run test:version-migration` `bun run test:e2e:emdash-kit` `bun test ./<changed file>` `bun .claude/skills/dev-build-astro/test/offer-<x>/run-fixtures.ts`.

## 8. Done-when, evidence and report

Write verdict rows to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/implementation/verdicts-u2.md` (plain file write; NOT committed): `file/scenario | verdict | evidence | replacement-or-proof | seeded-break | catching command`. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
