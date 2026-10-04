# Sub-brief U7 (check.fix): cf/misc + restored-bootstrap scenario audit, F4

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u7` (detached at `7044eeaf6`, includes B's repair restoring the bootstrap test deletions).
Leaf folder: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.
Context: review-B.md Fix F4 — whole-suite keeps and the (restored) bootstrap tests need per-scenario judgment, not batch keeps.

## 1. Goal

Complete the scenario-level audit of this unit's owned files. Judge each distinct scenario/assertion group by the locked question ("would a real guarantee breaking — required behavior, security, money/spend, data — be caught?"). Keep verdicts name the guarantee + evidence; unsupported keeps → `open` (runs unchanged) or substantiated `delete`/`advisory`/`split`. Do NOT redo B's restoration — the restored files are live input to your audit.

## 2. Acceptance criteria

1. Verdict artifact `verdicts-u7.md` in the leaf folder: per file, per-scenario-group rows — `file | scenario/assertion-group | verdict | guarantee-or-reason | evidence`.
2. `design-bootstrap-image-slots/test/*` (all 9 files incl. restored `primitives/scaffold/schema-and-data`): per-scenario verdicts. For any scenario you delete/replace: name the surviving proof + seeded break evidence (criterion 2); unresolved → `open`, runs unchanged.
3. Sweep `dev-cf-pages-deploy/test/**` (9 files + helpers), `dev-cf-workers-deploy/test/**` (incl. `fixtures/unchanged-output` case set as one group), `dev-cf-workers-setup/test/setup-core.test.ts`, `dev-cf-domain-purchase/test/**`, `dev-index-urls/scripts/test/**`, `dev-lens-connector/scripts/verify-connector-fixtures.ts`, `dev-build-redirects/scripts/*.ts` (judgment via its registered step), `dev-create-pitch/scripts/verify-*.js` + fixtures, `dev-assemble-batch`/`dev-extract-batch` (informational), for mixed/scenario-group problems. Files already kept with named guarantees need only confirmation rows.
4. If a scenario needs code change (split, advisory, delete, or a fail-fast runner like `verify-connector-fixtures.ts` or `run-fixtures.ts` files needing aggregation): make it — smallest diff; runner aggregation gets a two-failure meta-test beside the runner (new file) mirroring `test/mpa-navigation/run-meta.test.mjs` or the runner-reporting pattern; `Test-Change:` trailer required per changed existing test-path file.
5. `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify` pass; owned scripts exit 0.
6. Commit; return commit ID.

## 3. Read-first

- `implementation/verdicts-u3.md` — prior verdicts to refine.
- `review-B.md` F4 (leaf folder).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` + `dev-cf-domain-purchase/test/run-fixtures.ts` — check aggregation behavior.
- `.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs` — meta-test shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Owned paths

- `.claude/skills/design-bootstrap-image-slots/test/**`, `.claude/skills/dev-cf-pages-deploy/test/**`, `.claude/skills/dev-cf-workers-deploy/test/**`, `.claude/skills/dev-cf-workers-setup/test/**`, `.claude/skills/dev-cf-domain-purchase/test/**`, `.claude/skills/dev-index-urls/scripts/test/**`, `.claude/skills/dev-lens-connector/scripts/**`, `.claude/skills/dev-create-pitch/scripts/verify-*.js` + `scripts/fixtures/**`, `.claude/skills/dev-build-redirects/scripts/*.ts`.
- Do NOT touch `dev-build-astro/**`, `package.json` (A registers any new meta-test names you request), `test-verify/**`, `test-audit-technical-seo/**`, issues/.

## 5. Do-not

- No package.json/issues/ edits. No weakening kept checks. No batch verdicts on unlike scenarios. Unsupported deletions → `open`, unchanged. No edits to `verify-pitch-motion-mount.js` beyond audit rows (B repaired it). Mismatch → back to A.

## 6. Ordered steps

1. `bun install`.
2. Audit bootstrap files per-scenario; make substantiated changes only (restored content runs unchanged unless evidence supports a verdict).
3. Sweep cf/misc files; check `verify-connector-fixtures.ts` + `run-fixtures.ts` for fail-fast; fix + meta-test where broken.
4. Run owned scripts.
5. `hooks:parity && contracts:verify`.
6. Write `verdicts-u7.md`; commit with trailers; return.

Advisory: ~25 files to audit, few edits, under ~80 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun run test:sb-bootstrap-image-slots`, `bun run test:cf-pages-deploy`, `bun run test:cf-workers-deploy`, `bun run test:cf-workers-setup`, `bun run test:cf-domain-purchase`, `bun run test:index-urls-runner`, `bun run test:lens-connector`, `bun run test:redirect-continuity`, `bun run test:sb-pitch-selftests`, `bun test ./<changed>`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
