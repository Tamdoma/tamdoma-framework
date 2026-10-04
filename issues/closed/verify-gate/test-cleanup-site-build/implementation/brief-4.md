# Sub-brief U4: package.json wiring + chain restructure (wave 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u4` (detached at `afcbebc1e`, includes all wave-1 commits).
Leaf folder (artifact target): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.

## 1. Goal

Plan decisions D2, D5, D6: register every kept test that currently has no registration, restructure `A && B` script chains so both legs always run and report, and wire every kept owned script into `framework:verify:core` (retained suites block at merge — locked design). This unit owns `package.json` edits for this group; no other unit may touch it.

## 2. Acceptance criteria

1. Every owned script in the final `package.json` exits 0 alone (list in §4 + new entries).
2. Restructured chains (`test:motion-coverage`, `test:sitemap-finalizer`, `test:redirect-continuity`) run both legs under `bun run --sequential --no-exit-on-error` (proven shape: `bun run --sequential --no-exit-on-error <name-or-command> <name-or-command>` runs each, prints `<name> |` prefixes, exits non-zero). Legs become separate script entries.
3. A meta-test per restructured chain: corrupt BOTH legs (env seams below), run `bun run <chain>` as a child process, assert exit≠0 and both legs' failure output named. Put them in `.claude/skills/dev-build-astro/test/runner-reporting/` (extend existing file's pattern: copy fixture root to `os.tmpdir()`, corrupt, spawn child) — the `test:redirect-continuity` one also lives there despite owning shared folder files (its test file stays in our group dir).
4. `framework:verify:core` chain gains the new `test:*` names, in a sensible position (grouped with siblings). `contracts:verify` traversal must still resolve every name.
5. Env seams added: `PRUNE_SITEMAP_NOINDEX_FIXTURE_ROOT` in `prune-sitemap-noindex.js` (`fixtureProject` source join), `PITCH_MOTION_COVERAGE_FIXTURE_ROOT` in `verify-pitch-motion-coverage.js` (its `fixtureRoot` const). While there: make `verify-pitch-motion-coverage.js` selfTest aggregate its 2 cases like `verify-motion-coverage.js` does (it currently returns on first failure).
6. `test:redirect-continuity` split: `test:redirect-continuity:tsc` (the tsc leg verbatim) + `test:redirect-continuity:fixtures` (the `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` leg verbatim) + parent `test:redirect-continuity` = `bun run --sequential --no-exit-on-error test:redirect-continuity:tsc test:redirect-continuity:fixtures`. Meta-test approach: run the parent with a corrupted `verify-redirect-continuity-fixtures.ts` COPY? — no: simplest honest proof is PATH-shimming `tsc` to fail AND making the fixture leg fail by pointing it at nothing — instead use this: the meta-test invokes `bun run --sequential --no-exit-on-error` on a scratch package.json? NO — simplest: meta-test asserts the parent's script text uses `--sequential --no-exit-on-error` over both sub-entries AND runs the real parent to exit 0; then runs `bun run test:redirect-continuity:tsc` with a deliberately-broken temp .ts appended? If direct dual-failure injection is impractical without touching test-verify, implement the env seam INSTEAD: `REDIRECT_CONTINUITY_FIXTURES_SCRIPT` env override isn't possible in a package.json string. DECISION: split legs as above; meta-test verifies (a) parent runs both legs (grep script + live run exit 0), (b) a sequential wrapper over a failing leg reports all legs — simulate by `bun run --sequential --no-exit-on-error 'exit 3' test:redirect-continuity:fixtures` … no, that tests bun not our script. SIMPLEST VALID: meta-test creates a scratch `package.json` in `os.tmpdir()` copied from repo's scripts block with the tsc leg REPLACED by a failing command, runs `bun run` on the parent there — this tests OUR wiring shape, not bun generally, because the script text is ours. Do that.
7. `bun run contracts:verify` passes (it walks script entries).
8. `bun run hooks:parity` passes.
9. Commit; return commit ID.

## 3. Read-first

- `package.json` scripts block (current state, all wave-1 registrations absent).
- `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js` — meta-test pattern to extend.
- `implementation/verdicts-u1.md`, `verdicts-u2.md`, `verdicts-u3.md` (in the leaf folder) — every `wave-2`/`register` note is your registration input.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

