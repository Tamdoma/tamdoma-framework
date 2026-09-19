# Brief 4 (repair round 1): close cd-redirection and trusted-runner bypasses

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist`
Findings: `/home/ivan/Work/infra/tamdoma/framework/issues/open/output-path-guards/bash-output-allowlist/review-B.md` (F1, F2, N1, N2)

## 1. Goal

Repair two confirmed bypasses in `decideGuardedCommand`/`isTrustedRunner` in `.claude/hooks/validation/classify-spec-bash-mutation.ts`, plus two nits, and add regression fixtures in `.claude/hooks/tests/write-lane-reachability.test.ts`.

## 2. Acceptance criteria

1. `cd /tmp > .spec/workspaces/website/deliverables/writing/pages/proj/p.md`, `cd /tmp 2> <same>`, `cd /tmp >> <same>`, and `cd > <same>` all return `{allowed:false, code:'spec-bash-write'}`. Mechanism: the shared per-segment checks (`hasMissingRedirectionTarget`, the redirection-target loop) run for `cd` segments too — the `cd` branch still validates its own target but no longer `continue`s before the shared checks.
2. `bun .claude/../x.ts <arg>`, `bun sub/.claude/x.ts <arg>`, `bun /tmp/evil/.claude/s.ts <arg>` return `{allowed:false, code:'spec-bash-write'}`; `bun .claude/skills/x/s.ts <arg>`, `bun ./.claude/skills/x/s.ts <arg>`, `node .claude/hooks/x.ts <arg>` stay allowed. Mechanism: resolve the first argument against the segment's effective cwd (fall back to `repoRoot()` when cwd is null — import `repoRoot` from `../infrastructure/paths`), normalize to repo-relative, and require the result under `.claude/`. `isTrustedRunner` needs the effective cwd passed in.
3. Dead `const lower` removed from `isGuardedPath`; private `escapeRegExp` replaced by `escapeRegex` imported from `./validate-spec-path`.
4. New blocked fixtures in the guarded-writes test: the four `cd` redirection commands and the three bad runner paths from criteria 1-2; new allowed fixtures: `bun ./.claude/skills/x/s.ts <guarded>` and `node .claude/hooks/x.ts <guarded>`.
5. `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` green; `bun run hooks:parity && bun run contracts:verify` green.
6. `bun .claude/hooks/scripts/generate-checksums.ts` re-run after the hook edits (checksums must be the last hook-tree write).

## 3. Read-first list

- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `decideGuardedCommand` (~:940-985), `isTrustedRunner` (~:915), `isGuardedPath` (~:816), `effectiveCwdChain`, `resolveTokenToNormalized`
- `.claude/hooks/validation/validate-spec-path.ts:67` — `escapeRegex` to import
- `.claude/hooks/tests/write-lane-reachability.test.ts` — `Bash classifier blocks guarded skill-output writes` and `Bash classifier allows guarded read-only and trusted-runner commands` tests
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `classify-spec-bash-mutation.ts`: reorder checks in `decideGuardedCommand`; rewrite `isTrustedRunner(command, effectiveCwd)` to resolve via `path.resolve(effectiveCwd ?? repoRoot(), unquote(first))` then `normalizePath`-style repo-relative check for `.claude/` prefix; delete `lower`; import `escapeRegex`.
- `write-lane-reachability.test.ts`: add the criterion-4 fixtures to the existing guarded tests.
- `checksums.json`: regenerate.

## 5. Do-not, reasons and exceptions

- Do not change the read-only set, the guarded families, or the `spec-bash-write` code/message — locked; exception: none.
- Do not weaken any existing fixture — repairs add coverage, never remove it; exception: none.
- Do not edit files outside the three named — scope; exception: none.
- If a criterion conflicts with the locked design, return a mismatch with evidence instead of improvising.
- Restated: repair only the two bypasses and two nits, add fixtures, regenerate checksums, mismatch instead of scope change.

## 6. Ordered steps

1. Add the criterion-4 fixtures to the test file; run the test to see them red (fail-first evidence for the two bypasses).
2. Repair `decideGuardedCommand` (criterion 1) and `isTrustedRunner` (criterion 2); apply the two nits (criterion 3).
3. Run the test to green; run the changed-test command (criterion 5).
4. Regenerate checksums (criterion 6).

Advisory size: 3 files, under 15 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the new fixtures are green alongside everything else, checksums regenerated, and the changed-test command passes. Paste red-then-green evidence for the new fixtures.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
