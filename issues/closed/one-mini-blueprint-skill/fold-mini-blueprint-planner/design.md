# Design: fold-mini-blueprint-planner

## Binding decisions, verbatim (A,C)

### Seed decision #937 (issues/chart/one-mini-blueprint-skill/forks/seed-937.md, `## Taken`, copied whole)

## Operator decision (Ivan Juras, 2026-11-27)

- The mini-blueprint skill is `admin-mini-blueprint`. It is the one skill.
- `admin-design-mini-blueprint` is removed. Its planning folds into `admin-mini-blueprint`.

Operator's words: "the skill is admin-mini-blueprint. This other one (admin-design-mini-blueprint) is a leftover from before the update a week ago. We need to get rid of it."

seed decision from Tamdoma/tamdoma-framework#937, taken at import on 2026-11-27, not asked, decided by ivanjuras

### Signposts (issues/chart/one-mini-blueprint-skill/forks/signposts.md, `## Question` and `## Taken`, copied whole)

Lock: seed decision #937 (forks/seed-937.md).

1. Carried values (update-consumer-path/forks/signposts.md Q1): one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures; re-decide an earlier rejection on new evidence. (a, rec) same. (b) change named items. Steers every pick.
2. Earlier locks #937 touches (B M2): (a) all stand, design inside them. (b, rec) operator effort pin W3/H-A (opus, high), the universal typed-handoff refusal (dispatch-records/forks/typed-skill-entry.md) and the plan-on-disk crash resume stand; A's #585 pick a (two-skill split, dispatch-contract/forks/typed-entry.md) is superseded by the seed decision, and its rejected option b (positional fork returning the plan) is re-decided in the fold fork on #937's evidence. Steers the fold fork.
3. Shape boundary (B M3, C D1): (a, rec) the merged skill uses a shape the runtime already supports (handoff+fork, positional+fork, positional inline) with shared hooks unchanged; a shared hook changes only when the fork shows no supported shape holds the locked outcome. (b) open shared hooks freely. Steers the fold fork and owned surfaces.
4. Reach (draft Q2): (a, rec) every live reference to the old name goes (folders, runbook, contracts, tests, docs); recorded transcripts stay and change only where a test reads the old name from them. (b) also rewrite every recording. Steers owned surfaces.
5. Consumers and walks in flight (draft Q3, Q5, C D2, D3): (a, rec) new walks only; the release delivers the fold, the updater's existing retirement path removes the old folder (checked at charting on its existing fixtures) and an edited consumer copy follows the updater's existing stop; old planner logs stay as history. (b) also support resuming a walk started before the update. Steers Off route and done-criteria.
6. Proof (draft Q4, B M4): (a, rec) leaf done-criteria use existing hook tests and contracts checks over fixtures with no paid run; host behavior that fixtures cannot show is either proven at charting by the cheapest observation under the standing paid grant or named as a limit. (b) a recorded live mini-blueprint walk as a done-criterion. Steers done-criteria.

Hard limits proposed: no live changes, no writes outside the framework repo; paid calls only as charting probes under the standing grant (2026-11-23, 3b). Chart order: one chart.

A's picks under full autopilot (operator words 2026-11-27 "Full autopilot mode."), not operator words: 1a, 2b, 3a, 4a, 5a, 6a, plus the hard limits as proposed.

- 1a: the operator's words ("get rid of the double skill, it's a leftover") ask for removal; the carried values fit.
- 2b: B M2 holds. The seed decision removes the two-skill split, so A's earlier pick a cannot stand (SKILL.md `## Take`: a seed decision supersedes an earlier autopilot pick, which stays marked superseded). W3/H-A, the typed refusal and crash resume are untouched by #937. Rejected 2a: it keeps a pick the decision removes.
- 3a: B M3 shows 14 positional+fork skills and 8 inline positional ones already run; the fewest moving parts is a shape that exists. Rejected 3b: widens blast radius across every skill.
- 4a: recordings are re-recorded, never hand-patched (standing design); a skill listing inside a recording is not read as a contract unless a test reads it.
- 5a: C D2 asks about walks in flight; nothing on record shows one, and the walk is one-time work. Rejected 5b: adds a compatibility path for a case with no record. Recorded as a limit in the leaf.
- 6a: B M4; the standing grant covers a cheap host probe if the fold fork needs one.

