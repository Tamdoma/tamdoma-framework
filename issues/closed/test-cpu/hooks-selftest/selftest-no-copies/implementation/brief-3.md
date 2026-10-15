# Brief 3 (unit U4): recorder-proof-isolation without spawning another test file

Worktree: /home/ivan/.akrogon/worktrees/framework/selftest-no-copies-u4
Leaf plan: selftest-no-copies, decisions D3/D5.

## 1. Goal
Rewrite `.claude/hooks/tests/recorder-proof-isolation.test.ts` so it proves concurrent recorder proofs stay isolated from each other and from the live checkout without spawning `bun test` on another test file (selftest-reruns rule). It spawns two real `record-mockup-bundle.ts` driver processes against two linked repos instead.

## 2. Acceptance criteria
1. The file spawns no `bun test` and references no other test file's execution.
2. Two linked fixture repos (one per spawned recorder), each with:
   - `createLinkedRepo` over `dirs: ['.claude', 'integrations']`, `links: ['node_modules']`, `realFiles` including `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, `package.json`, `bun.lock`, `.gitignore`, `commit: true`;
   - `realDirs` covering `.claude/hooks/tests/fixtures/mockup-bundle` (children stay links);
   - CONSUMER_ROOT rewritten in that real consumer-lib copy to this repo's own consumer dir under its scratch root;
   - an existing sibling consumer dir with a planted file (e.g. `existing-consumer/.claude/workspaces/website/blueprints/local-business-website.md`) that must survive;
   - inside its `mockup-bundle` fixture dir: a tracked file modified after the fixture commit (`git add` then `git commit` happens inside createLinkedRepo — modify the file after building, so the modification is uncommitted? NO: the driver requires a clean worktree. Instead: build the repo, run `git add -A`+commit via the helper, then make the fixture edit dirty? The driver asserts clean tree on ITS repo at createAcceptanceConsumer... check: the recorder case in driver-failure-mode asserts the driver reaches 'claude exited 1'; a dirty-worktree throw happens earlier. For this isolation test the planted 'developer fixture edit' must be COMMITTED state or handled so the driver's clean-tree check passes. Read the original test: it commits the fixture, then writes README.md and developer-notes.txt AFTER the commit — dirty, and the spawned suite's prepareRecorder copies the whole tree including those dirty files into ITS repo which then commits them. For the new direct-driver version: the spawned driver runs in OUR repo and createAcceptanceConsumer asserts OUR repo clean — so the fixture edits must be committed (amend or second commit inside the test) OR planted in a path the clean-tree check tolerates. Resolve this concretely: commit the fixture edits in a second commit inside the repo so the tree is clean and the 'developer edits' are real committed content; the untracked developer-notes file must be moved out — untracked files dirty `git status` too, so instead assert the committed file survives, plus assert the sibling consumer blueprint survives. Untracked notes: keep them inside the fixture dir after the commit and add them to `.git/info/exclude`? `git status --porcelain` still lists `??` entries only if not excluded — `info/exclude` hides them. Use `.git/info/exclude` for the untracked note file.
   - stub `claude` on PATH exiting 1, stub `bun` exiting 0 (see driver-failure-mode.test.ts for the stub bodies), `HOME` with `.claude.json` trusting both consumer paths.
3. Both recorder processes run concurrently (`Promise.all`, spawn not spawnSync) with the same `TMPDIR` scratch, both must exit 1 with 'claude exited 1' in output.
4. Assertions after: each repo's modified fixture file still holds the edited content; each repo's planted consumer blueprint intact; the live checkout `git status --porcelain --ignored` gained no entries (reuse the `expectNoNewEntries` helper shape from driver-failure-mode.test.ts — copy the helper, don't import the test file).
5. Timeout budget similar to today (180s).

## 3. Read-first
- Worktree `.claude/hooks/tests/recorder-proof-isolation.test.ts` (current shape — replace wholesale)
- Worktree `.claude/hooks/tests/driver-failure-mode.test.ts` (stub bodies, env shape, `expectNoNewEntries` — copy patterns, do not import)
- Worktree `.claude/hooks/tests/harness/linked-repo.ts`
- Worktree `.claude/workflow/scripts/record-mockup-bundle.ts` (ROOT resolution, RECORDINGS_ROOT writes, consumer disposal, 'claude exited 1' output)
- Worktree `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (flock, dispose empties consumer, trust check)
- ponytail.md of the implement-issue skill.

## 4. Change list and interfaces
Owns: `.claude/hooks/tests/recorder-proof-isolation.test.ts` only. Depends on U1 (landed).

Concretely: one `mkdtempSync` outer scratch; inside it two `createLinkedRepo` repos `a` and `b` (each own subdir scratch for TMPDIR? no — share the outer scratch as TMPDIR to prove disjoint mkdtemp scratch, exactly like today's test), each repo's consumer lib rewritten to its own `<scratch>/consumer-a|b`, each repo's `mockup-bundle` fixture committed with an edited file, an excluded untracked note file, sibling consumers `existing-consumer-a|b` with planted blueprints (these are NOT the bound consumers — they prove no global-path assumption; the bound consumer dirs are the rewritten CONSUMER_ROOTs). HOME stub trusts the two bound consumer paths.

Wait — simpler and truer to the original: the bound consumer per repo IS what gets rebuilt and disposed; the 'existing consumer' that must survive is the OTHER repo's bound consumer. Both recorders rebuild+dispose their own consumer; after both exit, assert repo A's bound consumer is empty-of-strays and repo B's bound consumer likewise, and the fixture edits in both repos intact. A planted `existing-consumer` dir under scratch untouched by either proves no stray global writes. Keep whichever is simpler; the hard requirements are: two real concurrent driver processes, fixture edits preserved, no cross-repo or live-checkout writes, no spawned test file.

## 5. Do-not
- Do not spawn `bun test`, `bun <other test file>`, or import test files.
- Do not weaken assertions: concurrent real driver processes (not sequential), both must show 'claude exited 1', fixture edits preserved, sibling/existing consumer files preserved, checkout unchanged.
- Do not touch driver-failure-mode.test.ts or any other file.
- A planned-test problem is a mismatch; you write no other tests either.

Restated: this file only; concurrent real spawns; any scope or interface change returns as mismatch.

## 6. Ordered steps
1. Read current file + driver-failure-mode stubs + the two scripts.
2. Write the new test per section 4. (≈1 file, <10 turns)
3. Run the targeted command; iterate on fixture detail until green or a mismatch is identified.

## 7. Commands
- `bun test ./.claude/hooks/tests/recorder-proof-isolation.test.ts` (spawns 2 real driver processes; up to ~3 min)
- `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` — ban case must lose this file's `cpSync` entry; remaining offender is driver-failure-mode (expected until its unit lands); report verbatim.

## 8. Done-when / evidence / report
File rewritten and green, committed in your worktree, commit ID reported, outputs pasted. Carry `Test-Change: .claude/hooks/tests/recorder-proof-isolation.test.ts rewritten per leaf plan D5: two real recorder spawns replace the child test rerun; assertions preserved` on the commit.

Changed files and reasons: <fill>
Tests run: <fill>
Known limitations: <fill>
Unverified criteria: <fill>
