# Sub-brief 1 (U1): parity script walk-apply, item-8 message, and the --library input change

## 1. Goal

Implement plan U1 in `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` and `.claude/skills/dev-build-astro/test/variant-parity-fixtures/`: land the Buffalo walk's script diff byte-faithfully on top of the existing harness edit, add the item-8 dual-reading message, then perform the input change (new CLI, fixture moves, harness rework, CLI matrix, `no-variant-code` fixture) so the self-test passes green twice — once after the walk apply and once after the input change. Plan decisions: D1, D2, D3, D4, D9.

## 2. Numbered acceptance criteria

1. After commit 1, `git diff` between `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` and `git show stash@{0}:.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (run in the Buffalo repo, piped to a temp file) shows exactly two regions of difference: the self-test harness `message`-needle edit already committed at plan, and the item-8 message concatenation. Nothing else. The walk hunks apply with `git apply` of the Buffalo diff `git diff stash@{0}^1 stash@{0} -- .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`; do not retype them.
2. The `code-selectors` failure detail string reads: `selector "<sel>" matches on the variant and resolves to nothing in dist: either the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns _variant-code/)` — the walk's sentence plus the appended clause verbatim. One string concatenation at the walk's `push('code-selectors', …)` line.
3. After commit 1, `bun run test:variant-parity` exits 0 (green on the pre-change CLI: all walk fixtures pass, the fail-missing-selector needle is met). This run goes through `akrogon run-check` per section 8.
4. The input change (commit 2): the CLI becomes `--variant --library --dist --out` (D3 verbatim): any `--code` or `--record` flag exits 2 printing `--code is removed: pass --library <component library folder or file>` (same shape for `--record`), checked before the required-flag and existence scans; `--library` resolves a file argument to its dirname, a folder to itself; the script reads `<root>/_variant-code/manifest.json` and `<root>/_motion-record.json`; when the manifest is absent the CLI prints `parity: NO-OP — <root> carries no _variant-code/` and exits 0 with no browser launch and nothing written under `--out`; when the manifest exists and the record does not, exit 2 printing `--motion-record not found: <path>`. `runParity`'s `Options` interface stays `{variant, dist, code, record, out}` — the library resolution lives in `main()` only. `usage()` text updated to the new form.
5. Every fixture folder under `test/variant-parity-fixtures/` (including the six walk folders and `fail-layout-box`): `manifest.json` moves to `_variant-code/manifest.json`, `record.json` moves to `_motion-record.json`, contents byte-unchanged. `relative-asset-url` keeps its `assets/` folder at the fixture root untouched. The self-test's per-fixture `runParity` invocation and the clock-step block join the new paths (`path.join(dir, '_variant-code', 'manifest.json')`, `path.join(dir, '_motion-record.json')`).
6. New fixture `test/variant-parity-fixtures/no-variant-code/` holding exactly one file `expect.json` with content `{ "expect": "noop" }`. The harness skips `expect: noop` fixtures in the `runParity` loop and handles them in the CLI matrix instead.
7. The CLI matrix in the self-test (replaces the existing failure-visibility block): (a) pass case — spawn the CLI on `empty-record` with `--library <fixture dir>` (folder form), assert exit 0; (b) no-op case — spawn on `no-variant-code` with `--library <fixture dir>/placeholder.txt` (file form, exercises file-resolution; no such file needs to exist since the root resolution only needs the dirname), assert exit 0 and output contains `no _variant-code/`; (c) fail case — the existing failure-visibility assertions on `fail-layout-box` converted to `--library <fixture dir>`: exit 1, output names `fail-layout-box/variant.html`, contains `variant=` and `dist=`, and contains the `--out` path passed to the CLI; (d) `--code` refusal — spawn with `--code x` plus otherwise valid args, assert exit non-zero and output contains `--code`; (e) `--record` refusal — same for `--record`. Each row prints `[PASS]`/`[FAIL]` lines in the harness's existing style and counts failures into the same `failures` counter.
8. After commit 2, `bun run test:variant-parity` exits 0 again (the second green state), through `akrogon run-check`. Record its wall time in your report — the design requires the measured self-test time.

A worker writes and edits no test in the sense of the hooks test files — but note: the self-test harness IS part of your owned file, and the harness rework in criteria 5–7 is your unit's own planned product-side change (it is inseparable from the CLI it asserts, per plan D9). This is authorized scope, not a test edit violation.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (the whole file; `main()` CLI parse at the tail, `runParity` entry ~line 218, `selfTest` harness, failure-visibility block, clock-step block)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/parity-mockup-scope/parity-mockup-scope/plan.md` decisions D1, D2, D3, D4, D9
- Buffalo repo `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` — read-only evidence: `git diff stash@{0}^1 stash@{0} -- .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`, `.claude/skills/dev-build-astro/test/variant-parity-fixtures/**` — nothing else.

