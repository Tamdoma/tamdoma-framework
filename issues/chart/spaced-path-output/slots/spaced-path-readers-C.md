# Blind notes: spaced-path-readers (slot C)

Inspected at main ff9c9a8ea, 2026-10-21. Intake: `issues/chart/spaced-path-output/INTAKE.md` (#345, #356).

## Q1. How prepare-rendered-review gets full handoff paths from `batch-lane.ts create`

**Pick: (c) producer prints path only, one per line.** `emitHandoffs` in `.claude/skills/_shared/scripts/batch-lane.ts` drops `' ' + count`; header comment updated. Reason: no reader in the repo uses the count. Every reader either discards it (`split(' ')[0]`, `slice(0, lastIndexOf(' '))`) or uses it only as a line marker (`/\.json \d+$/` filter, replaceable by `/\.json$/`). The count is re-derivable from the handoff JSON and assignments. Path-only lines cannot be mis-split by any present or future reader, including agent sessions and shell loops that cannot import a TS parser. Cost: producer is one line, but every reader site must change filter/parse (see Q2), and recorded `create.txt` evidence loses the count column.

**Rejected:**
- (a) Text before last space: correct today (count is digits, no trailing space), one line in `prepare-rendered-review.ts:437`, precedent in `run-satellite-live-replay.ts:1535`. Rejected because it keeps the ambiguous format and relies on every future reader re-deriving the trick. Ten existing sites got it wrong, one got it right. That is the failure rate of this option.
- (b) Exported parser from batch-lane.ts: one home for the format, and `prepare-briefs.ts` already imports `main` from batch-lane, so importing is precedented and safe (`import.meta.main` guard). Rejected because it touches the same reader sites as (c) while keeping a format that still needs a parser, adds import coupling to a large module at each site, and does nothing for non-TS readers. If every reader is edited anyway, deleting the parse beats sharing it.
- (c) JSON-lines variant: also handles newline-in-path, but no reader needs the count, JSON.parse at every site is more code than path-only, agent/shell readability drops, and `prepare-rendered-review.ts` `main` itself prints bare paths newline-separated, so newline-in-path stays broken one level up regardless. Out of lock scope.

**Evidence:**
- Practitioner, 2026-10-21: producer line `join(opts.handoffDirAbs, file) + ' ' + count` and header comment `<path> <unit-count>` in `.claude/skills/_shared/scripts/batch-lane.ts`; `prepare-rendered-review.ts` `prepareRenderedReview` (`.map((line) => line.split(" ")[0])`) and `main` (prints each handoff bare, so the consumer-facing contract is already path-only).
- Practitioner, 2026-10-21: grep of `.claude/` for the count's uses found no reader consuming its value; the only other format mention in non-fixture docs is the batch-lane header comment. Prep subroutines (e.g. `rendered-review-prep.md`) describe create's inputs and handoff dir, never parsing its stdout.
- Operator, 2026-10-21: INTAKE.md #345 names the pattern itself as the suspected cause: "a space-separated stdout format whose first field is an unquoted absolute path."
- Practitioner, 2026-10-21: `repair` also prints `OPERATOR_DISPOSITION:` lines on the same stdout (batch-lane.ts `repair`), which is what the `/\.json \d+$/` filter actually separates; `/\.json$/` keeps that separation.

**Pitfalls:**
- `run-satellite-live-replay.ts:1535` is correct under the old format and breaks under path-only (`lastIndexOf(' ')` finds a space inside a spaced path). It must move to whole-line. Removed by: Q2 scope includes it explicitly, plus a closing grep for `lastIndexOf(' ')` and `\.json \d+$` on batch-lane output.
- `prepare-briefs.ts` (`write-satellite-content`) captures `batchLaneMain(['create',...])` stdout and re-prints it verbatim. It needs no edit, but whoever reads its output now gets bare paths, which is the point. Removed by: naming it in the leaf as pass-through, no change.
- Mixed-version consumers: an old reader paired with a new producer silently gets full lines where it expected `<path> <count>`; `split(' ')[0]` readers still work at non-spaced roots, `/\.json \d+$/` readers match nothing and fail loudly (zero handoffs). Removed by: factory update replaces `.claude` as one release, so old reader and new producer do not persist together in one consumer.
- `create`/`rewrite`/`repair` share `emitHandoffs`, so one producer change covers all three; a leaf that only checks `create` readers misses `repair` readers. Removed by: grep across all three verbs' callers (done in Q2 list).

**Unasked:** `.claude/skills/_shared/scripts/gate-repairs.ts` prints `WRITTEN <path> <unit-count>`, the same shape. Same leaf, or seeded separately? Not in the locks.

## Q2. Do the other `split(' ')[0]` readers under `.claude/workflow/scripts/` join?

**Pick: (b) yes, every reader moves.** Forced by Q1(c): under path-only output their `/\.json \d+$/` filters match zero lines and each driver fails with "emitted 0 handoffs". Sites found: `run-batch-lane-trace.ts` (create and repair), `record-mockup-bundle.ts`, `record-mockup-video.ts`, `record-composition-spine.ts` (two), `run-extract-worker-reads-proof.ts`, `run-lookup-tools-proof.ts`, `run-variant-count-proofs.ts`, plus `run-satellite-live-replay.ts` (lastIndexOf variant). Each edit is mechanical: filter `/\.json$/`, take the whole trimmed line. Cost: these are live/recording drivers that cannot be exercised without live sessions (see Done criteria), so their proof is grep plus typecheck, not a run.

**Rejected:**
- (a) Only `prepare-rendered-review.ts`: valid only if Q1 were (a). Under Q1(c) it leaves every workflow driver broken at any root. Also wrong on its own terms: these drivers build consumers under the framework checkout (`.temp/proof-34b/consumer`, mkdtemp roots), so a framework checkout at a spaced path breaks them today through the same split.

**Evidence:**
- Practitioner, 2026-10-21: grep for `split(' ')[0]` / `lastIndexOf(' ')` under `.claude/`; each workflow site above was read in context and confirmed parsing `batch-lane.ts create` or `repair` stdout (runBun/runBunOrFail call directly above the parse).
- Practitioner, 2026-10-21: `#345`'s "not inspected" note claimed no other non-test `split(" ")[0]` use; that holds for consumer skill scripts (only `prepare-rendered-review.ts`) but not for `.claude/workflow/scripts/`, where the eight files above parse the same output.

**Pitfalls:**
- Fixture capture scripts under `.claude/hooks/tests/fixtures/` also parse create output (`schema-spine/scripts/capture.ts` filters `/\.json \d+$/`; `client-voice-spine` and `composition-spine` capture scripts use `split(' ')[0]`). Tests replay their recordings and do not re-run them, so tests stay green either way, but the next re-recording with a fresh batch-lane breaks on the `\d+$` filter. Removed by: leaf updates the `\d+$` filter site(s) in fixture capture scripts too, or explicitly records them as known-stale; `split(' ')[0]` fixture sites keep working at their controlled non-spaced roots.
- A site that parses batch-lane output without the literal `split(' ')[0]` (regex, `words[0]`) escapes the grep. Removed by: second grep for `\.json \\d` and for `createOut`/`repairOut` consumers, which is how the list above was built.

**Unasked:** Should the leaf add a grep-style guard test that fails if `\.json \d+$` or a first-space split reappears on batch-lane stdout? Cheap in `batch-scripts.test.ts` or as a scan, but it is new enforcement surface, not in the locks.

## Q3. How `snapshotIgnoredEntries` reads ignored paths

**Pick: (b) one pure NUL-row parser in `checkout-guard-shared.ts`, used by both readers; `snapshotIgnoredEntries` spawns `git status --porcelain=v1 -z --ignored` and keeps `!!` rows.** The parser takes the stdout buffer and returns `{xy, relPath}` rows, consuming a rename/copy row's source field. Callers keep their own git args, error handling, and row classification (`readPorcelain` in `run-with-checkout-guard.ts` keeps `--untracked-files=all` and its tracked-hashing; the snapshot keeps `--ignored`, trailing-slash strip, scratch exclusions, and the `walkIgnoredDir` expansion). Reason: this bug exists because the porcelain reader was written twice and only one copy got `-z`. One parser removes that drift class, and the shared module both guards already import from is its natural home. Cost: touches the working `run-with-checkout-guard.ts` reader; its existing tests must re-pass unchanged.

**Rejected:**
- (a) Inline `-z` loop duplicated in `snapshotIgnoredEntries`: smallest diff, behavior identical to (b). Rejected because it re-creates exactly the two-parser state that produced #356; the next porcelain fix lands in one copy again.
- (c) `git ls-files --others --ignored --exclude-standard --directory -z`: rejected on measured behavior differences, not taste. In a scratch repo it (1) lists an empty ignored directory that `status --ignored` does not, so a child creating an empty ignored dir newly fails the guard; (2) lists both a collapsed dir and a file inside it; (3) from a subdirectory lists only paths under cwd and emits `./`, needing `--full-name` and still scoping to cwd, while `run-with-root-state-guard.ts` passes `process.cwd()` and relies on porcelain's repo-root-relative paths. It changes the snapshotted set in three ways to solve a quoting problem that `-z` solves with zero set change.

**Evidence:**
- Practitioner, 2026-10-21, git 2.56.0 scratch repos: non-`-z` porcelain prints `!! "a b.jpg"`, `!! "caf\303\251.jpg"`, `!! "tab\tname.jpg"`; `-z` prints the raw names NUL-separated. With a tracked file inside an ignored dir, git lists the ignored sibling individually (`!! ".temp/a b.jpg"`), reproducing #356's quoted `lstat` path; with no tracked content it collapses to `!! .temp/`, which the current code survives because `walkIgnoredDir` re-reads names from `readdirSync`.
- Practitioner, 2026-10-21: same scratch runs show porcelain paths are repo-root-relative from a subdirectory in both modes, and `-z` collapsed dirs keep the trailing slash (`!! .temp/`, `!! sub/`), so the existing `rev-parse --show-toplevel` join and slash strip stay correct. The `ls-files` deltas above are from the same runs.
- Practitioner, 2026-10-21: `readPorcelain` (`run-with-checkout-guard.ts`) already implements buffer stdout, NUL split, `field.slice(3)`, and rename-source consumption; `snapshotIgnoredEntries` (`checkout-guard-shared.ts`) is the non-`-z` copy. INTAKE.md #356 names the same pairing.
- Model-knowledge: in `-z` porcelain v1 a rename/copy row is `XY <new>\0<old>\0` with no `->`; the source field carries no XY prefix.

**Pitfalls:**
- Rename source field: full `--ignored` output also contains tracked rows; an unconsumed source field whose name starts `!! ` would be misread as an ignored row. Removed by: the shared parser consumes it, as `readPorcelain` does now.
- Reaching for `--ignored=matching` while editing: it lists every ignored file individually (node_modules-sized output) and bypasses the dir-walk exclusions' pruning shape. Removed by: keep the exact current `--ignored` arg, add only `=v1 -z`.
- Non-UTF8 filename bytes decode lossily through `.toString('utf8')`. Pre-existing in `readPorcelain`, and `-z` removes quoting for space, tab, quote, and UTF-8 names, which is the lock. Removed by: nothing in this leaf; note as a known limit shared with the sibling reader.
- Trailing empty field after the final NUL and the `slice(3)` XY assumption: both already handled by the `readPorcelain` loop the parser is extracted from. Removed by: extracting that loop rather than rewriting it.

**Unasked:** `.claude/hooks/infrastructure/git-ops.ts` and `step-baseline.ts` also run `git status --porcelain` without `-z` (over tracked/untracked path sets). Same quoting class for spaced tracked paths, outside the locks. Join, or seed separately?

## Q4. Empty-set-on-git-failure: keep or throw?

**Pick: throw, gated on being in a repo.** Run the existing `rev-parse --show-toplevel` first: if it fails, return the empty set (not a repo, sensor off, current tested contract). If it succeeds and `git status --porcelain=v1 -z --ignored` exits non-zero or fails to spawn, throw with git args, cwd, exit code, and stderr/error, in `readPorcelain`'s message shape. Reason: the silent pass is not needed for the non-repo case once the two failures are distinguished, and in-repo git failure (corrupt index, dubious-ownership refusal) currently turns both guards' ignored-entry sensor off with no signal. Cost: `run-with-root-state-guard.ts` has no try/catch around the snapshot calls, so the throw surfaces as an uncaught error there: stack printed, exit 1. Fail-closed, ugly message.

**Rejected:**
- Keep unconditional empty return: preserves all current behavior, and for the `run-with-checkout-guard.ts` caller the exposure is narrow because `readPorcelain` runs first in the same snapshot and already throws on git failure. Rejected because the `--check-scratch` caller has no sibling reader: in a real repo whose git status fails, it compares two empty sets and passes, which is a guard reporting success with its sensor broken.
- Unconditional throw (`readPorcelain` exactly): breaks the tested contract in `run-with-root-state-guard.test.ts` ("non-git cwd yields an empty snapshot and cannot fail the sensor", exit 0). `--check-scratch` in a non-git directory is a designed no-op, not an error.

**Evidence:**
- Practitioner, 2026-10-21: `checkout-guard-shared.ts` `snapshotIgnoredEntries` returns empty on `status.status !== 0` and already spawns `rev-parse --show-toplevel` (after the status call today), so the gate costs a reorder, not a new call. Its spaced toplevel path returns unquoted (verified in the Q3 scratch runs), so `.trim()` stays safe.
- Practitioner, 2026-10-21: callers are `snapshotCheckout` in `run-with-checkout-guard.ts` (throws from `readPorcelain` first; before-snapshot errors exit 1 as `[checkout-guard]`, after-snapshot errors become violations) and `--check-scratch` in `run-with-root-state-guard.ts` (no try/catch, `process.cwd()` may be a non-repo). `package.json`: `hooks:verify` runs the root-state guard without `--check-scratch` around `hooks:verify:core`, whose `hooks:selftest` runs under the checkout guard. So #356's path reaches the snapshot only through the caller that already fails closed; Q4 changes nothing for the lock, only for `--check-scratch` honesty.
- Practitioner, 2026-10-21: `run-with-checkout-guard.test.ts` already pins "a failed git read on the checkout fails the run naming the git command and its error" (non-git dir, via `readPorcelain`); `run-with-root-state-guard.test.ts` check-scratch block pins the opposite for the snapshot sensor alone.

**Pitfalls:**
- Gate conflates "git binary missing" with "not a repo": both fail `rev-parse`, both return empty. Accepted: with no git binary the checkout-guard caller still dies in `readPorcelain`, which spawns the same binary and throws on `result.error`.
- A repo where `rev-parse --show-toplevel` succeeds but status fails only on the after-snapshot: checkout guard records it as a violation, root-state guard throws uncaught after the child ran. Both exit non-zero; neither silently passes. Removed by: nothing needed beyond the throw; wrapping for a prettier `[root-state-guard]` prefix is optional leaf scope.
- Throw message must not interpolate stdout (binary, NUL-bearing). Removed by: mirror `readPorcelain`: args, cwd, exit, `result.error` message or trimmed stderr only.

**Unasked:** Should `run-with-root-state-guard.ts` wrap its two snapshot calls so the new throw prints as `[root-state-guard] ...` with the child-fact suffix like its other violations, instead of a raw stack?

## Done criteria: proof with existing tests

**Outcome 1 (full handoff paths at a spaced root).** Two existing harnesses can carry it:
- `.claude/hooks/tests/batch-scripts.test.ts` runs the real `batch-lane.ts create` in a scratch consumer from `createScratchRepo(prefix)` (`harness/scratch-repo.ts`, `mkdtempSync(join(os.tmpdir(), prefix))`). A second scratch with a spaced prefix (e.g. `'batch scripts spaced-'`) plus one create test asserting every stdout line `existsSync` and ends `.json` proves the new producer format end to end at a spaced root. Under the old format with a whole-line reader this same test fails, so it pins Q1(c) rather than any one reader.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` already calls `prepareRenderedReview()` in-process under a capture stub and asserts `outcome.handoffs` (prep cases around `rendered-review prep captures page set...`). Adding "every returned handoff path exists and equals the file under `08-review/handoffs/`" pins the reported consumer behavior. Caveat: its scratch root is one module-level `mkdtempSync(join(tmpdir(), tempRootName + '-'))` shared by all cases, so spacing it means spacing the whole fixture run. That is the widest proof but can surface unrelated latent spaced-path failures in capture/ledger code and widen the leaf; spacing only the batch-scripts scratch is the bounded version. `bun run test:audit-satellite-network` and `hooks:selftest` (batch-scripts) are the runners; `skills:typecheck` covers `prepare-rendered-review.ts`.

**Outcome 2 (ignored file named with a space).** Both guard test files already build per-test mkdtemp git repos and plant `.temp/planted`:
- `run-with-checkout-guard.test.ts` (`withCheckoutRepo`) and the check-scratch block in `run-with-root-state-guard.test.ts` (`withScratchRepo`). New cases: a pre-existing ignored `.temp/a b.jpg` with a clean child passes (guard exit 0, no ENOENT), and a child-planted spaced ignored file fails naming the spaced path. Critical setup detail, verified in scratch: with only `.temp/` in `.gitignore` and nothing tracked inside, git collapses the row to `!! .temp/` and the current code already passes via `readdirSync` walk, so that test would prove nothing. The fixture must force an individual file row, either gitignore `*.jpg` style or force-add a tracked file inside `.temp/` as the consumer in #356 evidently had. A non-ASCII or tab name rides the same case for the "other quoted byte" half of the lock.
- Q4 proof: corrupt `.git/index` in a scratch repo (rev-parse still succeeds, status fails) and assert the guard exits non-zero naming the git status args; the existing non-git check-scratch case already pins the keep-empty half. Runner: `hooks:selftest` (which also self-guards under `run-with-checkout-guard.ts`, so a broken snapshot fails the suite it runs in), plus `hooks:typecheck`.

**Can any existing runner already run at a spaced root?** No. Every relevant harness (`run-fixtures.ts`, `scratch-repo.ts`, both guard test files) uses `mkdtempSync(join(os.tmpdir(), '<prefix>-'))` with a spaceless prefix, and /tmp here has no space. The lever already exists (the prefix argument); no harness change is needed beyond passing a spaced prefix in the new tests. The workflow record/proof drivers in Q2 cannot be run in a leaf without live sessions, so their done criterion is: grep shows no `split(' ')[0]`, `lastIndexOf(' ')`, or `/\.json \d+$/` remaining on batch-lane create/repair output, and `hooks:typecheck` or the relevant tsc passes.

## Leaf split and outside calls

**Two parallel leaves.** Q1+Q2 (batch-lane producer, `prepare-rendered-review.ts`, workflow readers, batch-scripts/run-fixtures tests) and Q3+Q4 (`checkout-guard-shared.ts`, `run-with-checkout-guard.ts` parser move, guard tests) share no files, no test runners that conflict, and neither outcome depends on the other's landing. One leaf would also work but couples a consumer-skill fix to a hooks-guard refactor for no benefit.

**No live or outside call needs anything.** All proofs are local: scratch git repos, `SATELLITE_REVIEW_CAPTURE_STUB` prep cases, real `batch-lane.ts create` in a scratch consumer. No browser, no network, no consumer checkout required; the spaced-path conditions from both reports were reproduced locally under /tmp during this inspection.
