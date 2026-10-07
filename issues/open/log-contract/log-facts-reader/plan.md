# Plan: log-facts-reader

Debate off (`debate: "no"`, handoff O4a); synthesized directly from brief and design.

Verified live at HEAD 09f8b8047:

- `log-coverage.ts` owns body-region parsing (`logSummaryRegion`, `logHasResidueCoverage`); consumers: `skill-completion.ts:156`, `validate-phase-sequence.ts:372`, `validate-log-route.ts:82`, and `.claude/skills/_shared/scripts/batch-lane.ts:370` (gate-log residue check; not in the design's owned list but shares the module, so it must migrate).
- `validate-log-route.ts` enforces Route-line-before-`## Summary` (:130-145), Coverage-line rules (:81-129,158-168 region/coverageResult), plus function checks (skill resolves :147-153, subroutine file existence via `missingSubroutines` :187-215).
- `context-build.ts` is `.claude/skills/_shared/scripts/context-build.ts` (design's hook path is stale); `invoke-contract.md` is `.claude/workflow/orchestrator/invoke-contract.md`, and :129/:133 are the handoff-fork `!` page lines and the `lane: script` paragraph respectively.
- `index.ts` receives real PreToolUse Write/Edit JSON on stdin (:233-253), reconstructs post-edit content for Edit (:192-216 — only when the target exists), and calls `preWriteValidation(filePath, content, {caller, operation, targetExists})`; `validateWarnings` runs `validate-log-route` at :107. The un-reconstructable Edit still lands with empty content and is skipped by the gate's `!content.trim()` escape (:139-142) — kept, `spec-path` owns the Edit path.
- The declared-output window carries `handoff_path` and `exact_paths` including `outputs.log_path` (`declared-output-window.ts:18-26`, `hook-state-tracking.ts:45-77`); post-write, `skill_dispatches` retains `handoff_path` and `log_path` (hook-state-tracking.ts:64-77). `pretool-skill` opens the window at :361-365 with the skill name of the dispatched skill.
- The 2.1.292 launcher proof ran `claude -p --output-format json --model <m> --effort low <prompt> --allowedTools Skill` in `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` via `launchSkillSession` with `skipPermissions: false`; Sonnet 5.5 child passes `checkChildTier`, Haiku 4.5 fails `effort-missing`. Pooled batch slots: `meta-batch-slot-6..10` are `model: claude-sonnet-5-5` (1..5 are opus). `createAcceptanceConsumer` (`context-acceptance-consumer.ts`) rebuilds the trusted consumer from the leaf commit and materializes `test-context-probe(-batch)` scratch skills. The batch-slot acceptance case (`run-context-acceptance.ts:255-268,919-1008`) is the proven harness shape for a real slot-dispatched batch worker.
- 12 batch skills carry `Log format:` blocks: `arch-template-build-batch`, `design-compose-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `dev-assemble-batch`, `dev-extract-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-rendered-satellite-batch`, `test-schema-batch`, `write-batch`, `write-satellite-batch` (six with `## Summary`+`Coverage`, six compact). Impeccable phase subroutines restating the format: `test-audit-design-impeccable/subroutines/phases/{composition-slot-audit,rendered-satellite-review,rendered-variant-review,whole-skill-default}.md`. Other restatements: `skill-log-template.md`, `_shared/subroutines/logging/execution-log.md`, `_shared/common-boilerplate.md:182-225`, `_template/SKILL.md:306-325`, `invoke-contract.md` (Step 7 Coverage paragraph), `skill-shape-contract.md:166-186`.
- Existing tests that pin retired form rules: `validate-log-route.test.ts` cases 5,10,13-20 (Route/Summary/Coverage placement), `posttool-read.test.ts:207-233` (fixture Coverage-last assertions); in-test old-format log writes at `dispatch-outcome.test.ts:174`, `effort-evidence-reconcile.test.ts:102,416`, `effort-failures.test.ts:116`, `step-commit-disposition.test.ts:125`, `subagent-stop-completion.test.ts:136,143,381`, `validate-phase-sequence.test.ts:530`. These exercise the conversion boundary as written (they are in-flight logs in the old format) — keeping them tests criterion 6 for free; update only assertions that pin removed form rules.
- `pretool-skill.ts:285` reads `frontmatter.result` case-insensitively (`done|partial` after `.toLowerCase()`) for the DONE-collision check; `validate-phase-sequence` uses `status` in `success|partial`. `outcome` maps to frontmatter `result` (case-insensitive on read).

## Decisions

- D1: One new module `.claude/hooks/infrastructure/log-facts.ts` owns the contract: schema constants (field names, `coverage` forms, unit `result` vocabulary, contradiction rules), `LogFacts`/`LogFactsContext` types, `UnresolvedLogFacts` (message = repair request naming the missing or contradictory fact), `parseLogFacts(content, context)`, `readLogFacts(logPath, context)`, `logFactsContextForLogPath(logPath)`, and `renderLogFactsContract()`. `log-coverage.ts` is deleted; the old-format body parser is the conversion boundary inside `log-facts.ts`, so `git grep` for `Coverage:`/`## Summary` parsing outside that module is empty.
- D2: Frontmatter fact keys: `coverage`, `units`, `inventory`, `local_plans`. `coverage` is `complete` or a mapping `{residue: [obligations…]}` (non-empty list). `outcome` reads from the existing `result` key (`DONE|PARTIAL|FAILED`, case-insensitive, trimmed). Contradictions raise `UnresolvedLogFacts`: `coverage: complete` with `status: partial|failed` or `result: PARTIAL|FAILED`; `coverage: residue` without `status: partial`/`result: PARTIAL` (function check "residue names obligations" and the existing template semantics, not a new rule). `skill` must equal `context.skill`. `units[].unit_id` must equal `context.unit_ids` as a set; a missing or extra id is unresolved naming the ids. `units[].result` is exactly `done|failed|not_run` (lowercase, per chart). `local_plans[]` ids resolve via `subroutineFileExists(context.skill, id)` semantics (flat then nested). A dispatch with empty `unit_ids` permits an empty or absent `units`.
- D3: Context resolution: `logFactsContextForLogPath(logPath)` normalizes the path, searches `active_declared_output_windows` for `exact_paths` containing it (then `skill_dispatches` by `log_path` for post-write consumers), loads the handoff JSON at `handoff_path`, and returns `{skill, route, entries, unit_ids}` via `resolveHandoffRouteEntries` plus `work.items[].unit_id` (empty array when absent). No dispatch found → `UnresolvedLogFacts` with repair "log_path is not the declared output of a dispatched handoff". Context failure propagates from `parseLogFacts` callers, so the gate blocks such logs and post-write readers throw.
- D4: `validate-log-route.ts` drops `logSummaryRegion` use, the Route-line scan, and `coverageResult`. It keeps skill-path classification and `getSkillByName` resolution, then: context = `logFactsContextForLogPath(filePath)`; `facts = parseLogFacts(content, context)`; subroutine-existence check over `context.entries` plus `facts.local_plans` (when the context route names `whole-skill`, the existing emptiness rule still applies); any `UnresolvedLogFacts` maps to a block whose message is the repair request (`[tamdoma][BLOCK][log-route][log-facts-unresolved] <repair>`). The empty-content early return stays.
- D5: Post-write consumers: `skill-completion.ts:156` becomes `readLogFacts` with the completion's own parsed `handoff` (already in scope — build context via `resolveHandoffRouteEntries(handoff, skillName)` + `work.items`, not the window lookup) and reads `facts.coverage.kind === 'residue'`; an `UnresolvedLogFacts` is treated as the residue/failure class (failure evidence carries the repair text, never complete). `validate-phase-sequence.ts` `currentPhaseDoneLogPath` replaces `extractSharedFrontmatter`+`DONE_LOG_STATUSES`+`logHasResidueCoverage` with `readLogFacts` in its try/catch (context built from the scanned handoff in the same iteration); unresolved or non-done facts mean "not DONE evidence" (skip). `batch-lane.ts:370` switches its gate-log residue read to `readLogFacts`/`parseLogFacts` with `context: null` — see D6.
- D6: `parseLogFacts` accepts `context: null` for non-dispatch callers (batch-lane's gate log): context-dependent checks (skill equality, unit-id set, route-entry existence) are skipped, schema checks still run. This keeps one parse path; `null` is an explicit caller choice, not a fallback for silent failures.
- D7: Contract text: `renderLogFactsContract()` in `log-facts.ts` generates the Markdown contract (frontmatter keys, value forms, contradiction rules, free-prose body note, return contract) from the same constants the parser validates. The text is also committed at `.claude/skills/_shared/log-facts-contract.md`; `contracts-verify.ts` gains a freshness check (`generate` then `cmp` the committed file, mirroring the skill-deps freshness check). `buildContext` appends a `## Log facts` section with the rendered text (pageable like every other section); `buildSlotRender` flows it through the spliced build untouched. Positional and script-lane skills have no `!` lines, so `invoke-contract.md` (Step 6 positional/script paragraphs and the Step 7 Coverage paragraph) directs every log writer to the contract path; `_template/SKILL.md` and `common-boilerplate.md` point at it instead of restating the format.
- D8: Writer edits: `skill-log-template.md` frontmatter gains `coverage`, `units`, `inventory`, `local_plans` and drops the Route/`## Summary`/`Coverage`-last body instructions (body is free prose); the 12 batch SKILL.md files replace their `Log format:` block with one line — "Write the log to `outputs.log_path` per the `## Log facts` section injected above" (batch workers receive it through the render); the four impeccable phase subroutines drop `Route: <x>` and format directives, keeping only the log-path, run-directory and record-content instructions; `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md`, `invoke-contract.md`, `skill-shape-contract.md` stop restating Route/Coverage placement and link `log-facts-contract.md`. `meta-create-skill/kit/partitioned-skill-template.md` log section gets the same pointer.
- D9: Hook-boundary tests go through `index.ts` as real PreToolUse JSON via `spawnSync` with `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` env (write-lane-reachability.ts pattern). Each test pre-opens the declared-output window for a temp-root handoff (state file under the test spec root), then sends: (a) first Write of a valid-facts log with no file on disk → exit 0; (b) Edit with `old_string`/`new_string` degrading facts (coverage residue with empty obligations) → exit 2 naming the fact; (c) Edit repairing an invalid disk log → exit 0; (d) Write with a unit missing/extra vs the handoff's `work.items` → exit 2 naming the ids; (e) `units[].result` outside `done|failed|not_run` → exit 2; (f) old-format body Write → exit 0 (conversion boundary). Reader tests in `log-facts.test.ts` cover `readLogFacts`/`parseLogFacts` pure cases incl. `context: null`, contradiction cases, and a residue log yielding every unit's result/outputs/findings.
- D10: Done-criterion 7 proof: a new driver `.claude/workflow/scripts/run-log-facts-proof.ts` (modeled on the run-context-acceptance batch-slot case) that calls `createAcceptanceConsumer`, writes a one-unit batch handoff whose worker is `test-context-probe-batch`, launches `launchSkillSession({consumer, prompt, model, effort, skipPermissions: false})` dispatching `meta-batch-slot-6` (sonnet slot), waits for the worker's log write in the consumer, runs `readLogFacts` on it, and records an evidence dir (`model`, `date` UTC, `argv`, `session_id`, dispatch record, the log bytes, the parsed facts). The probe batch skill's `## Work` log instruction is updated to "per the injected `## Log facts`" (same change as the 11 production batch skills, keeping the `status: success`/`result` frontmatter requirement explicit since it is the instruction source). A `check-log-facts-proof.test.ts` (workflow scripts dir, next to `check-context-acceptance.test.ts`) replays the recorded evidence: schema, `checkChildTier` = pass for `claude-sonnet-5-5`, and re-derives facts from the recorded log bytes with `parseLogFacts`. The proof is a runtime command, not a merge gate (design: "No merge depends on a live model run").
- D11: `.claude/hooks/checksums.json` regenerates via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write to the hook tree (checksum lesson).
- D12: Fail-first: before implementation, the new reader/gate tests are run against HEAD-shaped fixtures where they can run (the #136 compact batch body and the #142 composition-slot-audit body both lack `## Summary`/`Coverage:` and fail at HEAD's gate; the same bodies with valid facts pass after). Recorded in implementation notes.

## Read-first

- `.claude/hooks/infrastructure/log-coverage.ts` (module being replaced)
- `.claude/hooks/validation/validate-log-route.ts` (full file; keeps path/skill/subroutine checks)
- `.claude/hooks/pretool/declared-output-window.ts` + `.claude/hooks/infrastructure/hook-state-tracking.ts:30-77,580-635` (window/dispatch lookup)
- `.claude/hooks/infrastructure/handoff-route.ts:100-112` (`resolveHandoffRouteEntries`), `.claude/hooks/infrastructure/subroutine-registry.ts:155-166` (`resolveRouteEntries`)
- `.claude/hooks/posttool/skill-completion.ts:130-170,355-365,785-800` (log resolution + residue read)
- `.claude/hooks/validation/validate-phase-sequence.ts:315-380` (done scan)
- `.claude/hooks/index.ts:104-122,190-280` (validateWarnings order, Edit reconstruction, stdin path)
- `.claude/skills/_shared/scripts/context-build.ts` (sections order; `buildContext` :124, `buildSlotRender` :306)
- `.claude/hooks/tests/harness/temp-project-root.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts:530-560` (spawned-hook env/cwd pattern), `.claude/hooks/tests/validate-log-route.test.ts` (fixture helpers)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`), `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`, `checkConsumerTrust`), `.claude/workflow/scripts/run-context-acceptance.ts:255-268` (batch handoff shape), `issues/chart/verifier-boundaries/slots/launcher-proof-2.1.292.md` (launch mode evidence)
- `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md`, `.claude/skills/_shared/common-boilerplate.md:182-225`, `.claude/skills/_template/SKILL.md:306-325`, `.claude/workflow/skill-shape-contract.md:166-186`, `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe-batch/SKILL.md` (proof worker), `.claude/hooks/tests/fixtures/batch-logs/{complete,partial,failed}.md` (old-format samples)
- `learnings/history/2026-09-19-handoff-log-path-date-prefix.md` (log-path date prefix), `learnings/history/2026-09-13-checksums-after-post-generation-edits.md`, `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md` (never run hooks with cwd = live worktree)

## Interfaces

```ts
// .claude/hooks/infrastructure/log-facts.ts
export class UnresolvedLogFacts extends Error { name = 'UnresolvedLogFacts'; repair: string }

export interface LogFactsContext {
  skill: string;
  route: string | null;          // requested route name; null when the dispatch resolves none
  entries: string[];             // the route's subroutine ids
  unit_ids: string[];            // handoff.work.items[].unit_id; [] when no units
}

export interface LogFactsUnit {
  unit_id: string;
  result: 'done' | 'failed' | 'not_run';
  outputs: string[];             // declared output paths for this unit
  findings: string[];            // domain findings; [] when none
}

export type LogCoverage =
  | { kind: 'complete' }
  | { kind: 'residue'; obligations: string[] };   // obligations non-empty

export interface LogFacts {
  skill: string;
  outcome: 'DONE' | 'PARTIAL' | 'FAILED';  // frontmatter result, case-insensitive on read
  coverage: LogCoverage;
  units: LogFactsUnit[];                   // id set === context.unit_ids when context given
  inventory: string[];                     // dynamic output paths
  local_plans: string[];                   // each resolves to a subroutine file of context.skill
}

export function parseLogFacts(content: string, context: LogFactsContext | null): LogFacts; // throws UnresolvedLogFacts
export function readLogFacts(logPath: string, context: LogFactsContext | null): LogFacts;   // thin disk wrapper
export function logFactsContextForLogPath(logPath: string): LogFactsContext | null;         // windows → skill_dispatches → null
export function contextFromHandoff(handoff: ParsedHandoff, skillName: string): LogFactsContext;
export function renderLogFactsContract(): string;
```

Consumers that already hold the handoff call `contextFromHandoff(handoff, skill)`; the pre-write gate uses `logFactsContextForLogPath`. Error message format: `log-facts-unresolved: <fact> <repair>`.

## Ordered checklist (waves)

### Wave 1 — the reader (foundation; nothing else can land first)

- U1 · `.claude/hooks/infrastructure/log-facts.ts` (new; schema constants, types, `parseLogFacts`, `readLogFacts`, `logFactsContextForLogPath`, `contextFromHandoff`, `renderLogFactsContract`, conversion boundary, `UnresolvedLogFacts`), `.claude/hooks/infrastructure/log-coverage.ts` (deleted), `.claude/skills/_shared/log-facts-contract.md` (new, generated). Tests: `.claude/hooks/tests/log-facts.test.ts` (new). Owns: those three paths.

### Wave 2 — consumers and injection (depend on U1; disjoint paths; share no test resource)

- U2 · `validate-log-route.ts` rewrite per D4 + spawned-payload tests in `.claude/hooks/tests/validate-log-route.test.ts` (rewrite form cases into pending-write cases through `index.ts`). Owns: `validate-log-route.ts`, `validate-log-route.test.ts`, new fixture logs under `.claude/hooks/tests/fixtures/log-facts/` (the #136 body, the #142 body, a contradictory log, a neither-format log). Depends: U1.
- U3 · Post-write consumers: `skill-completion.ts`, `validate-phase-sequence.ts`, `batch-lane.ts` per D5/D6; in-test old-format log writes stay and exercise conversion (`subagent-stop-completion.test.ts`, `dispatch-outcome.test.ts`, `effort-evidence-reconcile.test.ts`, `effort-failures.test.ts`, `step-commit-disposition.test.ts`, `validate-phase-sequence.test.ts`); `posttool-read.test.ts` fixture-shape assertions updated (no Coverage-last pin). Owns: those files. Depends: U1.
- U4 · Injection and writer docs: `context-build.ts` `## Log facts` section, `contracts-verify.ts` freshness check, `invoke-contract.md`, `skill-log-template.md`, `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md`, `skill-shape-contract.md`, `meta-create-skill/kit/partitioned-skill-template.md`, the 12 batch SKILL.md files, the four impeccable phase subroutines. Test: a `context-build` case asserting the contract section renders and matches `renderLogFactsContract()` in `context-paging-walk.test.ts` or a new `log-facts-contract.test.ts`. Owns: those paths. Depends: U1.

### Wave 3 — live proof and tree hygiene (need the whole change landed)

- U5 · Proof driver `run-log-facts-proof.ts` + `check-log-facts-proof.test.ts` + scratch skill edits (`test-context-probe-batch/SKILL.md` log instruction), evidence dir under `.claude/hooks/tests/fixtures/log-facts/` or a leaf-named evidence path recorded in the report. Owns: those paths. Depends: U2 (gate must accept the worker's facts-shaped log in the consumer), U4 (contract text is what the proof proves).
- U6 · `checksums.json` regeneration, `hooks:typecheck`, `hooks:parity`, `contracts:verify`, `hooks:selftest` full pass. Owns: `.claude/hooks/checksums.json`. Depends: U2-U5.

## Acceptance criteria → proof

1. C1/C4/C5 (gate accepts facts, rejects missing/contradictory/unit-mismatch; pending-write semantics): `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts` — spawned `index.ts` payloads prove Write-without-file allowed, corrupting Edit blocked, repairing Edit allowed, unit-id mismatch rejected naming ids, invalid `result` rejected, old-format body accepted. Catches: gate reading disk bytes instead of proposed bytes. Size: seconds. Rerun trigger: any change to `log-facts.ts`, `validate-log-route.ts`, `index.ts` getContent.
2. C2 (single reader, no other parser): `git grep -n "Coverage:" -- .claude/hooks/` returns hits only inside `log-facts.ts` conversion boundary and test data; `git grep -n "## Summary" -- .claude/hooks/{infrastructure,validation,posttool}` empty. Plus `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/validate-phase-sequence.test.ts` — post-write consumers pass through `readLogFacts`. Catches: a surviving second parser. Size: seconds.
3. C3 (contract injected once, restatements gone): `bun test --isolate` on the context-build contract test (rendered batch-slot and skill builds contain `## Log facts` identical to `renderLogFactsContract()`); `bun run contracts:verify` (freshness check on `_shared/log-facts-contract.md`); `git grep -ln "Coverage: complete"` on the listed template/skill files returns nothing. Catches: a second hand-copied contract drifting from the schema. Size: seconds.
4. C6 (conversion boundary): `log-facts.test.ts` cases — each old-format fixture (`batch-logs/*.md`, the in-test `## Summary`+`Coverage` logs) parses to the same facts as its frontmatter equivalent; a neither-format log throws `UnresolvedLogFacts` naming the format. Catches: silent acceptance of unparseable logs. Size: seconds.
5. C7 (real run): `bun .claude/workflow/scripts/run-log-facts-proof.ts` records the run; `bun test ./.claude/workflow/scripts/check-log-facts-proof.test.ts` replays evidence — `checkChildTier` passes for `claude-sonnet-5-5`, `parseLogFacts` on the recorded log yields coverage complete and the dispatched unit's `done` result. Catches: contract text insufficient for a real writer. Size: minutes (one `claude -p` session). Rerun trigger: change to contract text, `buildContext`, or the probe skill instructions.
6. Leaf-wide: `bun run hooks:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` (the leaf's own checks per akrogon config). Catches: type drift, enforcement parity, stale generated docs. Size: minutes.

Restart boundaries: the leaf has no long-running loop; if implementation is interrupted mid-wave, resume at the wave boundary — U1 alone is a consistent checkpoint, Wave-2 units are independent, U5/U6 run last. `checksums.json` is regenerated only after all hook-tree writes settle.

## Affected docs

One line each: `.claude/workflow/templates/skill-log-template.md` (frontmatter facts replace body rules); `.claude/workflow/orchestrator/invoke-contract.md` (Step 6/7 contract pointer); `.claude/workflow/skill-shape-contract.md` (route/coverage sections replaced by contract link); `.claude/skills/_shared/subroutines/logging/execution-log.md` (restatements replaced by contract link); `.claude/skills/_shared/common-boilerplate.md` (log-requirements section replaced); `.claude/skills/_template/SKILL.md` (return block updated); `.claude/skills/_shared/log-facts-contract.md` (new generated contract); `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` (log section); 12 batch SKILL.md files; `test-audit-design-impeccable` four phase subroutines; `.claude/hooks/README.md`/`AREA.md` if they name `log-coverage.ts` (verify; update to `log-facts.ts` only if referenced).

## Open limitations

- A worker log write arriving with no open window and no dispatch record is `log-facts-unresolved` — repaired by writing through a dispatched handoff. This is stricter than today's gate for hand-written fixture logs (tests open a window first or go through `context: null` paths).
- `parseLogFacts(context: null)` skips unit/route validation by design; it exists for non-dispatch consumers (`batch-lane` gate log), not as a gate fallback.
- `inventory[]` and `units[].outputs` are declared, never disk-verified here — that verification belongs to `deliverable-obligations`.
- Old-format conversion keeps working for in-flight logs indefinitely; no expiry is planned.

## Credentials

None — `akrogon status` shows no `Missing:` entries, the design names no credentials, and the live run uses the local Claude Code login at the already-trusted consumer path (trust store read-only per `checkConsumerTrust`; absent trust is an operator action the run command prints verbatim, not a credential).

## Notes for review

- Design's `context-build.ts` and `invoke-contract.md` paths are worktree-relative to `.claude/skills/_shared/scripts/` and `.claude/workflow/orchestrator/` respectively, not the paths printed in the design (which cited them hook-relative). Confirmed live.
- `batch-lane.ts` imports `logHasResidueCoverage`; the design's "callers (B)" list does not name it, but the module it replaces (`log-coverage.ts`) is deleted, so migration is forced. It uses the `context: null` path — the gate log it reads is a skill log, and obligation verification is deliverable-obligations' scope.
- `pretool-skill.ts:285` reads `frontmatter.result` for DONE-collision. It is a frontmatter read (not body parsing), so it is outside criterion 2's body-parser sweep and is left unchanged; the reader and it agree on `result` semantics (case-insensitive).

## Implementation notes

2026-10-07, A at implement:

- N1 (refines D2): `coverage` YAML form — scalar `complete`, or `residue: [obligations…]` as a non-empty list. `units`, `inventory`, `local_plans` are optional keys that default to `[]`; a present-but-malformed value is `UnresolvedLogFacts`. `units[].findings` and `units[].outputs` default to `[]`. This keeps the mandatory fact set small (skill, outcome, coverage) while letting units-bearing dispatches carry the full record.
- N2 (refines D9): the spawned `index.ts` test opens the window in-process first (`openDeclaredOutputWindow` after `createTempProjectRoot` rebinds the spec root), writes the handoff JSON at the window's `handoff_path`, then spawns with `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` pointed at the temp root — the write-lane-reachability pattern plus one state write.
- N3 (refines D5): `skill-completion.ts` gets its context through `contextFromHandoff(handoff, skillName)` when `handoff` is parsed, else `context: null`. `validate-phase-sequence.ts` builds context per scanned handoff. `batch-lane.ts` passes `null`.
- N4 (refines D10, corrected twice): the proof worker is the fixture `test-context-probe-batch-sonnet` (pins `claude-sonnet-5-5`/`high`, matching `meta-batch-slot-6`'s pin so the effort guard admits the dispatch) dispatched through `meta-batch-slot-6`; expected child `claude-sonnet-5-5`/`high`. B's check fixed the earlier opus shortcut — criterion 7 names Sonnet 5.5. The driver writes the handoff with `outputs.log_path` carrying a `YYYY-MM-DD-` prefix per the lane rule lesson.
- N5 (refines D7): U4 also edits `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe-batch/SKILL.md` — it is the proof worker and its `## Work` log instruction is the source the proof exercises; it must point at the injected `## Log facts` like the production batch skills.
