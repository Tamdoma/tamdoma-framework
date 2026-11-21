# Brief 3: U3 recorded pins in five spine tests (D4)

## 1. Goal
D4: five spine tests check a recording's child transcript against the live `SKILL.md` pin, so a pin change turns them red although the recording is still valid. Make each check use the pin the recording was made at. Use the pin in the recording's `meta.json` where it records the child pin. Where it records none, use a test-side `recordedPin` constant (the pattern in `.claude/hooks/tests/declared-surfaces.test.ts:30-34`, commit 886fb0ae2).

## 2. Acceptance criteria
1. Sites changed:
   - `composition-spine.test.ts:420,1607,1688,1780,1881`
   - `csp-spine.test.ts:406`
   - `finished-site-review.test.ts:150`
   - `schema-spine.test.ts:167`
   - `writer-proof.test.ts:120,202`
2. Pin source per recording:
   - composition `recordings/finalize/meta.json` → `session.expected_child`
   - composition `recordings/landing/meta.json` → `sessions[]` entry whose `label` equals the stage (`prep`, `compose`, `finalize`), field `expected_child`
   - all others → a constant with the comment `// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.`. These meta.json files carry only parent pins (`launch`, `source`, `model`), so do not read those fields. The constants:
     - composition stage-2 and the stage-6 site at :1607: check which skill each uses; design-create-compositions is claude-opus-5-5/medium, dev-extract-batch is claude-sonnet-5-5/high
     - stage-10 dev-assemble-batch: claude-opus-5-5/medium
     - csp stage-1 arch-create-analytics-config: claude-sonnet-5-5/high
     - finished-site-review test-verify: claude-opus-5-5/medium
     - schema-spine: test-audit-technical-seo is claude-opus-5-5/high and dev-assemble-batch (worker) is claude-opus-5-5/medium, keyed by the skill `assertRecording` receives
     - writer-proof write-batch: claude-sonnet-5-5/high
     - writer-proof dev-extract-batch: claude-sonnet-5-5/high

     These are the live values at base, and the tests pass with them today.
3. Each file's now-unused `skillPin` function and `extractFrontmatter` import are removed. Test titles saying "the skill model/effort pin" say "the pin it was recorded at".
4. The five files pass: `bun test --isolate` with each `./.claude/hooks/tests/<name>.test.ts`.
5. Live-pin break stays green. Temporarily set `effort:` to a different value (medium↔high) in the `SKILL.md` of design-create-compositions, dev-extract-batch, dev-assemble-batch, arch-create-analytics-config, test-verify, write-batch, design-compose-batch and test-audit-technical-seo. The five files must still pass. Then run `git checkout -- .claude/skills`.
6. Meta break goes red. Temporarily set the effort in `fixtures/composition-spine/recordings/finalize/meta.json` `session.expected_child` and in `landing/meta.json` `sessions[0].expected_child` to `high`. The finalize-dispatch test and the landing per-stage test in composition-spine must fail. Then run `git checkout -- .claude/hooks/tests/fixtures`. Report both outputs.
7. `bun run hooks:typecheck` passes.

## 3. Read-first list
- `.claude/hooks/tests/declared-surfaces.test.ts:24-125` (pattern)
- Each site above, with ±30 lines of context
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned paths: `.claude/hooks/tests/{composition-spine,csp-spine,finished-site-review,schema-spine,writer-proof}.test.ts`. No prerequisite and no shared test resource with U1 or U2.
- Worktree: `/home/ivan/.akrogon/worktrees/framework/recorded-pin-tests-u3`, created at `804682791`.
- `checkChildTier(dispatch, transcript, expected: { model: string; effort: string })` from `.claude/workflow/scripts/lib/session-trace.ts` is unchanged.

## 5. Do-not, reasons and exceptions

- Edit only the paths this unit owns. Other units edit other files in parallel. Exception: none. A scope or interface conflict comes back to A as a mismatch with evidence (the conflicting line, the actual code, the smallest brief correction).
- Do not edit any recording or fixture file under `.claude/hooks/tests/fixtures/`. The design forbids hand-patching recordings. Exception: none.
- Do not edit `contracts-verify.ts`, `contracts-verify.test.ts`, any `SKILL.md` or the slot pool. They are out of scope, and some belong to fable-design-pins. Exception: a temporary deliberate-break edit to a `SKILL.md` that step 6 names, reverted with `git checkout --` before committing.
- Add no new test case, helper module or abstraction. The unit only removes code or changes where a pin is read from. Exception: none.
- Never run any `git stash` subcommand. Every worktree of this repo shares one stash, so a pop can lift a sibling worker's edit. To set work aside, make a WIP commit. Before returning, run `git reset --soft <creation commit>` and make the unit's one returned commit.
- Never stop a process by command-line pattern (`pkill -f`, `killall`). Use `akrogon stop-run <run-id>`.
- Do not run `akrogon verify` or the whole suite. A runs those.

Reasons restated: parallel workers share the repo, recordings are frozen evidence, and scope is locked by the design. The only exceptions are the temporary pin break and a revised brief from A.

## 6. Ordered steps
1. Edit composition-spine (5 sites), then csp-spine, finished-site-review, schema-spine and writer-proof.
2. Run `akrogon run-check --name u3-spines -- bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/csp-spine.test.ts ./.claude/hooks/tests/finished-site-review.test.ts ./.claude/hooks/tests/schema-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts`. Expect 0 fail.
3. Live break (criterion 5) as `u3-live-break`. Expect 0 fail. Revert.
4. Meta break (criterion 6) as `u3-meta-break`. Expect the two named fails. Revert, then confirm `git status` shows only the five test files.
5. Run `akrogon run-check --name u3-typecheck -- bun run hooks:typecheck`.
6. Commit with one Test-Change trailer per file.

Advisory size: 5 files, under 25 turns.

## 7. Commands
As in step 2 (the `./` prefix is required), plus `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Run the configured setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"`.

Return one commit (its ID). Its message ends with one `Test-Change: <exact path> <source and reason>` trailer per changed existing test file, with source "recorded-pin-tests design, Pin-test duplicates option a". Add no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