Session account: the session prioritizes one skill with the fewest moving parts inside shapes the runtime already runs, proven by fixture tests; it gives up resume across the update and any rewrite of recorded transcripts.

### How the planner folds into admin-mini-blueprint (issues/chart/one-mini-blueprint-skill/forks/fold-shape.md, `## Taken`, copied whole)

A's pick, 2026-11-27, under full autopilot (not operator words): Q1 a, Q2 fold, Q3 rename, Q4 delete, as in slots/fold-shape-final.md with these corrections from the final-shape check:
- [C2 corrected, B] file name `<YYYY-MM-DD>-<slug>.md` from the date in the fork's context (a fork with no Bash has no clock); the fork Globs the folder and takes the first free `-<n>`; Write is create-only for an unread file, so a lost race fails the Write and the fork takes the next `-<n>` (C). Edits and pasted replacements use the same rule.
- [C6, C] the folded scheduling example gives `route: default` to every phase targeting a routed skill (`test-audit-deliverable` declares `routes.default`; `mini-blueprint-plan.md` `## Route Resolution`).

Reason: signpost 2b and 3a. Option a is the only shape that keeps typed `/admin-mini-blueprint`, the W3/H-A fork pin and a plan on disk with shared hooks unchanged; the plan is on disk when the fork exits (P2), and the main session sees the handback on the operator's next message (P3). Signpost 1a decides Q2-Q4.

