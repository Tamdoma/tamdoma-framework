# Design: dispatch-log-facts

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Seed decision: forks/decision-794.md (Tamdoma/tamdoma-framework#794), Taken, whole

## Operator decision (Ivan Juras, 2026-11-20)

Cloudflare deploy and setup scripts write their dispatch log through the shared log-facts writer, and a halt never leaves a DONE log. This is the operator's signed solution. Both consultants (AGY Neon and Claude Fable 5.2) reviewed it, and it was proven on Buffalo Exterminators.

### What ships

1. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
   - `writeDone` calls `writeLogFacts` from `.claude/hooks/infrastructure/log-facts.ts` with `{skill: "dev-cf-workers-deploy", outcome: "DONE", coverage: complete, units: [], inventory: [], local_plans: []}`. The body is unchanged (`DONE\nLog: <evidence path>`). This is the pattern `dev-cf-pages-deploy/scripts/deploy-core.ts:412` already uses.
   - `local_plans` stays `[]`. Every route of this skill carries entries, so nothing is locally planned. A wrong id would only throw in production, after the deploy succeeded.
   - `writeFailure` removes the log at `log_path` before it writes `workers-deploy-error.json`. This covers both cases where a halt could leave a DONE log:
     - `runJoinGoLive` calls `writeDone` and can still halt `CUSTOM_DOMAIN_HTTP_FAILED` after it. Every halt reaches `writeFailure` through the action's catch.
     - A failed rerun on the same log path would keep an earlier run's DONE log.
2. `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: the bare `writeDone` is replaced by `writeSetupLog(logPath, outcome, lines)`, which also goes through `writeLogFacts`. A halt is logged `result: FAILED`. Before, a halt was logged as `DONE\nHALT: ...`.
3. Tests:
   - `deploy-core.test.ts`: the old `toStartWith("DONE")` check now parses the log facts. A failing rerun now leaves no log, only the error file.
   - `setup-core.test.ts`: the doctor log parses as DONE and the guarded go-live halt log parses as FAILED.

Not in scope:
- SKILL.md wording, the agent reply format (`DONE\nLog: <path>`), and the error file shape.
- Scripts that print `DONE\nLog:` to stdout (`teardown-core.ts:957`, `generate-persona.ts:478`). They write no log file.

Done when:
- Every successful deploy or setup action leaves a log that `parseLogFacts` resolves with the dispatch context, with no agent edit.
- A halted action leaves no DONE log at its `log_path`.

Verified here:
- `test:cf-workers-deploy` 623 pass, 0 fail.
- `test:cf-workers-setup` 28 pass, 0 fail.
- `hooks:verify` 5503 pass, 0 fail, parity 23 pass.
- A `tsc` run over both scripts shows the same 38 errors before and after the change, none in the changed files.
- Live: a `deployment-prep` dispatch on Buffalo Exterminators (handoff `a5a62a6c`), whose brief told the agent not to touch the log. The script wrote the frontmatter log itself, the completion hook passed, and `wrangler.jsonc` and `deploy.yaml` came out byte-identical.


### Chart fork: forks/lock-corrections.md (A's picks under full autopilot, not operator words)

Question:

1. Should every deploy and setup action remove the log at `log_path` when it starts, beside the lock's removal in `writeFailure`? 1a yes (recommended); 1b lock as written.
2. When a deploy action halts, should `writeFailure` leave a FAILED facts log instead of no log? 2a yes (recommended); 2b no log, only the error file, as locked.
3. `teardown-core.ts` also writes a bare DONE log file: 3a record only (recommended); 3b add it to the #794 leaf.

### Carries

- Lock: forks/decision-794.md `## Taken` (signpost 2a: lands as decided; a mistake found is fixed by A as a dated correction under the operator's door words 2026-11-20, "The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart.").
- Map: slots/map-A.md, map-B.md, map-D.md, map-merged.md (M5, M6, M8, M10), map-rebuttal-B.md, map-rebuttal-D.md.

Taken:

A's picks under full autopilot, 2026-11-21, not operator words:

- 1a. Each exported action (`runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`, setup `runSetup`) removes the file at `log_path` (`rm` with `force`) at the start of its try, after the handoff resolved and before any fallible work; the lock's removal in `writeFailure` stays. Reason: the only step that covers crashes, kills and plain errors, which the lock's second case ("a failed rerun on the same log path would keep an earlier run's DONE log") names but its mechanic reaches only for halts (A,B,D). Rejected 1b. A malformed handoff with no trusted path deletes nothing (B).
- 2a. `writeFailure` removes the log, writes `workers-deploy-error.json` as today, then writes a FAILED facts log through `writeLogFacts` (`skill: dev-cf-workers-deploy`, `outcome: FAILED`, `coverage: {kind: "complete"}`, empty units, inventory and local_plans; body `HALT: <code>: <message>`, `Phase: <phase>`, `Error: <error-file path>`). Reason: a halt then keeps its halt record in completion with no agent edit, and deploy matches setup under the same lock (signposts 2a and 4a: fix the producer of the wrong state). Both Done-when lines hold: no halt leaves a DONE log. Rejected 2b: halts stay triaged as killed runs. Standing dissent: B (the operator explicitly chose "no log, only the error file"; surfacing the halt code deserves its own decision).
- 3a. Record only, named in the pass-end line for the operator. Reason: the lock puts teardown out of scope and autopilot imports nothing new. Rejected 3b. Standing dissent: D (a seed, since a chart-only finding has no reader after the chart closes).
- Not changed: `runJoinGoLive` keeps the lock's order (A,D); B's move is recorded only.

Correction 2026-11-21, A's under the operator's door words 2026-11-20 and signpost 2a, not operator words: forks/decision-794.md's "Done when" stands; its "What ships" item 1 third bullet gains the start-of-action removal (1a) and its `writeFailure` writes a FAILED facts log after the error file (2a); its test line "A failing rerun now leaves no log, only the error file" reads "A failing rerun leaves a FAILED log and the error file, never a DONE log". Its "Not in scope" claim that `teardown-core.ts` writes no log file is wrong (3a): teardown stays out of scope.

Correction 2026-11-21, A (slots/final-check-B.md, slots/final-check-D.md; mechanisms made exact, no pick changed):

- Pick 1a: the removal runs as soon as the handoff parses and its `log_path` resolves, before the action-kind check (`requirePrepHandoff` and siblings), so a valid handoff sent to the wrong action keeps no earlier DONE; an unreadable or schema-invalid handoff deletes nothing (B). In `writeDone` the earlier `workers-deploy-error.json` is removed before the facts log is written, so publishing DONE is the last fallible step (B).
- Pick 2a: the FAILED body's first line is `HALT: ${error.message}` (`DeployHalt` already prefixes the code), as setup's catch writes it (B, D C1). The rerun test reads: a handled halt leaves a FAILED log and the current error file; a plain error or an interruption before publication leaves no DONE log (B).

Exclusions: forks/build-variables.md and forks/n3-proof.md belong to `bring-up-build-env/trigger-build-variables`; no binding decision of those forks applies here.

Standing design: /home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation: the removal place follows the correction (as soon as the handoff parses, before the action-kind check), which wins over pick 1a's "start of its try". No live call, no model stage, no recording, no machinery. Each criterion is proven by the leaf's own tests at the real boundary (the exported action called with a handoff file and a fake Cloudflare client, as the existing suites do) plus `readLogFacts` with a real dispatch context, seeded through `openDeclaredOutputWindow` with the action's own handoff file (the `seedDeployDispatchContext` pattern in `dev-cf-pages-deploy/test/deploy-core.test.ts`, changed to point at the real handoff); a null context does not count, since it skips `checkContext`. A schema-validation throw from `writeJsonAtomic` is one way to raise an error that is not a halt. The implementer also runs `bun run hooks:verify`, since `.claude/hooks/tests/csp-spine.test.ts` calls the real `runPrep` outside both suites. Criterion 1 is new behavior: one deliberate break (bare `writeFile` restored) turns its test red. Criteria 2 and 3 fix proven bugs: each test fails before the change (bare DONE survives, or no FAILED log) and passes after. The old `toStartWith("DONE")` assertion in `deploy-core.test.ts` is a false expectation now and is replaced, not kept beside the new one.

## Leaf architecture

- Owned: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`writeDone`, `writeFailure`, `parseHandoff` and `requirePrepHandoff`, `requireReviewDeployHandoff`, `requireBringUpHandoff`, `requireGoLiveHandoff` or their callers in `runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`, wherever the removal sits after the parse and before the kind check), `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` (`writeDone` replaced by `writeSetupLog(logPath, outcome, lines)`, `runSetup`), their tests `dev-cf-workers-deploy/test/deploy-core.test.ts` and `dev-cf-workers-setup/test/`.
- Literal facts: `{skill: "dev-cf-workers-deploy" | "dev-cf-workers-setup", outcome: "DONE" | "FAILED", coverage: {kind: "complete"}, units: [], inventory: [], local_plans: []}` (main's `LogFactsWrite`; the lock's bare `complete` adapts per signpost 2a). Deploy DONE body `DONE\nLog: <evidence path>\n`; deploy FAILED body `HALT: ${error.message}\nPhase: ${error.phase}\nError: <error-file path>\n`; setup body's first line is the outcome word (`DONE` or `FAILED`), then its current lines (`${outcome}\n${lines.join("\n")}\n`, as Buffalo's signed `writeSetupLog` writes); setup writes no error file.
- Order in `writeDone`: remove the earlier `workers-deploy-error.json` first, then `writeLogFacts`. Order in `writeFailure`: remove the log, write the error file as today, then the FAILED facts log.
- State changed: the file at `outputs.log_path`. Consumers that rely on it: `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult` (DONE passes to gates; a FAILED log maps to `LOG_RESULT_FAILED` with the log path, and `recordSkillHalt` reads the tool output past the missing-log branch; a missing log is a killed run), `.claude/hooks/pretool/pretool-skill.ts` log collision (fires on done or partial only, so a FAILED log does not block a retry; a DONE log now blocks re-dispatch of the same handoff, intended), `validation/validate-phase-sequence.ts` `currentPhaseDoneLogPath` (now counts the script's DONE log, skips FAILED), `infrastructure/deliverable-verification.ts` `collectLogFactsObligations` (empty inventory). Library callers that pass their own sub-handoff log names (`dev-build-emdash/scripts/launch-core.ts`, `end-offer.ts`, setup `runGuardedSmoke`, `hooks/tests/csp-spine.test.ts`) get a null context and never read the log (map D F4, final-check D).
- `writeLogFacts` throwing `UnresolvedLogFacts` after a successful deploy stays a loud throw; it is not converted to a halt (map-merged M4). Criterion 1's seeded tests show current handoffs (no `work.items`) resolve.
- Exclusions: SKILL.md wording, the agent reply format and the error-file shape (lock Not in scope); `teardown-core.ts` and `generate-persona.ts` (lock Not in scope; teardown's bare DONE log file is recorded in the chart only); `runJoinGoLive`'s order is unchanged (lock-corrections Taken).
- Open for the plan: whether the setup removal sits before `runSetup`'s action switch or per action, as long as it runs after the handoff parses; which existing setup tests pin `HALT:` text (they use `toContain` and keep passing per map D F7).