### New script registrations (all kept, all into `framework:verify:core` unless marked)
From U1 (dev-build-astro self-tests):
- `test:sb-404-gate` → `node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test`
- `test:sb-archetype-intent` → `node .claude/skills/dev-build-astro/scripts/verify-archetype-intent.js --self-test`
- `test:sb-consent-lifecycle` → `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test`
- `test:sb-h1-meta` → `node .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`
- `test:sb-markdown-leak` → `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test`
- `test:sb-route-source` → `node .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js`
- `test:sb-arch-selftests` → `bun run --sequential --no-exit-on-error test:sb-arch-markdown-fields test:sb-arch-head-slot test:sb-arch-motion-mount` with the three legs: `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-{markdown-fields,layout-head-slot,motion-mount}`
- `test:sb-runner-reporting` → `bun test ./.claude/skills/dev-build-astro/test/runner-reporting/`
From U2:
- `test:sb-offer-forms` → `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` (same for `-privacy`, `-reservation`, `-scoping`)
- `test:sb-pattern-page-url` → `bun test ./.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts`
- `test:sb-mpa-meta` → `node .claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs`
- Existing-but-unregistered-in-verify:core to ADD TO verify:core chain: `test:emdash-kit`, `test:e2e:emdash-kit`, `test:mpa-navigation`, `test:lead-trigger`, `test:version-migration`, `test:variant-parity`, `test:migrate-deploy-workers:typecheck` — verify each is owned (all in our folders) and add to the chain. Do NOT add `test:font-delivery` (verify-aliases handles that group's chain entries? — no: font-delivery is dev-build-astro owned per path rule; ADD it too).
From U3:
- `test:cf-workers-setup` → `bun test ./.claude/skills/dev-cf-workers-setup/test/`
- `test:cf-domain-purchase` → `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` — check whether `purchase-approval.test.ts` is bun:test (yes per U3; make it `bun run --sequential --no-exit-on-error test:sb-cf-domain-purchase-fixtures test:sb-cf-domain-purchase-unit` splitting the two legs) — SIMPLER: `test:cf-domain-purchase` runs both via `bun run --sequential --no-exit-on-error` of two named legs.
- `test:sb-bootstrap-image-slots` → `bun test ./.claude/skills/design-bootstrap-image-slots/test/` — FIRST verify bun runs the node:test files (U3 said 29 pass; confirm the exact invocation that passed).
- `test:sb-pitch-selftests` → `bun run --sequential --no-exit-on-error test:sb-pitch-markdown-leak test:sb-pitch-motion-mount` with legs `node .claude/skills/dev-create-pitch/scripts/verify-{markdown-leak,pitch-motion-mount}.js --self-test`.
- `test:cf-pages-deploy` → widen from single file to `bun test ./.claude/skills/dev-cf-pages-deploy/test/` (smoke self-skips).

### Chain restructures (legs = script entries)
- `test:motion-coverage` → `bun run --sequential --no-exit-on-error test:sb-motion-astro test:sb-motion-pitch` where legs are the two `node … --self-test` commands.
- `test:sitemap-finalizer` → `bun run --sequential --no-exit-on-error test:sb-sitemap-finalizer test:sb-sitemap-prune` where legs are the two `node …` commands.
- `test:redirect-continuity` → split per §2.6.

### verify:core chain edits
Add ALL new names to `framework:verify:core` in a sensible spot; keep existing order for untouched entries. `hooks:verify:core` — do NOT move `test:image-prop-wiring` (review note; stays).

### Doc claim check
Grep `dev-build-astro/SKILL.md`, `dev-build-redirects/SKILL.md`, `dev-create-pitch/SKILL.md`, `docs/**` and `.claude/README.md` for claims naming `test:motion-coverage`, `test:sitemap-finalizer`, `test:redirect-continuity` shapes (e.g. "runs A && B") — fix any stale claim; else report "no doc claims touch restructured entries".

## 5. Do-not

- Do NOT edit `issues/config.yaml` or write under `issues/` in the worktree.
- Do NOT create `framework:verify:fast` or reorder the chain into sequential mode — verify-aliases owns that.
- Do NOT remove `test:image-prop-wiring` from `hooks:verify:core`.
- Do NOT rename existing script names other groups/siblings might reference — only add new names and restructure OUR three chains in place (same key names kept).
- Do NOT weaken checks; legs keep their exact commands.
- Mismatch on conflicts goes back to A with evidence.

## 6. Ordered steps

1. `bun install` in worktree.
2. Add env seams (§2.5) + pitch aggregation fix; verify each verifier still `--self-test` green.
3. Add script entries + legs (§4); rewrite the three chains.
4. Extend `runner-reporting.test.js` with the three chain meta-tests (§2.3, §2.6).
5. Edit `framework:verify:core` chain; run `bun run contracts:verify`.
6. Run every owned script alone; paste results.
7. Doc grep (§4); `bun run hooks:parity`.
8. Commit; return.

Advisory: ~15 files + package.json, under ~60 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Owned scripts (exit-0 proof): the new names + `test:motion-coverage test:mockup-prefix test:script-execution-gate test:index-urls-runner test:redirect-continuity test:section-required-fields test:section-content-purity test:canonical-data-sources test:n1-content-source test:analytics-id-gate test:schema-conformance test:sitemap-finalizer test:site-url test:sitemap-shape test:nav-closure test:nonindexable-archetypes test:extract-template-family test:page-map test:lens-connector test:cf-workers-deploy test:cf-pages-deploy test:migrate-deploy-workers:typecheck test:image-prop-wiring test:emdash-kit test:e2e:emdash-kit test:mpa-navigation test:lead-trigger test:version-migration test:variant-parity test:font-delivery skills:generate-schemas` plus all new `test:sb-*` and `test:cf-*` entries.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