Ordered change list:
- Commit 1 (`feat(parity-mockup-scope): walk parity scope bytes and the item-8 dual-reading message`): `git apply` the Buffalo walk diff for the script (extract it with `cd "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" && git diff stash@{0}^1 stash@{0} -- .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` — save to a temp file under `$TMPDIR`, apply in your worktree), then the item-8 concatenation. Verify the byte-fidelity diff of criterion 1 and paste its summary in your report.
- Commit 2 (`feat(parity-mockup-scope): --library CLI, fixture re-layout, no-op line, removed-flag refusals`): criteria 4–7.

Interfaces consumed, unchanged: `runParity` callers pass `code`/`record` paths directly; the clock-step block keeps its shape with the new paths. `launchStats` budget and import-safety blocks are untouched. Nothing outside your owned paths may change — the registry entry, docs and blueprints are another unit's.

Chunks that must land first: none (wave 1). Shared test resources: none. Creation commit: `b514c6deb9034dc9a915e821a4626673fafd51ad` (the leaf worktree HEAD your worktree is created at).

## 5. Do-not, reasons and exceptions

- Do not edit any file outside the two owned paths: the registry, `post-build-gate.md`, blueprints, contracts.md and the hooks test files are U2's or already committed at plan; the exception is a revised brief from A.
- Do not copy the walk script wholesale over the file: that would erase the harness `message` edit committed at plan. Apply the walk as a diff; verify criterion 1's byte-fidelity proof.
- Do not apply the walk's `post-build-gate.md` scope sentence or any other walk file: only the script diff is yours.
- Do not weaken, skip or silence any existing self-test row: the clock-step, import-safety and launch-budget blocks stay exactly as they are except the clock-step path joins.
- Do not keep `--code`/`--record` working as a compatibility path: refusal is the criterion, a silent accept is the exact bug shape.
- Never run any `git stash` subcommand (every worktree shares one stash); to check base behavior use a second worktree of the base. Instead of setting work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` per unit commit boundaries — note this unit has TWO commits by design (commit 1 and commit 2); keep both, do not squash them into one, since criterion 1's two green states depend on the boundary.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; the self-test runs once in the foreground with the tool timeout set above 300 seconds; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because byte fidelity is the criterion's evidence, tests are the leaf's contract, the two-commit boundary carries criterion 1's proof structure, and no human answers a seat's command; the only exceptions are the mismatch-return path and the WIP-reset rule above.

## 6. Ordered steps

1. Read the script file whole. Extract the walk diff from Buffalo to a temp file, `git apply` it in your worktree, confirm a clean apply.
2. Add the item-8 message concatenation (criterion 2).
3. Verify the byte-fidelity diff (criterion 1) — paste its hunk count summary in your report.
4. First proof: `akrogon run-check --name u1-selftest-walk-green -- bun run test:variant-parity` — must exit 0. If red, repair within your owned files until green. Commit 1.
5. Implement the input change (criteria 4–7).
6. Second proof: `akrogon run-check --name u1-selftest-final-green -- bun run test:variant-parity` — must exit 0. Record wall time. Commit 2.
7. `bun run hooks:typecheck` must pass (run it before returning; fix anything your edit introduced).
8. Return with the report.

Advisory size: 2 files heavy (one script, ~25 fixture folders moved), under 40 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

- `akrogon run-check --name u1-selftest-walk-green -- bun run test:variant-parity` (after commit-1 content is complete, before committing)
- `akrogon run-check --name u1-selftest-final-green -- bun run test:variant-parity` (after the input change, before committing)
- `bun run hooks:typecheck` (typecheck; may run directly)

No other test commands: the hooks suites are A's, not yours. `bun install` first if `node_modules` is absent in your worktree (the self-test needs playwright).

## 8. Done-when, evidence and report

Both commits landed on your worktree HEAD in order; both self-test runs green through run-check with the `check <label>: <exit> <path>` lines cited; the byte-fidelity summary pasted; the measured final self-test wall time in the report. Report ending with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
