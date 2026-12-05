# Sub-brief 1: hook enforcement (U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/research-worker-commands-u1
Commit at creation: 358b5e0cedab4ccf29f36332bbb1bd6788fd4eb4

## 1. Goal

Implement the leaf's hook half: the `worker_contract` frontmatter parser, the shared worker-scope module, the Bash/Monitor command rule, and the Write/Edit write-key rule. Plan decisions D1, D2, D4, D5; design binding decisions 1 (parser half), 2, 4, 5, 6, 8. A parallel worker (U3) writes the real `arch-discover-providers` SKILL.md declaration in its own worktree — you never touch any file under `.claude/skills/`.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/worker-command-scope.test.ts` and `.claude/hooks/tests/worker-write-scope.test.ts` are the binding proofs. Both exist in your worktree, unchangeable by you. You run them and report results (see §6/§7 — full green is impossible in your worktree; the exact expected intermediate shape is spelled out there).
2. `.claude/hooks/tests/worker-read-scope.test.ts` stays green untouched (the module-move regression guard): 10/10.
3. `.claude/hooks/tests/pretool-bash-lease.test.ts` stays green untouched: 7/7.
4. `.claude/hooks/tests/browser-policy-hooks.test.ts` matcher test goes green against your edited `.claude/settings.json`.
5. Every refusal names the rule, the offending command or path, and the skill, through the existing `exitBlock` shape.

Binding facts, verbatim from the design (these outrank anything below):

**Decision 2 — command rule.** The matcher on `pretool-bash-lease.ts` becomes `Bash|Monitor` in `.claude/settings.json` (one matcher entry, one hook, timeout 8, replacing the current `Bash` entry). For a bound worker whose candidate dispatches include a declaring skill, the hook splits `command` into words with POSIX quoting, separating on space, tab and backslash-newline. Outside quotes it refuses `;`, `&`, `|`, `<`, `>`, `(`, `)`, `{`, `}`, `$`, backtick, `*`, `?`, `[`, a word-leading `~` or `#`, a newline, and `\` except backslash-newline. Inside double quotes it refuses `$`, backtick and `\`. Single quotes are literal, and adjacent quoted parts join into one word. The words must match one declared entry slot for slot, and `canonicalTail(cwd)` must equal `canonicalTail(repoRoot())`. The hook runs no path check on operands. Monitor gets the same check. A lookup failure refuses only when `agentId` is set.

**Decision 1 — entries.** An entry is fixed words plus typed slots. A `<text>` slot takes one word. A `<url>` slot takes one word whose scheme (`^[A-Za-z][A-Za-z0-9+.-]*:`) is `http` or `https` in any case. A trailing `<args>` takes the rest.

**Decision 4 — write rule.** A Write or Edit by a declaring skill's bound worker is allowed only when its canonical target (`toScopeAbsolute` plus `canonicalTail`) is inside a declared write key's handoff value (canonicalized), equals the dispatch's `outputs.log_path` (`SkillDispatch.log_path`) canonically, or is inside the worker's own session folders. Everything else is refused. The rule reads the dispatch's handoff. It never uses output windows or their expiry. `preWriteValidation` passes `sessionId` to the caller. The new rule decides in `validateWritePath` BEFORE the business and skill-output window branches — meaning before every other path branch there, since a declaring worker must not write orchestrator-owned control paths either.

**Decision 5 — shared module.** `scopeAllows`, `toScopeAbsolute`, `canonicalTail`, their helpers and the bound-worker test move from `pretool-read.ts` to ONE shared module under `.claude/hooks/infrastructure/`, imported by the read, Bash and write hooks. `pretool-read.ts` behaviour does not change.

**Decision 6 — unbound callers.** An unbound caller with several open fork dispatches must pass every declaring candidate's rule (intersection semantics for both the command rule and the write rule). A parallel undeclared worker can be refused while that lasts. It fails closed and loud. Selection mechanics: `runningDispatches(sessionId, agentId)` in `infrastructure/running-dispatches.ts` returns the bound dispatch for a bound agent, else the session's open unbound fork dispatches; use it. When NO candidate declares, behaviour is unchanged (main session, unbound-no-candidates, workers of non-declaring skills).

**Declaration shape (plan D1, locked spelling):** frontmatter key `worker_contract` in SKILL.md, fork-skills only, parsed in `skill-registry.ts`:

```yaml
worker_contract:
  commands:
    - bun .claude/skills/arch-discover-providers/scripts/build-pools.ts <args>
    - blepsis navigate <text> <url>
  write_keys: [output_path]
