# Opening map, chart dispatch-contract, slot A

Written 2026-11-12 at HEAD d8314d882d, before reading any other slot's map.

## 1. Verified at HEAD

- #585 true. `.claude/hooks/userprompt/typed-entry.ts` `main` refuses every typed command whose skill has `argumentKind === 'handoff'`. `skill-registry.ts` never parses `user-invocable`. Three skills declare `user-invocable: true` with `argument-kind: handoff`: admin-design-mini-blueprint, admin-create-resume-state, dev-lens-connector. 70 more handoff skills omit the key, which Claude Code reads as invocable (menu shows them, hook refuses them). `admin-select-extensions/SKILL.md` description and its refusal text tell the operator to type `/admin-design-mini-blueprint`. At HEAD that skill is still `context: fork`, `effort: high`; the consumer's `admin-mini-blueprint` (no fork, no effort, positional) was a local patch in the consumer.
- #586 true for every inline positional skill at HEAD (7: admin-apply-framework-update, admin-factory-update, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, admin-select-extensions). `posttool-skill.ts` `main`: `getSkillEffortPin` returns null for any non-fork skill (`skill-registry.ts`), so `expected` is null, the deferral branch is skipped and `completeDispatch(null, …)` runs at launch. Tool output is only the launch line, `resolveSkillLogPath` finds nothing, `completeDispatchResult` returns `NO_LOG`, and `main` prints it because `dispatch === null`. The "inline positional dispatch defers on the frontmatter pin" test uses a fixture; `contracts-verify.ts` `collectSkillFrontmatterFindings` refuses `effort` without `context: fork`, so no real inline skill can reach the deferral.
- #594 true. `validate-handoff-schema.ts` `validateOutputPaths` runs only `validatePathSecurity`, `validateOutputPathPolicy` (prefix `/.spec/` or `/.temp/`) and a parent-dir WARN. Write time runs `decideSpecPath` (registered category, `YYYY-MM-DD-` filename) and `decideSkillOutputPath` (`parseCanonicalLogPath`: exact skill name, category match). Probe 2026-11-12 (scratch script calling `decideSpecPath`): `.spec/admin/logs/admin-add-business-records/2026-11-10-x.md` false, `.spec/administration/logs/…/2026-11-10-x.md` true, `.spec/workspaces/website/logs/admin/…` false, `…/logs/administration/…/x.md` (no date) false. The producer of the bad path is the framework itself: `.claude/workflow/orchestrator/halt.md` STEP 3 tells the orchestrator to put `outputs.log_path` under `/.spec/admin/logs/admin-add-business-records/`, exactly the refused path in #594. `batching.md` example `/.spec/[workspace]/logs/[workspace]/[skill]/` also does not match `parseCanonicalLogPath`. `handoff-resolver.ts` draft reports `outputs.log_path` MISSING with "Supply …" and no value, though `PREFIX_TO_CATEGORY` plus the date rule fully determine it. Same class as LESSONS.md 2026-09-19 (date prefix refused at write after dispatch passed).
- #580 true. `hook-state-tracking.ts` `stampOverlapRoots` writes intersection roots onto both records at admission and nothing ever removes them. `step-baseline.ts` `applyOverlap` marks every frozen file under them `state: 'hold', reason: 'overlapping dispatch'`. `step-commit.ts` `commitStepOutputs` skips any `hold` file. The same frozen list is replayed by the completion commit (`skill-completion.ts`), the phase-advance commit (`advance-phase.ts`) and the checkpoint commit (`hook-state-checkpoint.ts`), so a held file is held again every time. Holds go only to stderr (`printHolds`); no record keeps them and nothing re-tries. Slot B (hc message 2026-11-12): the Soris consumer repo on this machine has no seo tree, so the 10-site case cannot be re-read; why the site-local `08-domain/` folders stayed untracked is not established.

## 2. Mechanisms

