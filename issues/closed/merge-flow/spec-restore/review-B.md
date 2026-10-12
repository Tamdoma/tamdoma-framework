# Review B: spec-restore

Date: 2026-10-11
Base: `83e0a1a21c774425d61b92464c2feeb393702383`
Reviewed head: `2738f1fe4ac7ebc9ae92cbc7eb70c587dce3364f`
Verdict: **ready**

## Scope and findings

Reviewed the whole base-to-head diff against brief criteria 1–3, design Q1 1a, and plan D1–D7. Debate artifacts are absent as expected for `debate: no`. No peer review was read. No Fixes, Nits, or operator actions.

The setter captures the exact previous environment value before normalization, restores either that value or absence, and resets the workspace cache on set and restore. All 11 former remover callers migrate together in `616ae24b3`. Repeated set sites retain the first restore and use the same spec root. The local paths-test signature matches the returned closure. Existing file-lifetime setters and design-excluded inline restorations remain unchanged. No production test-mode branch was added.

The live path resolver reads the environment on every call; `activeWorkspace` uses the cache invalidated by both operations. The preload installs the sandbox, and `runCliHook` spreads the parent environment into spawned hooks. This traces the reported real source, a later test spawning a hook after teardown, through the corrected environment lifetime.

Read `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, and `.claude/guides/testing.md`. No documented behavior changed. No AREA.md is in the diff. No Markdown API references outside issues/learnings were found. No lessons were removed.

## Verification evidence

- Live `rg -n 'resetTestSpecRoot' .claude --glob '*.ts'` returns no matches. The framework export is removed and all old imports/call sites are gone.
- Live deletion listing contains pre-existing inline test restorations, including `foundation-split-acceptance.test.ts`, in addition to the three files named in the plan. None is changed by this leaf. The returned restore's absent-state deletion implements criterion 2 as explicitly required by the binding design.
- `implementation/report.md` records `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts`: 10 pass, 0 fail. The three new cases were red at planning commit `a5e672a20` with the former export present and no returned restore, establishing fail-before/pass-after for this behavior fix.
- Inspected `implementation/check-selftest-1791713171805-88434.log`: 3547 pass, 0 fail across 237 files, 242.96 seconds. The report records the planned `bun run hooks:selftest` through the selftest check.
- Inspected recorded parity, contracts, test, test_changed, and cheap logs. Parity has 23 pass and 0 fail, contracts reports `contracts: ok`, and cheap completes its configured stages. The report records each configured check passing. No runner, configuration, skip, or filter changes appear in the diff.
- Criterion 3 evidence is the report's fresh clone at the exact reviewed head, dependency install, `bun run hooks:selftest` (3547 pass), `bun run test:satellite-network` (74 pass), and `test ! -e .spec` passing. This uses the planned real boundary and also covers the four migrated v2 callers.
- Reused the recorded passing proof. No code changed during review, no material evidence is missing, and no specific concern warrants another full run. Merge checks remain for the merge seat.
- Worktree was clean and HEAD matched the report throughout review.

## Test-Change trailers

Read the installed akrogon `src/test-files.ts` path rule. All 12 modified test files match it. The migration commit supplies one trailer per file. Sources are binding design Q1 1a and the brief's real sandbox deletion incident. Existing assertions are retained. The setter test's added pre-call deletion establishes the absent-state setup required by the new restore semantics, rather than changing an expectation. The additional guard-literal change preserves the assertion and applies the cited, inspected self-match lesson. The planning commit adds the three criterion cases without replacing existing expectations. All trailers are justified:

- `2738f1fe4` Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts self-matching literal concatenated per learnings/history/2026-09-27-grep-absence-check-self-match.md; assertion unchanged
- `616ae24b3` Test-Change: .claude/hooks/tests/context-paging-walk.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/deliverable-verification.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/frontmatter-fence-closure.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/session-lease-held.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/slot-render-fit.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts migrated the setter test from resetTestSpecRoot to the returned restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/validation-profile.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/hooks/tests/paths.test.ts updated local setTestSpecRoot type annotation to () => void return per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `616ae24b3` Test-Change: .claude/workspaces/seo/satellite-network/test/v2-resume.test.ts migrated from resetTestSpecRoot to the setTestSpecRoot restore per locked design Q1 1a; no expectation changed
- `a5e672a20` Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts added three cases for the spec-restore criteria; no existing expectation changed

## Merge 2026-10-11

Attempt: `a62bd2de-17c7-44e3-a367-81d815e48374` (solo).
Prior reviewed head: `2738f1fe4ac7ebc9ae92cbc7eb70c587dce3364f`.
Rebase target and refreshed AKROGON_BASE: `dbcdcd470f417592e51ba199c4f299832a6245f8`.
Resolved head: `75e656fcf4357d7527c5fbb6e45f41816054a5be`.

Resolved paths.ts in favor of the binding closure API, replacing main's shared saved-value remover. Kept both main's set-state and absent-state regression tests and all leaf tests, migrating main's calls to the returned closure without changing its assertions. Re-removal helper returned `none`. No outstanding worktree changes.

`git range-diff 83e0a1a21c774425d61b92464c2feeb393702383..2738f1fe4ac7ebc9ae92cbc7eb70c587dce3364f origin/main..HEAD`:

```text
1:  a5e672a20 ! 1:  5d6ccfbec test(spec-restore): pin restore-return contract and no-reset export
    @@ .claude/hooks/tests/spec-sandbox-paths.test.ts: test('preload installs an absolu
      test('unset override preserves production root and shared-business resolution', () => {
        const productionRoot = path.join(repoRoot(), '.spec');
        const result = runProductionDefaultProbe(productionRoot);
    -@@ .claude/hooks/tests/spec-sandbox-paths.test.ts: test('setter normalizes and reset removes only the spec override', () => {
    +@@ .claude/hooks/tests/spec-sandbox-paths.test.ts: test('reset removes the spec override when no prior override existed', () => {
        }
      });
      
2:  616ae24b3 ! 2:  5db81e7b9 fix(spec-restore): setTestSpecRoot returns restore; resetTestSpecRoot removed
    @@ .claude/hooks/infrastructure/paths.ts: export function resetWorkspaceCache(): vo
        cachedWorkspace = undefined;
      }
      
    +-let savedTestSpecRoot: string | undefined;
    +-
     -export function setTestSpecRoot(specRoot: string): void {
    +-  savedTestSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
     +export function setTestSpecRoot(specRoot: string): () => void {
     +  const previous = process.env[TEST_SPEC_ROOT_ENV];
        process.env[TEST_SPEC_ROOT_ENV] = path.resolve(specRoot);
    @@ .claude/hooks/infrastructure/paths.ts: export function resetWorkspaceCache(): vo
     -}
     -
     -export function resetTestSpecRoot(): void {
    --  delete process.env[TEST_SPEC_ROOT_ENV];
    +-  if (savedTestSpecRoot === undefined) {
    +-    delete process.env[TEST_SPEC_ROOT_ENV];
    +-  } else {
    +-    process.env[TEST_SPEC_ROOT_ENV] = savedTestSpecRoot;
    +-  }
    +-  savedTestSpecRoot = undefined;
     -  resetWorkspaceCache();
     +  return () => {
     +    if (previous === undefined) {
    @@ .claude/hooks/tests/spec-sandbox-paths.test.ts: test('override redirects root, w
        expect(resolveRepoPathField('/.spec/example.md'), 'rooted path field must use sandbox').toBe(path.join(sandboxRoot, 'example.md'));
      });
      
    --test('setter normalizes and reset removes only the spec override', () => {
    -+test('setter normalizes and restore removes only the spec override', () => {
    +-test('setter normalizes and reset restores the prior spec override', () => {
    ++test('setter normalizes and restore restores the prior spec override', () => {
        const relativeRoot = path.relative(process.cwd(), fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-setter-')));
     -  setTestSpecRoot(relativeRoot);
    -+  delete process.env[TEST_SPEC_ROOT_ENV];
     +  const restoreSpecRoot = setTestSpecRoot(relativeRoot);
        try {
          expect(rootSpecDir(), 'setter must normalize to an absolute root').toBe(path.resolve(relativeRoot));
     -    resetTestSpecRoot();
     +    restoreSpecRoot();
    -     expect(process.env[TEST_SPEC_ROOT_ENV] === undefined, 'reset must delete the spec override').toBe(true);
    -     expect(rootSpecDir(), 'reset must restore production root resolution').toBe(path.join(repoRoot(), '.spec'));
    +     expect(process.env[TEST_SPEC_ROOT_ENV], 'reset must restore the preload spec root').toBe(sandboxRoot);
    +     expect(rootSpecDir(), 'reset must restore the prior spec root resolution').toBe(sandboxRoot);
        } finally {
    +@@ .claude/hooks/tests/spec-sandbox-paths.test.ts: test('setter normalizes and reset restores the prior spec override', () => {
    +   }
    + });
    + 
    +-test('reset removes the spec override when no prior override existed', () => {
    ++test('restore removes the spec override when no prior override existed', () => {
    +   const saved = process.env[TEST_SPEC_ROOT_ENV];
    +   delete process.env[TEST_SPEC_ROOT_ENV];
    +   try {
    +     const relativeRoot = path.relative(process.cwd(), fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-spec-setter-')));
    +-    setTestSpecRoot(relativeRoot);
    +-    resetTestSpecRoot();
    ++    const restoreSpecRoot = setTestSpecRoot(relativeRoot);
    ++    restoreSpecRoot();
    +     expect(process.env[TEST_SPEC_ROOT_ENV] === undefined, 'reset must delete the override it introduced').toBe(true);
    +   } finally {
    +     if (saved === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
     
      ## .claude/hooks/tests/validation-profile.test.ts ##
     @@ .claude/hooks/tests/validation-profile.test.ts: const LOG_PATH = '.spec/administration/logs/admin-activate-workspace/2026-09-14-
3:  2738f1fe4 = 3:  75e656fcf test(spec-restore): build absence-guard literal without self-matching
```

All configured checks are covered by merge check `verify`. Running only that configured merge check.

Merge verification: exit 0 on base `dbcdcd470f417592e51ba199c4f299832a6245f8`, head `75e656fcf4357d7527c5fbb6e45f41816054a5be`. Log: `implementation/check-verify-1791715147936-1332345.log`.

Exact command:
```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the merge-flow owner index and spec-restore brief. Other merge-flow leaves remain open, so this leaf does not complete the owner. No external fixtures or grants required.

First `merged --check` refused because the successful verification generated `.claude/hooks/tests/context-loading-coverage.md` via `scan-context-loading.ts:240` and `test-audit-backlink-portfolio/scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc`. The checkout was clean before verification. Restored that generated report to HEAD and removed the generated cache only. No source or tested committed code changed.

`merged --check` returned `ok`. The final `merged` call pushed `75e656fcf4357d7527c5fbb6e45f41816054a5be` to origin/main, then failed the post-push frozen citation gate because main now contains the last touching commit and the new range has no citation. Added empty citation commit `d2ec35ac52e4fe7efb18cb5b4b3a764795850505` for the preserved rebase regression tests. Its tree is exactly the tested tree `9201311da19cf7130bbfeaf4c42906e7770a83fb`; code and integration are unchanged, so the successful verification remains valid.

Final read-back: `git ls-remote origin refs/heads/main` confirms the tested head `75e656fcf4357d7527c5fbb6e45f41816054a5be` is on remote main. `akrogon status spec-restore` reports phase `merged`; its history shows another session completed the state move at 2026-10-11T10:40:10.920Z. The empty citation commit `d2ec35ac52e4fe7efb18cb5b4b3a764795850505` remains local only and contains no file changes. No further push was attempted. Worktree is clean. No issue/epic completion line was printed, and other merge-flow leaves remain open, so no completion broadcast applies.