```

Expose it as `getSkillWorkerContract(skillName): { commands: string[]; write_keys: string[] } | null` (null when absent or the skill is unreadable; a present-but-malformed key also yields null — treat malformed as undeclared, never crash the hook).

**Expansion/escape lexer notes the tests pin:** `blepsis navigate t f\ile:///x` refuses at the lexer (backslash) — the stderr must still contain the substring `f\ile` (i.e. include the raw command in the refusal message). `f'ile':///x` lexes cleanly to `file:///x` (adjacent quote-join) and refuses at the `<url>` scheme check; the refusal message must contain `ile` — satisfied by including the raw command. `{t,file:///x}` refuses at the lexer (`{`). `blepsis navigate t<TAB>file:///x https://ok` lexes to four words and refuses at slot matching. `cat <abs path>` is simply no matching entry. `bun --preload x.ts <script>`: fixed word mismatch. Chained `&&`: lexer refusal. `blepsis eval t "document.querySelector('$x')"`: `$` inside double quotes refused.

**Write-key canonicalization notes the tests pin:** `<outputDir>/../../../../bunfig.toml` resolves outside `output_path` and refuses. `~/bunfig.toml` refuses after home expansion. The refusal names the write path verbatim. Output/log allowances do not consult window expiry. `outputs.log_path` equality is canonical: the test writes `/.spec/workspaces/...` (rooted form) against a dispatch `log_path` of `.spec/workspaces/...` — both must canonicalize equal.

**What a bound worker still can write:** the tests prove `output_path` writes and `log_path` writes pass end-to-end through the REAL hook including the pre-existing lane gates (`validate-spec-path` namespace, `validate-log-route` facts). Do not weaken or bypass those gates: the test fixture already produces content and layout that satisfy them, and the leaf's write rule belongs only in `validateWritePath`.

## 3. Read-first list

- `.claude/hooks/pretool/pretool-bash-lease.ts` (the hook you extend; lease refresh and selection-writer refusal stay exactly as they are)
- `.claude/hooks/pretool/pretool-read.ts` (the scope helpers you move out, verbatim)
- `.claude/hooks/infrastructure/running-dispatches.ts`, `infrastructure/skill-registry.ts` (the parser host), `infrastructure/frontmatter-utils.ts` (js-yaml already parses nested keys), `infrastructure/paths.ts` (`repoRoot`, `rootSpecDir`), `infrastructure/hook-logger.ts` (`exitBlock` shape), `infrastructure/handoff.ts` (`parseHandoffFile`), `infrastructure/hook-state-core.ts` (`SkillDispatch`), `infrastructure/hook-state-tracking.ts` (`resolveDispatchByAgent` etc.)
- `.claude/hooks/index.ts` (`preWriteValidation`, the caller object) and `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateWritePath`, `WriteCaller`)
- `.claude/hooks/tests/worker-command-scope.test.ts`, `worker-write-scope.test.ts`, `worker-read-scope.test.ts` (the proofs and the fixture pattern), `.claude/hooks/tests/browser-policy-hooks.test.ts` (the matcher assertion)
- `.claude/settings.json` (the PreToolUse matcher list)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Files you own (never touch anything else):