Not one bug, one shape: a fact decided in two places by two rules, where the earlier place is weaker.
- M1 (#585): who may start a handoff skill is decided by the frontmatter key (menu) and by `argument-kind` (hook); the registry ignores the key, and docs follow the key.
- M2 (#586): when a skill is "complete" is decided at PostToolUse, which for an inline skill is its launch; the only deferral is keyed on a pin that inline skills are forbidden to carry.
- M3 (#594): where a log may go is decided by a weak dispatch rule, a strong write rule and hand-written doc paths; no single function produces the right path.
- M4 (#580): overlap is stamped once and never retired, so "held" is permanent and silent.

## 3. Material forks

- F1 typed entry for handoff skills (#585). (a) Keep the refusal, make the registry the one record (handoff ⇒ not typeable), set `user-invocable: false` on every handoff skill and fix the docs that tell the operator to type one; operator asks the agent instead. Loses the reported expected behavior. (b) Typed entry for a handoff skill stops refusing and instead hands the typed text to the agent, which drafts the handoff with the resolver (`operator_prompt` from the typed text) and dispatches through the Skill tool: one generic rule for all handoff skills, the dispatch record stays the only door. Depends on what a UserPromptExpansion hook can return (block only, or suppress expansion plus context for the agent): needs Claude Code hook docs and one real observation. (c) Make mini-blueprint positional and inline (the consumer's patch): exposed #586 and loses the declared-output window. Pick (b) if the hook can do it, else (a) plus the docs fix. Rename to a shorter name removes a typed entry: needs-sheet territory (signposts 3a), recorded only unless the operator asks.
- F2 inline completion (#586). (a) No completion at launch for an inline skill without a dispatch record: `posttool-skill` exits for positional inline. (b) Key the existing deferral on `isInlineSkill` instead of the pin, so inline skills complete at the next Skill PreToolUse or reconcile. (c) Suppress only the NO_LOG line. Pick (a) for positional: nothing to verify, they declare no `output-type`; remove the fixture-only pinned-inline-positional deferral if nothing real reaches it. Open: the two inline handoff skills (dev-build-emdash, dev-build-redirects) also complete at launch with a record; does their completion close the window and record a false blocked result before the work? Needs checking before the fork is shaped (Fog).
- F3 one log-path rule (#594). (a) One registry function produces the canonical log path (category from `PREFIX_TO_CATEGORY`, exact skill folder, `YYYY-MM-DD-<slug>.md`); the resolver fills `outputs.log_path` with it; `validateOutputPaths` calls the same write-time deciders so a hand-written bad path is refused at dispatch naming the expected path; halt.md and batching.md stop spelling paths. (b) Resolver fill only. (c) Dispatch check only. Pick (a): producer first (4a), and the dispatch check is the existing write rule run earlier, not a new rule. Whether running it earlier is "a change to what blocks" goes to N4 (already pending for this chart).
- F4 overlap holds (#580). (a) A hold for overlap lasts only while an intersecting dispatch is still open: when the last intersecting dispatch completes, its commit (or the phase-advance commit) takes the shared files whose current bytes are proven by completed verified dispatches. (b) Keep holds, persist them as a notice the orchestrator must relay and that phase-advance prints. (c) Both: release when provable, persist and announce whatever stays held. Pick (c): the reported expected behavior is "committed by end of phase, or the operator is told". Risk: committing bytes written by a failed overlapping dispatch; the release must require every intersecting dispatch completed and verified.
- F5 split and completion owners: four standalone issues (each report closes on its own leaf) or one epic. Pick four standalone issues, side by side, no ordering: no leaf consumes another's output.

## 4. Practitioner questions and pitfalls

- Rules drift again: two copies of a path rule will diverge. Remove: dispatch calls the write-time function itself; a test reads the registry, never a copied category list.
- A hook output contract can change between Claude Code releases. Claude Code hooks docs (better-than-training, code.claude.com/docs hooks reference, to be read at the fork) define UserPromptExpansion decision fields; a decision that locks a field needs a real observation with the same field.
- Holds lost across sessions: stderr is the only record today. Any announce must live in hook state or a log the next session reads.
- Committing shared files after overlap can commit a half-written file from a failed dispatch. Release only when every intersecting record is completed and verified, and bytes match the last verified freeze.
- Dual-mode argument contract invites two code paths per skill; the registry already has `[positional|handoff]` in the template only. Avoid a third kind.

## 5. Proposed split

- typed-entry (#585): handoff skills typed by the operator reach a dispatch (or the menu stops offering them), docs agree.
- inline-launch-notice (#586): an inline launch prints no completion notice; nothing real loses completion.
- log-path-one-rule (#594): resolver fills the canonical log path; a bad path is refused at dispatch with the expected path; docs spell none.
- overlap-release (#580): shared files of overlapping dispatches are committed once the overlap ends, or announced in a persisted record.
No real dependencies between them.

## 6. Outside operations

- Claude Code UserPromptExpansion hook output (F1 option b): proof is one real typed command in a Claude Code session with the hook returning the chosen field. That is a model launch: needs a grant (N1 budget row pending) or a free observation if the harness prints hook decisions without a model turn. Everything else is local code with existing tests.

## 7. Redundant parts that can go

- The pinned-inline-positional deferral path in `posttool-skill.ts` and its fixture, if no real skill can reach it (contracts-verify forbids the pin).
- `outputOverlayError` in handoff-resolver and `validateOutputPaths` in validate-handoff-schema duplicate the same weak check; both can call one function.
- Hand-written log-path examples in halt.md and batching.md.
- The typed-entry refusal message class, if F1(b) holds.
