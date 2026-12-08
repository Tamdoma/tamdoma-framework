# Plan: scripted-class-cut

Slot A, plan.synthesis, 2026-12-04. Serial-solo leaf: every wave holds one unit, so A implements this plan itself with no workers.

Standing design: `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md`. Deletion follows its lines verbatim: a false or outdated expectation goes with its reason; the batch is judged as a batch; verdicts are the model's choice, recorded with reason code and evidence in `implementation/report.md`, read by the reviewing seat. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded).

## Decisions

- D1 — Deletion authority: the classifier rerun on the leaf head decides membership. Rerun exactly as the design states, reading the scripts from the registered root with outputs under `$TMPDIR`: `S=/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/split-B-scripts; python3 $S/table.py "$PWD" > $TMPDIR/scc/table.json; python3 $S/classes.py $TMPDIR/scc/table.json --accept-d > $TMPDIR/scc/classes.json` (uses the slot scripts' own exclusion of `package.json` and `selftest-timings.json` hits; read-only). Delete an approved file only when the rerun still lists it in its approved class. On the baseline head a68771f027 all 35 approved files still match (recorded below, plan-time run); the rerun at implementation time is authoritative. A listed file no longer matching stays and is reported as a retained exception with the reason (brief criterion 1).
- D2 — Never delete the four rerun members outside the approved set: `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`, `.claude/skills/test-audit-live-site/test/analysis-instructions.test.ts` (P1), `.claude/skills/_shared/scripts/retirement-retry.test.ts`, `.claude/workflow/scripts/check-residue-acceptance.test.ts` (P3). Membership alone is no authority; only the operator-approved list is.
- D3 — Script-line cuts: delete the `test:residue-close-docs` script (its command names only the deleted file) and remove `test:residue-close-docs` from `framework:verify:rest-d`. Every other line stays: `hooks:selftest`, `test:sb-bootstrap-image-slots`, `test:variant-plan`, `test:emdash-kit`, `test:render-satellite`, `test:technical-page-inventory`, `test:satellite-content` run whole directories other files still live in, and design exclusion "no script line another file still needs" binds. No P2 or P3 file has any script line (P2/P3 predicates).
- D4 — Fixture rule: for each deleted test file, read the paths it reads and `git grep` each for other readers (whole-repo, every extension, `.md` included). Delete only files no surviving file reads; empty directories go with them. Already established at plan time: `halt-missing-page-map` is read only by the two deleted render-paragraph-coverage tests (delete it; the other 27 `kit/fixtures/` dirs belong to `run-coverage.ts`/`verify-fixtures.ts` and stay); `context-acceptance/combined-child.jsonl`, `new-site-complete.md`, `new-site-in-progress.md`, `test-context-probe/` (7 files incl. subroutines), `test-context-probe-batch/`, `test-context-probe-batch-sonnet/` have no surviving reader (delete); `context-acceptance/combined-parent.jsonl` (read by kept `lost-receipt-replay.test.ts`) and `scratch-hook.ts` (read by product `run-context-acceptance.ts`) stay. Product code referenced by deleted tests (`lib/homepage-lookalike`, `pool-smell.ts`, `check-context-acceptance.ts`, `pool-paths`, schema-plan `index.js`) is never in scope.
- D5 — Deletion is one mechanical batch executed in one pass: classify-rerun → per-file audit notes → deletions → `package.json` edit → `git diff` record → proofs → one commit. The standing design's batch judgment applies; the whole leaf is one atomic deletion, so splitting it across workers adds coordination without parallelism value.
- D6 — Ledger: `implementation/report.md` holds one ledger per class (P1, P2, P3): the failure the class could catch, what still catches it, and the accepted gap. Design ledger note: for `.claude/hooks/tests/blueprint-team-record.test.ts` the catcher is the run-time halt `MISSING_BUSINESS_DATA: team`. Other entries are written from the audit: kept end-to-end spines and typecheck cover import/behavior failures of the pinned sources; wording-and-shape drift of instruction text is the accepted gap, explicitly accepted by the operator's approval (split 3a, signposts 4a) — deterministic tests judging wording go.
- D7 — Commit shape: one commit carrying every deletion and the `package.json` edit, whose final trailer block holds one `Test-Change: <exact repo path> <citation of split 3a class approval>` line per deleted test file and per deleted fixture file inside a `fixture`/`fixtures`/`test`/`tests` path segment (akrogon `test-files.ts` classification; deleted fixture paths count as deleted test files under the gate). If the trailer block proves unwieldy, a follow-up empty commit may carry trailers instead (akrogon phase.ts accepts trailers on empty commits over the leaf range). The two-line citation cites the approval: `operator approval 2026-12-04 split 3a` plus the file's class.
- D8 — Grep proof scope: for every deleted file (tests, runners, fixtures), grep `git grep -n -F <basename-with-final-extension-stripped> -- '*.ts' '*.js' '*.mjs' package.json 'tsconfig*.json' ':(exclude)issues/**'` on the leaf head. Hits inside the deleted set itself never appear (files are gone). The brief excludes recordings and `selftest-timings.json` from counting, so the loop adds the pathspec exclusions `':(exclude)**/recordings/**'` and `':(exclude)**/selftest-timings.json'`; transcript jsonl fixtures are `.jsonl`, outside the extension set already. Any remaining hit is a surviving reference to repair by editing that referencing file — except a surviving test file hit means the reference must be resolved without editing that test (criterion 1: no other test file is edited; if editing is unavoidable the deletion halts and the file is retained as an exception with the reason).
- D9 — No new test is written. Every done-criterion is proven by records of direct command invocations (classifier output, `git diff`, `git grep` loops, `git log` trailers) plus the existing `bun run hooks:typecheck` command. Signposts 3a locks proofs as records, not new permanent tests, and the design repeats it for this leaf; each proof command is a runner existing at AKROGON_BASE (`git`, `bun run hooks:typecheck`, the read-only classifier) or one direct invocation, so no criterion needs new proof machinery.
- D10 — Model-choice reading: criterion 2's ledger content is a model choice recorded in the implementation report; the reviewing seat reads it with no case. Its function check is the report record itself (exists, one ledger per class, no blank reason), read, not tested.
- D11 — No doc is affected. References in `learnings/` (LESSONS.md line and `history/*.md` mentions of `teardown-timeout` etc.) are history describing what happened, not product documentation, and nothing under `docs/`, `README.md` or `CLAUDE.md` names a deleted file (checked at plan time; re-verified by the D8 grep proof, which would surface a `tsconfig` or script reference). Doc files (`.md`) are outside the brief's grep scope and the grep proof is not extended for them.

Open design questions: the design contains no `Open for the plan:` questions. Exclusions honored verbatim: runner double runs are `hook-lane-test-audit` verdicts (not this leaf); no script line another file still needs; nothing written under `issues/`.

## Read-first paths

1. `issues/chart/lean-tests/slots/split-B-scripts/classes.py` and `table.py` — the classifier; know exactly what P1/P2/P3 mean before deleting.
2. `issues/chart/lean-tests/slots/split-rebuttal-B.md` part 2 — predicates, counts, samples as approved (the citation anchor for trailers and the report).
3. `issues/chart/lean-tests/forks/split.md` — split 3a approval record.
4. The 35 approved files themselves — read each before deleting it; the audit notes feed the ledger.
5. `package.json` scripts `test:residue-close-docs`, `framework:verify:rest-d`, `hooks:selftest`, and the directory runners of D3.
6. `.claude/hooks/tests/fixtures/context-acceptance/` and `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-missing-page-map/` — the fixture audit surface.
7. `/home/ivan/Work/infra/akrogon/src/test-files.ts` and `phase.ts` `requireTestChangeCitations` — the trailer gate's exact file classification.
8. `learnings/LESSONS.md` — read; no lesson blocks this leaf (the teardown-timeout lesson line names a deleted test but is history, untouched per D11).

## Needed interfaces

- Registered-root classifier scripts at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/split-B-scripts/` (read-only; outputs under `$TMPDIR`).
- `akrogon run-check --name <label> -- <cmd>` for every recorded proof command.
- No credentials, no paid launches, no live services. `akrogon status scripted-class-cut` shows no `Missing:` lines; the declared GOOGLE_OAUTH names are not inputs this leaf consumes.

## File/criterion checklist — waves

### Wave 1, unit U1 (serial-solo, A implements)

Owns: the 35 approved files, `package.json` (two line edits), `issues/` untouched, deleted fixtures per D4, the commit, `implementation/report.md` ledgers and evidence. No shared test resource, no dependency.

1. Rerun the classifier on the leaf head per D1 through `akrogon run-check --name classify-predelete -- python3 ...` (two commands, chained exactly as D1 states). Record output. Any approved file absent from its class list becomes a retained exception; implement the rest. Expected: all 35 present (plan-time baseline proves it; if the head moved, trust the rerun).
2. Audit: for each deletion candidate read the file, extract fixture paths it reads, `git grep` each fixture path repo-wide for other readers. Produce the deletion list: 35 approved files + exclusive fixtures (plan-time audit already resolves the `context-acceptance` and `halt-missing-page-map` cases; verify the rest, mainly P1 skill tests reading doc files beside them — those doc files are product, not fixtures). Write per-file one-line audit notes to feed the ledgers.
3. Delete with `git rm`: approved files, exclusive fixtures; edit `package.json` (D3). No other test file is edited; if D8's resolution ever requires one, retain the triggering file instead and list it.
4. Record before commit: `git diff --cached --name-status` and `--stat` through `akrogon run-check --name deletion-diff`.
5. Proofs (each once, through `akrogon run-check`):
   - `bun run hooks:typecheck` (exempt runner; still cite its output) — criterion 3a.
   - The D8 grep loop for all deleted basenames — criterion 3b. Write it as one shell loop over the deleted basenames list, exit nonzero on any hit outside the exclusions.
   - A second classifier rerun post-deletion (`classify-postdelete`) — the after-state for criterion 1: no approved file still matches its class because the files no longer exist; the four non-approved members still present and untouched.
6. Write `implementation/report.md`: the three ledgers (D6), retained exceptions with reasons, the deletion-run record (diff stat + classify runs), per-criterion evidence citing the `check <label>: <exit> <path>` lines, what stays unproven (the accepted wording-drift gap; ledger quality is read by B).
7. Commit per D7. Then verify trailers: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <base>..HEAD` covers every deleted `testFile`-classified path exactly (criterion 4). If any missing, add the empty trailer commit akrogon's rule allows, before finishing.

## Done-criterion proofs

### Criterion 1 — approved files gone, exclusive lines and fixtures gone, nothing else touched

- Observation: the leaf diff boundary `git diff <base>...HEAD` — before state: 35 approved files, `test:residue-close-docs` script and chain entry, exclusive fixtures present; after: absent, nothing else removed, no other test file edited. The real boundary is the deletion commit itself. Product failure it catches: deleting beyond the approved set or stranding a script line.
- Commands: `deletion-diff` record (step 4), `classify-predelete`/`classify-postdelete` records (step 5). Report maps the diff name-status against the approved list + exclusive fixtures + the two `package.json` line edits.
- Size: seconds. Rerun trigger: any rebase or new commit on the leaf.
- Condition trace (plan-time): criterion 1's conditions are "still matches its class predicate" (freshness) and "no other test file deleted or edited". Freshness is procedural — classify-then-delete on one head in one pass; no retained code path encodes it, so no test case can hold it, and a temporary-edit red case is meaningless for a deletion with no product behavior: the proof is the two recorded runs read by B. The "no other test file" condition is proven by the deletion-diff record itself: the diff is the exact set of changes; a violation would be a line in it. A count over cases where the condition holds is never claimed.

### Criterion 2 — one ledger per class in the report

- Model-choice record (D10): read by the reviewing seat in `implementation/report.md`. Function only: report exists, one ledger per class, each entry non-blank. No test, no case, no count. What stays unproven: whether the ledger's judgment of catchers and gaps is right — that is B's read.
- Size: seconds to read. Rerun trigger: report edits.

### Criterion 3 — no surviving reference; typecheck passes

- `bun run hooks:typecheck` on the leaf head, exit 0 (baseline verified green at plan time on a68771f027: `tsc --noEmit -p tsconfig.hooks.json` exit 0). Product failure it catches: a dangling import in the typechecked trees (hooks, workflow, scoreboard). Limit (from readiness proofs): skills test trees are excluded from tsconfigs, so the grep half is the load-bearing proof there.
- D8 grep loop, exit 0. Product failure it catches: a surviving textual reference — script lines, import strings, tsconfig pins — in exactly the brief's extension scope. Catches what typecheck cannot (`.mjs` runners, `package.json`, skills tests).
- Size: seconds (typecheck about 30 s). Rerun trigger: any edit after the deletion commit.
- Condition trace: "outside the deleted set" is enforced by construction (deleted files cannot grep-hit themselves); "outside `issues/`" by the pathspec exclusion. No case is possible beyond running the command on the real head — a planted surviving reference would be caught and then removed, which is exactly the implement loop, not a permanent test.

### Criterion 4 — one Test-Change line per deleted test file citing the class approval

- Observation: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <base>..HEAD` output, matched path-for-path against the deleted set's `testFile`-classified members (akrogon test-files.ts: segment in `test/tests/fixtures/...` or `*.test.*` basename — covers all 31 `.test.` files and every deleted fixture path; excludes the four `run-*-proof.ts` runners). Product failure it catches: akrogon's merge-side citation refusal, and a missing citation of the approval.
- Size: seconds. Rerun trigger: new commits on the leaf.
- Condition trace: exact-path match is the condition akrogon enforces mechanically at merge (`requireTestChangeCitations`); the proof command uses the identical extraction, so a miss cannot pass here and survive there. Citation content (class approval) is written per D7 and read by B.

## Blockers

None. No `Missing:` inputs, no operator-only step, no paid or live operation anywhere in the leaf.

## Implementation notes

- 2026-12-04 (implement, refines D4): the D4 fixture audit as planned predicted `halt-missing-page-map` and the `test-context-probe*` skill folders as exclusive fixtures. The implement-time audit corrected both: `render-paragraph-coverage/scripts/verify-fixtures.ts` collects every directory under `kit/fixtures/` by `readdirSync`, so `halt-missing-page-map` is a live fixture of the surviving harness and stays; `lib/context-acceptance-consumer.ts` copies the `test-context-probe*` folders by runtime path composition (`path.join(FIXTURE_ROOT, skill)`), so they are read by surviving product code and stay. The exclusive fixture set is exactly the three context-acceptance files the deleted test alone reads: `combined-child.jsonl`, `new-site-complete.md`, `new-site-in-progress.md`. `combined-parent.jsonl` (read by kept `lost-receipt-replay.test.ts`) and `scratch-hook.ts` (read by product `run-context-acceptance.ts` and the consumer library) stay, as planned.
- 2026-12-04 (implement): criterion 3's grep proof caught one surviving reference the design did not name: a comment in kept runner `.claude/workflow/scripts/run-docs-identity-proof.ts` mentioning `run-lookup-tools-proof`. Repaired by rewording the comment without the deleted file's name; the file is a kept P2-held runner, not a test file, so criterion 1's edit ban does not apply.
