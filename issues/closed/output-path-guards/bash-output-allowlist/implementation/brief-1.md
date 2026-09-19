# Brief 1: write-lane-reachability fixtures for the Bash allow-list

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist`

## 1. Goal

Update `.claude/hooks/tests/write-lane-reachability.test.ts` to the allow-list contract before the classifier changes land (plan D6, D8). This unit is fixture-only: the new expectations are RED against the current classifier, which is the intended fail-first evidence.

## 2. Acceptance criteria

1. Every `classifySpecBashMutation(...)` call site in the file passes a third argument — `null` except where a case exercises `cwd`.
2. The test currently named `Bash classifier allows canonical resume, state, and log writes` is retitled (e.g. `allows canonical resume, state, and handoff writes`) and loses its six log-write commands: three `printf … > .spec/workspaces/website/logs/administration/admin-create-resume-state/…` and three `tee … .spec/workspaces/website/logs/administration/admin-create-resume-state/…` (lines ~740-756). Those six move to a blocked list.
3. The two spawned ALLOW fixtures `/usr/bin/tee .spec/administration/logs/admin-create-resume-state/2026-07-15-qualified-tee.md <<< done` (~:916) and `FOO=1 /usr/bin/tee .spec/administration/logs/admin-create-resume-state/2026-07-15-assigned-tee.md <<< done` (~:925) move to a spawned blocked list. Their path-qualification purpose is kept by twins that stay allowed: `/usr/bin/tee .spec/workspaces/website/orchestrator/handoffs/2026-07-15-qualified-tee.json <<< done` and `FOO=1 /usr/bin/tee .spec/workspaces/website/orchestrator/handoffs/2026-07-15-assigned-tee.json <<< done` (`.json`, not `.md` — `decideSpecPath` only matches `handoffs/.+\.json`).
4. New blocked fixtures (classifier-level, workspace `website`): `cp /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md`; `sed -i 's/a/a/' .spec/workspaces/website/deliverables/writing/pages/probe.md`; `( cp /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md )`; `cd .spec/workspaces/website/deliverables/writing/pages && cat > not-found.md <<'EOF'\nx\nEOF`; `perl -pi -e 's/a/a/' <same guarded path>`; `truncate -s 0 <guarded>`; `install /tmp/x <guarded>`; `find .spec/workspaces/website/deliverables -name '*.md' -delete`; `sed -n 'w .spec/workspaces/website/deliverables/writing/pages/out.md' /tmp/in`; `sort -o .spec/workspaces/website/deliverables/writing/pages/out.md /tmp/in`; `awk 'BEGIN{print "x" > ".spec/workspaces/website/deliverables/writing/pages/out.md"}'`; `echo "$(cp /tmp/x .spec/workspaces/website/deliverables/writing/pages/probe.md)"`; `python -c "open('.spec/workspaces/website/deliverables/writing/pages/p.md','w')"`; `printf x > .spec/workspaces/website/qa/testing/out.md`; `printf x >> .spec/workspaces/website/deliverables/writing/pages/out.md`; plus a relative-write case `classifySpecBashMutation('printf x > page.md', 'website', path.join(sourceRoot, '.spec/workspaces/website/deliverables/writing/pages'))` expecting blocked.
5. New allowed fixtures (classifier-level, workspace `website`): `cat .spec/workspaces/website/deliverables/writing/pages/probe.md`; `grep -n x .spec/workspaces/website/deliverables/writing/pages/probe.md`; `jq .a .spec/workspaces/website/deliverables/writing/pages/probe.json`; `grep x .spec/workspaces/website/deliverables/writing/pages/probe.md > /tmp/out.txt`; `bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts .spec/workspaces/website/deliverables/writing/pages/probe.md`; `echo hello` with `cwd` null.
6. New spawned test: payload `{ tool_name: 'Bash', tool_input: { command: 'printf x > page.md' }, cwd: path.join(tempRoot, '.spec/workspaces/website/deliverables/writing/pages') }` blocks with exit 2 and stderr containing `spec-bash-write`. Seed `.spec/orchestrator/state.md` under `tempRoot` with frontmatter `workspace: website` first, following the existing namespace test's pattern (~:540-560), and clean it up in `finally` with `resetWorkspaceCache()`.
7. All other existing fixtures unchanged, including the non-output BLOCK list at ~:767-789 and the allow lists' orchestrator `cp`/`mv` commands.
8. `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` run from the worktree root shows the new/moved expectations failing (RED) and nothing else newly broken beyond what the unimplemented classifier causes.

## 3. Read-first list

- `.claude/hooks/tests/write-lane-reachability.test.ts` — the only file edited; conventions: `heredoc(content, target)` helper, `spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], { cwd: sourceRoot, input: JSON.stringify({...}), env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' } })`
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot`, `tempRoot`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/tests/write-lane-reachability.test.ts` only.
- New signature being coded against: `classifySpecBashMutation(command: string, workspace: string | null, cwd: string | null)`. The current implementation ignores the third argument — expected, this is the red half.
- New block code for guarded violations: `spec-bash-write` (message `use the Write tool or dispatch a Skill`). Assert `stderr.includes('spec-bash-write')` on spawned blocked cases; existing non-output blocked fixtures keep asserting `spec-bash-write-` (which `spec-bash-write` does NOT satisfy — keep those assertions on their existing fixtures only).

## 5. Do-not, reasons and exceptions

- Do not edit any file under `.claude/hooks/` other than the test file — the classifier lands in brief 2; exception: none, return a mismatch instead.
- Do not weaken or delete the non-output BLOCK fixtures (~:767-789) — they are criterion 3's regression set; exception: none.
- Do not change `decideSkillOutputPath` direct-call tests (~:289-335) — that function stays for the Write lane; exception: none.
- Do not make the red run green — green is brief 2's job; exception: none.
- If a fixture you are told to keep allowed actually blocks on the current code, that is a pre-existing behavior the new code must preserve — return a mismatch with the command and output rather than silently moving it.
- Restated: edit only the test file, keep the non-output blocks and `decideSkillOutputPath` tests intact, leave the run red, and return a mismatch instead of changing scope.

## 6. Ordered steps

1. Update all `classifySpecBashMutation` call sites to the 3-arg form (criterion 1).
2. Retitle the allow test and move the six log writes to blocked (criterion 2).
3. Move the two spawned tee fixtures to a spawned blocked list and add the two `.json` handoff twins to the spawned allow list (criterion 3).
4. Add the criterion-4 blocked fixtures and criterion-5 allowed fixtures (criteria 4, 5).
5. Add the spawned `cwd` test (criterion 6).
6. Run the changed-test command; paste output showing the expected RED (criterion 8).

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-output-allowlist
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the test file encodes the allow-list contract, the run shows the new expectations failing against the old classifier, and no unrelated fixture was touched. Paste the failing test names/output as red evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
