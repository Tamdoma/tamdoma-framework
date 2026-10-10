# Brief: W2-C skill-script writers + skills-test tail

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u6

## 1. Goal

Plan decisions D3+D5+D7: every owned script/test writer moves its checkout `.temp` scratch to a per-run `mkdtemp` root under `os.tmpdir()` (removed at normal exit), keeps artifacts only at caller-named holders, and leaves the consumer `.temp/` *contract* untouched.

## 2. Numbered acceptance criteria

1. Each owned file no longer writes under `<checkout>/.temp` by default; scratch is a fresh `mkdtemp` under `os.tmpdir()` removed at normal exit (or kept evidence under `os.tmpdir()`/caller-named path, printed).
2. `.temp/` *strings* that are the consumer path contract (handoff `log_path`/`deliverable_dir`, `/.temp/` refs, `.temp` under a consumer root or a test's own mkdtemp root) stay verbatim.
3. `spine.ts` link dir moves to `path.dirname(ctx.projectDir)/.temp` — inside a test's mkdtemp fixture it lands in the run root; in a consumer it lands in the consumer's `.temp`.
4. `verify-connector-fixtures.ts` `fixtureDeliverableDir` → `mkdtemp` under `os.tmpdir()`; the `log_path` fixture string `.temp/...` stays (contract).
5. Owned `bun test`/`test:*` targets stay green; a `git status --porcelain --ignored` snapshot gains no `!!` entry from running them.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/harness/scratch-repo.ts` + `harness/temp-project-root.ts` (patterns)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot()`/`CLAUDE_PROJECT_DIR`)
- Each file's own header Usage comment — update it when a default moves.

## 4. Change list and interfaces

Owned paths (edit only these):

Named script writers:
- `.claude/skills/write-satellite-content/scripts/verify-network.ts:1266` — `mkdtemp(join(root,'.temp','verify-findings-'))` → `mkdtemp(join(os.tmpdir(),'verify-findings-'))`, removed after use (try/finally).
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts:407` — `outRoot` → `mkdtemp` under `os.tmpdir()`, removed after the selftest.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts:652` — positional `runRoot` default → `mkdtemp` under `os.tmpdir()`; remove root in `finally` (the file already removes+recreates; keep positional support for callers).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts:30` + `network-fixture.ts:89` — `path.join('.temp', ...)` cwd-relative roots → `mkdtemp` under `os.tmpdir()`.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts:35` — `--stdin` temp file → `mkdtemp` under `os.tmpdir()`, root removed after validation.
- `.claude/skills/cast-draft-changelog/scripts/humanizer-wrapper.ts:23` — `repoRoot()/.temp/cast-draft-changelog/<uuid>` → `mkdtemp` under `os.tmpdir()`, root removed in the existing `finally`.
- `.claude/skills/dev-build-emdash/scripts/spine.ts:514` — link dir parent → `path.dirname(ctx.projectDir)/.temp` (D7); drop now-unneeded `repoRoot()` import if unused.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:55` — `fixtureDeliverableDir` → `mkdtemp` under `os.tmpdir()`.

Skills-test tail (`<checkout>/.temp` roots → `mkdtemp` under `os.tmpdir()`; keep `.temp/` strings that are contract data):
- `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts:21`, `selftest-aggregation.test.ts:16`
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts:21`, `select-identity.test.ts:16`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts:210,:231,:329`, `question-records.test.ts:57,:101`
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts:15-16` (both roots), `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts:17`
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts:50`
- `.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts:8`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:673,:7714`
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts:39`
- `.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts:26`, `run-render-sites.test.ts:24`, `variant-geometry.test.ts:331`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:64-65`, `fixture-reporting.test.ts:63` (assertion — update to the new root location)
- `.claude/skills/write-satellite-content/test/batch-admission.test.ts:28`, `batch-sentinel-instruction.test.ts:19`
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (audit `.temp` use)
- `.claude/skills/test-verify/test/operator-dispositions.test.ts:40` — verify `root` is mkdtemp already; move only if it resolves the checkout.
- Audit sweep: `grep -rnE "\.temp" .claude/skills/*/test .claude/skills/*/scripts` — any other file writing a *real path* under the checkout `.temp` (not contract strings) gets the same mkdtemp move.

Prerequisites: none. Shared resource: none. Owned paths: the paths above.

## 5. Do-not, reasons, exceptions

- Do not edit `package.json`, `path-security.ts`, `step-commit.ts`, `integrations/`, `dev-build-emdash/test/` (merge-gate leaf owns it), `run-*-proof.ts`/`record-composition-spine.ts`/`context-acceptance-consumer.ts`/`fixtures/*proof-34b*` (`recording-consumers` owns them), `verify-token-contrast.ts`, `generate-satellite-tokens.ts`, `verify-variant-parity.ts`, `review-variants.mjs` (consumer runtime contract — excluded by brief).
- Do not rewrite `.temp/` contract strings or recorded fixture data.
- Keep each script's behavior identical except the scratch root location and cleanup.
- `bun test` needs the `./` prefix.
- A needed file outside the list = return mismatch with evidence.

Restating: destinations move, contracts stay, sibling-owned and excluded files untouched.

## 6. Ordered steps

Advisory size: ~30 files, ≤80 turns.

1. Named script writers (9 files) — mkdtemp + cleanup, headers updated. AC1-4.
2. Skills-test tail files one by one — mkdtemp root; where the file's `.temp` paths are contract data (e.g. `/.temp/...` handoff strings), leave them. AC1-2.
3. Audit sweep for misses; move any real checkout `.temp` writer found. AC1.
4. Run the changed tests / owning `test:*` targets; ignored before/after proof (AC5).

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-pages-deploy/test/ ./.claude/skills/write-satellite-content/test/ ./.claude/skills/arch-define-entity/test/ ./.claude/skills/arch-differentiate-satellite-anatomy/test/ ./.claude/skills/arch-create-analytics-config/test/ ./.claude/skills/dev-cf-workers-deploy/test/ ./.claude/skills/dev-cf-workers-setup/test/ ./.claude/skills/dev-render-satellite/test/ ./.claude/skills/test-audit-satellite-network/test/ ./.claude/skills/test-verify/test/
```

Plus the per-file self-test commands your changed scripts document (e.g. `bun <script> --self-test`, `bun run test:offer-tracking`, `bun run test:renderer-expectations`, `bun run test:lens-connector`).

## 8. Done-when, evidence and report

Owned files moved and green; contract strings untouched; ignored before/after pasted; `Test-Change:` trailers on `.test.ts` commits. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