Rejected: b (B's first pick, withdrawn in rebuttal: nothing on disk until the main session writes, extra transfer); c (typed command refused); d (inline effort pin refused by contracts-verify T45); e (signpost 3a).

Binding pitfall removers, carried into the leaf:
1. The handback label is `Plan: <path>`, never `Log:` (C).
2. The fork picks the folder from `.spec/orchestrator/state.md` `workspace:` (B).
3. Approval binds to the exact parsed plan file; an edit or pasted replacement is a new file, reparsed, presented and freshly approved before the first phase handoff; resume uses the exact path from the handback or the approval record and asks and re-approves when either cannot be established, never picking the newest file (C).
4. The fork asks for a missing essential detail instead of guessing (B,C).
5. Hostile typed text (quotes, newlines, `../`, `Plan_V2 New FAQ`) is tested against the real path judges for both folders (A,B,C).
6. `resume-round-trip-example.md` shows planning before the `phases:` block (B).

Named limits: interactive continuation of the parent after the typed fork is not observed (P2, P3 are print mode); the design works either way. Opus at high effort on the real skill is inferred from haiku-high in P2.

Standing dissent: none. C's request for an interactive probe is met by the design not depending on it.

Correction 2026-11-27 (A under full autopilot, from slot C leaf review F5): C6 read "`route: default` to every phase targeting a routed skill". The retired quickref already names valid focused routes (`write-content` `apply-change` twice, `design-create-mockup` `targeted`), and `default` would swap them for writer prep and the whole mockup flow. C6 now reads: the folded example keeps its focused routes and adds `route: default` to the two `test-audit-deliverable` phases that lack a route.

```text
a
/admin-mini-blueprint "add a pricing page"
  -> fork (opus, high) plans
  -> writes .spec/[workspaces/<ws>/]user/mini-blueprint/<date>-<slug>.md
  -> replies "Plan: <path>" + "reply to start approval"
operator replies
  -> main session parses the file, presents, waits
  -> approval -> phase handoffs per the runbook
```

The shape `## Taken` refers to (issues/chart/one-mini-blueprint-skill/slots/fold-shape-final.md, copied whole; `## Taken` corrects its item 2 and C6):

Q1 a. `admin-mini-blueprint` is `argument-kind: positional`, `context: fork`, `user-invocable: true`, `model: claude-opus-5-5`, `effort: high`, tools Read, Write, Glob, Grep, no `!` inject lines, no `output-type: log`.
1. The fork reads `$ARGUMENTS` as literal request text, reads `.spec/orchestrator/state.md` `workspace:` [C1 from B] and picks `.spec/workspaces/<ws>/user/mini-blueprint/` when a workspace is active, else `.spec/user/mini-blueprint/`.
2. File name `<UTC YYYY-MM-DDTHH-MM-SSZ>-<slug>.md`, slug lowercase with each run outside `a-z0-9` turned into one hyphen; the fork Globs the folder and appends the first free `-<n>` when the name exists, and never writes over an existing plan [C2 from C F2].
3. The fork writes the plan (`## Summary`, `## Phase Plan` with one fenced yaml block, `## Verification Notes`, `## Handoff Notes`) and replies with `Plan: <path>` (never a `Log:` label, which `skill-completion.ts` `resolveSkillLogPath` reads as a skill log [C3 from C]) and one line telling the operator to reply to start the approval step per `mini-blueprint-plan.md`.
4. It asks for a missing essential detail instead of guessing, since a fork has no caller history (B,C).
5. Prose requests: the agent calls `Skill(admin-mini-blueprint, "<request>")` with no planner handoff (B).

Runbook `.claude/workflow/orchestrator/mini-blueprint-plan.md`:
- `## Scope` names the trigger: a `Plan: <path>` reply from `admin-mini-blueprint`.
- `## Planner Log Location` becomes the plan-file location (both folders, name rule above).
- `## Plan Approval`: approval binds to the exact parsed plan file [C4 from C F3].
- `## Plan Edit Then Approval`: an edit is written to a new plan file by the same name rule, reparsed, presented and freshly approved before the first phase handoff [C4].
- `## Malformed Plan Recovery`: re-run `/admin-mini-blueprint` or accept a pasted YAML written to a new plan file; the runbook names which file is current.
- `## Session-Crash Resume`: locate the plan by the exact path in the handback or the approval record; if the path or the approval cannot be established, ask the operator and re-approve, never pick the newest file [C4, A,C].
- `## Plan Walking` step 3 points the Design Request Walk rules at `admin-mini-blueprint/SKILL.md`.
- `resume-round-trip-example.md` `## Mini-Blueprint` shows planning before the `phases:` block, no positional skill as a phase [C5 from B].

Q2 fold the quickref scheduling example into SKILL.md with `deliverable_dir`, delete `kit/quickref.md` and the `kit:` key; retarget `handoff-inputs-checked.test.ts` and `variant-handoff-examples.test.ts` (A,B,C).
Q3 rename the key in `EFFORT_ORACLE` and `OPERATOR_2026_09_23`, basis stays operator-2026-09-23 W3/H-A (A,B,C).
Q4 delete only the inline dispatching-entry paragraph; drop `admin-mini-blueprint` from `INLINE_POSITIONAL_SKILLS` and the phrase assertions in `mini-blueprint-entry.test.ts` (A,B,C).

Evidence added since the merged notes: P3 paid probe 2026-11-27 (`akrogon run-check --name typed-fork-next-turn-probe`, haiku, Claude Code 2.1.332): after the typed fork, `claude -p --resume <session>` answered with no tool call the exact plan path and the typed request text (`Plan "faq" page`); `num_turns` 1. So the main session sees the handback on the operator's next message. Limit: print mode; whether an interactive parent also continues on its own is not observed, and the design works either way (if it continues, it presents and waits).

/home/ivan/.akrogon/releases/8db9e27b0305121a2cf64acac3acf3752440d056/skills/chart-issues/assets/standing-design.md: no auth, secrets, browser or live calls are involved. Each done-criterion is proven by the cheapest real-boundary test: the real path judges, the real completion function, the real contracts checker and coverage scanner. No new machinery. The model's planning quality is read, not tested. Tests read the skill registry and the files themselves, never a hand-copied list of skills. A deliberate break proves the handback test (criterion 4). The plan-name rule has one written home, the runbook's plan-file location section; the skill points at it and the test implements it as the checker's copy.

## Leaf architecture

Owned surfaces:
- Delete `.claude/skills/admin-design-mini-blueprint/` (SKILL.md, kit/quickref.md).
- `.claude/skills/admin-mini-blueprint/SKILL.md`: new frontmatter per Q1, and a body holding the planner's Process (classify, phase owners, QA rules, parallel hints), the Phase Plan shape with the folded scheduling example, the Design Request Walk and its walk rules, malformed-plan handling and the handback.
- `.claude/workflow/orchestrator.md`: the routing-table row that loads `mini-blueprint-plan.md` takes the `Plan: <path>` trigger. (A,B)
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: `## Scope`, `## Plan Parsing` step 1 (open the exact plan path), `## Planner Log Location` (becomes the plan-file location), `## Plan Approval`, `## Plan Edit Then Approval`, `## Malformed Plan Recovery`, `## Session-Crash Resume`, `## Plan Walking` step 3. (A,C)
- `.claude/workflow/orchestrator/resume-round-trip-example.md` `## Mini-Blueprint`.
- `.claude/workflow/scripts/contracts-verify.ts` `EFFORT_ORACLE`, `OPERATOR_2026_09_23`.
- `.claude/workflow/skill-shape-contract.md` `### The lane frontmatter field` (the one paragraph only).
- `.claude/docs/commands.md` `## Command Overview` and `.claude/docs/llm-context.md` `## Skill Inventory`: one skill.
- Tests: `.claude/hooks/tests/mini-blueprint-entry.test.ts` (replace the draft and dispatch cases with criterion 3's path cases), `typed-entry.test.ts` (the hook allows typed `/admin-mini-blueprint <request>`; no assertion names the old skill), `posttool-skill.test.ts` (`INLINE_POSITIONAL_SKILLS` drops `admin-mini-blueprint`), `batch-scripts.test.ts` (drop the deleted doc), `handoff-inputs-checked.test.ts` (retarget to the survivor and read every fenced yaml block in it) and `variant-handoff-examples.test.ts` (retarget its document list), a pointer test for criterion 5, a test for criterion 4, and regenerated `context-loading-coverage.md` (`bun .claude/hooks/tests/scan-context-loading.ts`). (A,B,C)

Unchanged: every shared hook (`typed-entry.ts`, `validate-log-route.ts`, `validate-orchestrator-work.ts`, `validate-spec-path.ts`, `normalize.ts`, `pretool-skill.ts`, `skill-completion.ts`), `handoff-resolver.ts`, the factory updater, `admin-select-extensions/SKILL.md` and `extension-selection-flow.test.ts` (they already name `/admin-mini-blueprint`), and recorded `*.jsonl` transcripts.

States the change alters, and who relies on them:
- `admin-mini-blueprint` goes from inline to fork. `posttool-skill.test.ts` `INLINE_POSITIONAL_SKILLS` relies on the old state and is updated. `handoff-resolver.test.ts` "a skill without output-type keeps outputs.log_path missing" uses `admin-mini-blueprint` and still holds, because the skill declares no `output-type`. Open for the plan: whether any other test or hook reads `admin-mini-blueprint` as inline.
- The plan leaves `logs/`. `skill-completion.ts` `resolveSkillLogPath` matches only `Log:`, so a `Plan:` handback with no handoff resolves no log and records no NO_LOG (criterion 4). The runbook's `## Session-Crash Resume` relies on the plan path and is rewritten.
- The planner's handoff lane goes away for this skill. `handoff-resolver.ts draft` keeps drafting walk phases and is untouched. Open for the plan: any fixture or test that drafts `admin-design-mini-blueprint` beyond those named above.

Exclusions: consumer cleanup in Tamdoma/yale-pest-control (Off route). Resume across the update (signpost 5a). Rewriting recordings (4a). The updater: its existing `planUpdate` removes installed-but-not-incoming files and stops on edited copies, as proven by `retirement.fixtures.ts` (readiness proof P4), so no change is needed.
