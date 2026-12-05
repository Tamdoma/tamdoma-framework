# Wrong-stops notes, slot B

2026-12-04. Sources are named per claim. No file changed except this one.

## 1. Checkout guard

**Protects today.** Nothing at a hook entry.

- F1 · Origin: leaf `root-influence`, operator 2026-10-10 "1a" (`issues/chart/worktree-isolation/forks/outside-inputs.md` Taken). Stated hazard: "A CLAUDE_PROJECT_DIR inherited from another checkout points hooks at the wrong repo" (`issues/closed/worktree-isolation/root-influence/brief.md`). The recorded case (framework#221) was a test run, not a hook.
- F2 · In a hook the variable is not inherited. Every hook command is `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/..."` (`jq '.hooks' .claude/settings.json`), so the hook file and the root come from one value.
- F3 · Every local row I parsed names a correct session root and a shell that had moved: framework session with the shell in akrogon (15) or blepsis (8), worktree session with the shell in the main checkout (20 or more), one fixture repo under `.temp` (`jq` on `.git/tamdoma-blocks.jsonl`). Zero rows show a wrong root.
- F4 · The guard compares the shell directory. Write and Edit targets are absolute. A write into another checkout passes whenever the shell sits in the project, so no validator depends on the comparison.
- N3: no row. The five fail-closed entry points are the protection.

**Options.**

- O1 · Hook entries take the project root from the host value alone. Scripts and tests keep the comparison. Moving the shell never stops a write. A script started with another checkout's variable still refuses.
- O2 · Judge the target file's checkout. This adds a refusal for writes into other repos. Door sessions edit akrogon and blepsis (F3), so it refuses real work.
- O3 · No guard anywhere. The #221 class returns for scripts and nothing else catches it.

**Recommendation: O1.** The mechanism exists: `setRepoRootOverride` is already "exempt from the env/cwd checkout guard" (`repo-paths/index.ts`). Cost: one bind call per hook entry. What still catches the failure: the host sets the value per session for hooks (F2), and the comparison stays for scripts.

**Pitfalls.**

- R1 · Hook code that reads the shell directory now runs in places it never ran. Non-test hook code has five `process.cwd()` uses (`grep -rn "process\.cwd()" .claude/hooks`). Done-criterion: the leaf lists them and none finds the project root.
- R2 · A `git` call spawned without `cwd` acts on the shell's checkout. Done-criterion: every hook `spawnSync('git'` call names its root.

**Proof.** Entry replay, unit run is enough. Spawn `bun .claude/hooks/index.ts` with the shell in a second git repo, the variable on a fixture project, a Write payload for a plain file. Before: exit 2, `pretool-write-error`. After: exit 0. Refused neighbour: same shell, target a cross-workspace `.spec` path. Exit 2 before (wrong code) and after (`spec-path-cross-workspace`). `tests/repo-paths.test.ts` keeps the script-side refusal. No headless run: the 131 fleet rows already record the host behaviour.

**Real choice or leaf detail?** Leaf detail. O2 and O3 lose on evidence, and O1 changes nothing the operator sees beyond the settled fix. Show one line, because O1 narrows the 2026-10-10 sentence "detectRepoRoot refuses when CLAUDE_PROJECT_DIR differs from cwd's git toplevel" to scripts.

## 2. fork-scratch

**Protects today.** One recorded defect: framework#51 (2026-09-22). Two forks wrote the same file name at the scratch root, the second clobbered the first, and the fork recovered.

- F5 · The rule refuses every fork write under the scratch root outside `<root>/<agent_id>/`. Its brief says a fork "cannot learn its `agent_id` any other way", so the refusal is the delivery (`issues/closed/phase-completion/dispatch-scratch/brief.md`). Each fork's first root write is refused by design.
- F6 · 64 local rows by target: 38 root files, 18 in parent-named shared folders (`out/`, `facts/`, `reviews/`), 8 in a folder named like another agent id. Six of the 8 are several forks writing unique names into one folder, `acedcc5f99ec95559/`, which reads as a parent-named output folder.
- F7 · `mixed-read.md`: 4 right of 30. One is an Edit of an existing shared brief. Three are new files in another agent's folder.
- F8 · Bash writes are not covered (validator header).
- N3: no row. Scratch is not a client original, a secret or a public effect, and it can be rebuilt.

**Options.**

- O1 · Refuse only a change to an existing file outside the caller's own folder (Edit, or Write where `targetExists`). New files pass anywhere. Also tell each fork its folder when it starts.
- O2 · Refuse only writes into another agent's folder (C). The root is open. #51 happened at the root, so this cuts the one recorded defect.
- O3 · Cut. Catcher: the host Write tool refuses to overwrite a file the caller has not read. Unverified for forks, and it does not cover Edit.

**Recommendation: O1.** It keeps the #51 fact (a file exists and is not yours), which is objective under 4a, and it only widens what is accepted. Cost: a fork that created a root file and later edits it is refused. The start notice makes root files rare. Of F7's four right stops O1 keeps one and allows three new files that overwrote nothing.

**Pitfalls.**

- R4 · The start notice needs the host to pass hook text into the fork. `SubagentStart` payloads carry `agent_id` (`tests/fixtures/fork-terminal-stop/events-p11.jsonl`) and `subagentstart-lifecycle.ts` emits nothing today. I did not open the official reference. Probe before design: read the hooks reference, then one host run. If it fails, O1 ships without the notice and its cost is higher.
- R5 · Two forks create the same new name at the same moment and both pass. Accepted, as Bash writes are today.

**Proof.** `tests/fork-scratch.test.ts` already replays through `index.ts`. Refused before and after: fork Edit of an existing file in a sibling folder. Allowed neighbour: fork Write of a new root file, exit 2 before, exit 0 after. Unit run is enough for the guard. The notice needs one headless run, because only the host shows whether a fork sees the text.

## 3. spec-path malformed lane

**Protects today.** No recorded harm found. Searches: `learnings/LESSONS.md` for stray, malformed path, wrong lane and spec-path (one hit, a wrong refusal on 2026-10-07), and the five ledgers.

- F9 · The branch that fires is `structuredFamily && workspaceLayout.length === 0` ("Malformed structured <family> path", `validate-spec-path.ts` `protectedCoreViolation`). Local messages by lane: context 23, logs 8, qa 2, deliverables 2, orchestrator 1, root 3.
- F10 · The refused files are working notes and data: `writing-objective.txt`, `_variant-notes.md`, review briefs, per-page JSON under `logs/testing/test-verify/site-review/`.
- N3: the four protection codes stay. The typo and category-first branches are fixed classifications that name the right path, so they stay under 4a.

**Options.**

- O1 · Accept any path inside the active workspace under `context/`, `qa/` and `deliverables/` unless a program lists that folder by pattern. `logs/` stays as it is until lean-walk-control.
- O2 · Record and do not stop. This adds a warn-only check on the day classes 1a deleted seven.
- O3 · Keep. 38 fleet stops continue, each one rewrite into `user/`.

**Recommendation: O1.** What still catches a real miss: a declared output written to the wrong place is absent at its declared path, and `infrastructure/deliverable-verification.ts` checks declared paths. Cost: structured folders gain undeclared files. `logs/` is held because completion judging reads logs (map-merged X1), so 8 of the 38 stops continue.

**Pitfalls.**

- R6 · A pattern reader picks up a stray file. Non-test code that names a lane and lists a directory: `ensure-spec-exists.ts`, `contracts-verify.ts`, proof recorders under `.claude/workflow/scripts/` (grep, not traced). Done-criterion: the leaf traces each reader and keeps the refusal for the folders they list.

**Proof.** Refused before and after: a path under another workspace, `spec-path-cross-workspace`. Allowed neighbour, a recorded input: `.spec/workspaces/website/context/writing/<project>/writing-objective.txt`, exit 2 before, exit 0 after. Unit run through `index.ts` is enough.

## 4. selection-writer

**Protects today.** The effect is approval: a fork must not record the operator's selection or resolve a checkpoint. No recorded right stop. All 19 local rows are `grep`, `sed`, `cat`, `git add` or `git commit` on the file (17 framework, 2 consumer). Zero rows launch the script.

- F11 · `approve-checkpoint.ts` protects itself. It refuses when the gate "holds no operator prompt stamp". The hook match is a second layer there.
- F12 · `select-mockup.ts` has no such check and takes `--words` unverified. The hook match is its only guard.
- F13 · The Bash hook has no `onFailure`, so the guard passes on a crash or timeout. A wrapper file written with the Write tool is not matched. The lock already says the guard "stops accidents, not a bypassing helper".
- N3: the effect is a row. For approval, list the stamp check. For selection, list this match and mark it weak.

**Lock shown.** Operator 2026-11-13 "1a | 2b": keep match, exit code, code and ledger row, change only the message. Carried lock: "the hook stays until a rule keeps every known launch form refused; no general shell parser."

**Options.**

- O1 · Keep as decided. About three false stops a week continue (19 in seven weeks), each one retry.
- O2 · Match a launch: refuse when a command segment starts a runtime (`bun`, `node`, `tsx`, or the file as the command) on the script. The 19 recorded commands pass. The 2026-11-13 openings stay open: wrapper, copy, `+x` then run.
- O3 · Allow plain read and git commands. This needs the shell parser the lock forbids.

**Recommendation: O2 now, plus one line for lean-walk-control:** give `select-mockup.ts` the same operator-stamp proof as `approve-checkpoint.ts`, then delete the hook branch with its part. Reason: the lock was taken at 7 false stops with a message fix as the remedy. The message now names Read and Grep, and stops kept arriving through 2026-12-03. O2's openings are bypasses, and F13 shows the current match has bypasses too, so O2 loses no accident it stops today. Cost: it reopens an operator lock. One regex changes.

**Pitfalls.**

- R8 · A launch form the regex misses (`npx tsx`, `bun run`). Done-criterion: the leaf takes the launch forms from skill text (`apply-change.md`) and replays each as refused.
- R9 · Tests assert only the code and prefix (selection-guard Findings). The proof below is the record.

**Proof.** Run `bun .claude/hooks/pretool/pretool-bash-lease.ts` with a fork payload. Refused before and after: `bun .claude/workflow/scripts/select-mockup.ts select x --words "y"`. Allowed neighbours: the 19 recorded commands, exit 2 before, exit 0 after. Unit run is enough.

## 5. Research

Nothing stronger than map-merged. Three web searches, 2026-12-04: "Claude Code hooks SubagentStart additionalContext", "coding agent per-agent scratch directory worktree isolation parallel subagents overwrite files 2026", "agent harness path guard false positives PreToolUse hook November 2026". Results were vendor guides and secondary posts, with no named first-hand case in the window. One unverified pointer for R4: an SDK reference lists an `additional_context` output for `SubagentStart` (rubydoc.info, claude-agent-sdk). Wu et al. in map-merged stays the strongest support for selection-writer O2: judge the effect, not the command text.