- `.claude/hooks/pretool/pretool-bash-lease.ts` — add the command rule after the existing lease/selection logic.
- `.claude/hooks/pretool/pretool-read.ts` — move the scope helpers out; import them.
- `.claude/hooks/infrastructure/worker-scope.ts` (new; one shared module) — the moved helpers plus the dispatch/candidate resolution both hooks share.
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillWorkerContract` parser.
- `.claude/hooks/index.ts` — pass `sessionId` in the caller object.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `WriteCaller` gains `sessionId`; the write-key rule at the top of `validateWritePath`.
- `.claude/settings.json` — the `Bash` matcher entry becomes matcher `Bash|Monitor` (same hook command, same single hook, timeout 8). Check whether any other matcher entry references the same hook script before editing; the browser-policy test asserts the hook count is exactly 1 under the `Bash|Monitor` matcher.

Owned paths: exactly the list above. Chunks that must land first: none (wave 1). Shared test resource: none — the parallel units touch no file you touch.

Handoff values may be absolute or repo-rooted (`/seo/...` means repo-rooted per `resolveRepoPathField` in `.claude/skills/_shared/libraries/repo-paths/index.ts`). Canonicalize the write-key value with `toScopeAbsolute` + `canonicalTail` after the same rooted-form resolution the write path itself gets; the simplest correct implementation resolves both sides through the same mapping.

## 5. Do-not, reasons and exceptions

- You write and edit NO test. The four test files above are locked. A planned test that is wrong or red once your code is correct is a mismatch returned to A with evidence, never fixed by you. Reason: tests are locked after planning; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Never touch `.claude/skills/` — U3 owns the declaration. For your intermediate verification you MAY make a temporary uncommitted edit adding a `worker_contract` to the real SKILL.md in YOUR worktree, run your verification, and revert it before your commit; it must never enter your returned commit. (Reason: the test fixture copies the real SKILL.md at spawn time.)
- The verification exception above is the only exception to "no SKILL.md edits".
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time, and you wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- No process stopping by command-line pattern; use `akrogon stop-run <run-id>`.
- These exclusions exist because: tests are the leaf's contract (locked), worktrees share state, the real SKILL.md is another unit's file, and no human answers your commands. The only exceptions are the ones named beside each rule.

## 6. Ordered steps

Advisory size: about 7 files and under 40 turns.

1. Read the read-first files. Implement the shared module + `pretool-read.ts` move first; run `bun test --isolate ./.claude/hooks/tests/worker-read-scope.test.ts` — must stay 10/10.
2. Implement `getSkillWorkerContract` in `skill-registry.ts`.
3. Implement the command rule in `pretool-bash-lease.ts` and the settings matcher edit; run the browser-policy test — matcher test green, the other two unchanged green.
4. Implement the write-key rule + `sessionId` plumbing.
5. Verification in YOUR worktree: temporarily add this declaration to the real SKILL.md frontmatter (uncommitted):

```yaml
worker_contract:
  commands:
    - bun .claude/skills/arch-discover-providers/scripts/build-pools.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/build-providers.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/probe-source.ts <args>
    - bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <args>
    - blepsis launch --headed
    - blepsis list_tabs
    - blepsis navigate <text> <url>
    - blepsis snapshot <text>
    - blepsis html <text>
    - blepsis click <text> <text>
    - blepsis stop <text>
    - blepsis quit
  write_keys: [output_path]
```

then run both hook test files through `akrogon run-check` (see §7). Expected intermediate shape with the temp declaration: every criterion-1, criterion-3 declared-forms, and criterion-4 test passes EXCEPT `criterion 3: every command line in the skill text passes the hook with placeholders replaced`, whose outcome depends on U3's doc normalization and may fail in your worktree — that is expected and not a mismatch; note exactly which extracted commands fail (they feed U3's correction, so paste them in your report). Then revert the temp declaration (`git checkout -- .claude/skills/arch-discover-providers/SKILL.md` or your edit tool) and confirm `git diff` for that file is empty.
6. If any OTHER test fails with the temp declaration in place, that is either your bug (fix it) or a wrong test (mismatch to A — do not fix the test).
7. Commit exactly your owned files as ONE commit. If the commit touches an existing test file it must not — you own no test file.

## 7. Commands

Run inside your worktree, each kept through run-check:

- `akrogon run-check --name u1-read-scope -- bun test --isolate ./.claude/hooks/tests/worker-read-scope.test.ts`
- `akrogon run-check --name u1-bash-lease -- bun test --isolate ./.claude/hooks/tests/pretool-bash-lease.test.ts`
- `akrogon run-check --name u1-browser-policy -- bun test --isolate ./.claude/hooks/tests/browser-policy-hooks.test.ts`
- `akrogon run-check --name u1-command-scope -- bun test --isolate ./.claude/hooks/tests/worker-command-scope.test.ts`
- `akrogon run-check --name u1-write-scope -- bun test --isolate ./.claude/hooks/tests/worker-write-scope.test.ts`

Before the first test run in your worktree, install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — the `.git` path may resolve to the leaf worktree's shared git dir; if `git rev-parse` fails, run the flock path relative to the leaf worktree `/home/ivan/.akrogon/worktrees/framework/research-worker-commands` instead. `bun test` needs the repo's `node_modules`.

## 8. Done-when, evidence and report

Acceptance: steps 1–4 implemented; step 5's intermediate shape reached with the temp declaration and reverted; the three regression suites green; settings matcher test green; one commit holding exactly your owned files.

Report back with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Include in the report: which extracted extraction-test commands failed in your worktree (if any), and any mismatch you hit.
