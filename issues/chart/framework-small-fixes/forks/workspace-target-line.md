# Bare workspace argument read as prose (#927)

## Question

1 · How is the argument shown to the forked skill?
- 1a (recommended) A labelled data line in `## Input`, `Target: $ARGUMENTS`, and Process step 1 refers to "the target".
- 1b The sibling sentence form, "The target arrives as `$ARGUMENTS`."

2 · Which skills change?
- 2a (recommended) `admin-activate-workspace` only.
- 2b Every argument-taking positional fork skill (11).

3 · What proves it?
- 3a (recommended) One live fork run of `admin-activate-workspace` with the bare argument `website` while another workspace is active, paid under the standing 3b answer.
- 3b A structural test that every positional skill has the labelled line.

### Carries

Signposts 1a, 7a (no recording names this file: checked), standing-design "no vanity tests" and model-choice line.

## Findings

- Maps and rebuttals: slots/map-*.md, map-merged.md, map-rebuttal-B.md R4-R6, map-rebuttal-C.md.
- `admin-activate-workspace/SKILL.md` uses `$ARGUMENTS` once, inside Process step 1; the other 10 argument-taking positional fork skills state it in an input sentence (B, inspected).
- C: `admin-activate-partner` places `$ARGUMENTS` right after an example slug and could be misread the same way; no report shows it.
- Probe p1 (A, 2026-11-28, free): `.claude/workspaces/website/manifest.yaml` exists at b7b3010176, so a bare `website` names a real workspace package. Limits: does not show activation.

## Taken

A's pick under full autopilot, not operator words: 1a (A,C; B withdrew a preference), 2a (A,B), 3a (A,B,C).

Reason: a key-value line keeps caller data apart from instruction prose for any value, including empty. Only this skill has the argument solely inside a Process step and only it has a recorded failure; editing ten more bodies changes text with no failure (signposts 1a, operator's "reducing the lines"). A structural test would pass on a body the fork still misreads, because the failure is a model reading; the live run is the only check at the real boundary. Rejected 1b: the bare value still lands inside prose. Rejected 2b and 3b as above.

Standing dissent: C holds 2b for at least `admin-activate-partner` (map-rebuttal-C.md F-927). Recorded only; a failure report on that skill would be new intake.

Binding avoidance mechanisms:
- The run is one fork session in the leaf's own scratch state, never a consumer project; it is recorded once in the leaf, not added to any check.
- A wording test is not written.

## Charting proofs

### p1 (free, A, 2026-11-28)

- Command: `ls .claude/workspaces; test -f .claude/workspaces/website/manifest.yaml` at b7b3010176. Identity: local user. Result: manifest present; workspaces apps, global, landing-pages, pitch, seo, strategy, website. Cleanup: none (read-only). Limits: does not show activation or the fork's reading.

### p2 (paid, declined, A, 2026-11-28)

- Intended: scratch worktree of origin/main with `.spec/orchestrator/state.md` seeded `workspace: seo`, then `akrogon run-check --name p927-activate --holder <chart>/direct -- timeout 900 claude -p --model claude-haiku-5-5 ...` asking for `Skill(admin-activate-workspace, "website/technical-seo-fix")` (budget: one session, 900 s timeout).
- Result: not run. The session's permission classifier refused the command. No worktree was created.
- Consequence: Taken 3a's live run is cut from the leaf contract at the handoff review (Take operation-proof rule: a declined probe cuts the contract to what is proven); the cut lands Off route. Q3's pick stands as the right proof; only its execution moved to the operator.
