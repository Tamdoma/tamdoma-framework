# Position

Planning is settled (Option B, operator-authorized): Part 1 hardens the shared contract sentence across the ten global carrier files, and Part 2 adds a read-only `phase` verb plus two exported helpers to `issues/.scripts/lifecycle.ts`. This implementation position is about the *execution shape* of those two parts, grounded in the live module rather than the abstract spec.

The decisive grounding fact: `runCli` today exposes only `--self-test`, `--audit-bridge`, `advance`, and `transition`, and its inert message enumerates exactly those — there is no read verb of any kind (`issues/.scripts/lifecycle.ts`). That confirmed absence-of-primitive is the justification for adding `phase`: it is not a parallel path but a reshape of the module's existing parse-from-disk read pattern. Every writer in the module already re-parses `state.yaml` from disk with `fs.readFileSync` immediately before acting (`writeIssuePhase`, `transitionSeriesLeaf`), so a read verb that does the same disk re-parse is the same canonical fresh-read the engine already trusts internally (`issues/.scripts/lifecycle.ts`).

The single most important implementation judgment is **where control-root resolution lives**. The whole reason this issue exists is that a phase gate must never be computed from the inert worktree snapshot. So the read helpers must resolve the control root *internally* and read only the control-root file — making a worktree-snapshot read unrepresentable by the API, not merely discouraged. There is direct precedent: `advanceSeriesLeafForApproval` is a public helper that itself calls `resolveControlRoot(execRoot, config)` and then operates on the resolved control root (`issues/.scripts/lifecycle.ts`). The read helpers should follow that precedent rather than the `writeIssuePhase` shape, which is safe only because the `transition` branch of `runCli` pre-resolves the control root and passes it in (`issues/.scripts/lifecycle.ts`).

A second grounding fact settles a portability worry: the global skills *already* name `bun issues/.scripts/lifecycle.ts transition issue <slug> <to-phase> --message <message>` (consult-issue Attach Flow step 14). Pointing the hardened contract at `bun issues/.scripts/lifecycle.ts phase issue <slug>` therefore reuses the exact CLI entrypoint, command grammar, and repo-relative path the skills already invoke — no new convention, no new placement.

# Recommended Direction

Execute in this order, because the contract text must never name a command that does not yet exist:

**Part 2 first (engine), then Part 1 (carriers).**

### Engine (`issues/.scripts/lifecycle.ts`)

1. Two exported read-only helpers that resolve the control root internally:

   ```ts
   export interface IssuePhaseRead { target: 'issue'; slug: string; phase: IssuePhase; stateFilePath: string; }
   export interface SeriesLeafPhaseRead { target: 'series'; series: string; leaf: string; phase: IssuePhase; stateFilePath: string; }

   export function readIssuePhase(execRoot: string, slug: string): IssuePhaseRead {
     const config = readConfig(execRoot);
     const controlRoot = resolveControlRoot(execRoot, config);
     const controlConfig = readConfig(controlRoot);
     const stateFilePath = path.join(controlRoot, normalizeRepoPath(issueDir(controlConfig, slug)), 'state.yaml');
     const stateFileRepoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
     const state = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
     return { target: 'issue', slug: state.slug, phase: state.phase, stateFilePath: stateFileRepoPath };
   }

   export function readSeriesLeafPhase(execRoot: string, series: string, leaf: string): SeriesLeafPhaseRead {
     const config = readConfig(execRoot);
     const controlRoot = resolveControlRoot(execRoot, config);
     const controlConfig = readConfig(controlRoot);
     const stateFilePath = path.join(controlRoot, normalizeRepoPath(seriesDir(controlConfig, series)), 'state.yaml');
     const stateFileRepoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
     const seriesState = parseSeriesState(fs.readFileSync(stateFilePath, 'utf8'), stateFileRepoPath);
     const leafState = seriesState.leaves[leaf];
     if (leafState === undefined) throw new Error(`Expected ${series}:${leaf} in ${stateFileRepoPath}`);
     return { target: 'series', series: seriesState.series, leaf, phase: leafState.phase, stateFilePath: stateFileRepoPath };
   }
   ```

   These reuse `readConfig`, `resolveControlRoot`, `issueDir`/`seriesDir`, `normalizeRepoPath`, `parseIssueState`/`parseSeriesState`, and mirror `transitionSeriesLeaf`'s missing-leaf error verbatim (`Expected ${series}:${leaf} in ...`) — no new path-resolution or parser code (`issues/.scripts/lifecycle.ts`).

2. A `phase` branch in `runCli`, modeled on the `transition` branch's arg-validation and Usage-error style, emitting one fixed-shape JSON object via the existing `log` parameter:

   ```ts
   if (args[0] === 'phase') {
     const [, target] = args;
     if (target === 'issue') {
       const [, , slug] = args;
       if (slug === undefined) throw new Error('Usage: lifecycle.ts phase issue <slug>');
       log(JSON.stringify(readIssuePhase(execRoot, slug)));
       return;
     }
     if (target === 'series') {
       const [, , series, leaf] = args;
       if (series === undefined || leaf === undefined) throw new Error('Usage: lifecycle.ts phase series <series> <leaf>');
       log(JSON.stringify(readSeriesLeafPhase(execRoot, series, leaf)));
       return;
     }
     throw new Error('Usage: lifecycle.ts phase issue <slug> OR lifecycle.ts phase series <series> <leaf>');
   }
   ```

   The branch passes the raw `execRoot` to the helpers (which resolve the control root themselves) — a deliberate asymmetry from the `transition` branch, which pre-resolves. The asymmetry is correct: a read whose sole purpose is to defeat stale snapshots must be control-root-safe by construction, not by caller cooperation (`issues/.scripts/lifecycle.ts`).

3. Update the inert usage message (currently `...run with --self-test, --audit-bridge, transition, or advance...`) to include `phase` (`issues/.scripts/lifecycle.ts`).

4. Extend `runSelfTest` with the three settled cases plus negative checks, reusing the existing fixture harness (`createFixtureRepo`, the `git worktree add` pattern, and `runCli(args, root, captureLog)`):
   - **Standalone read:** `createIssueState(fixture.root, 'phase-read', fixture.created)` then assert `readIssuePhase(fixture.root, 'phase-read')` returns `{ target: 'issue', slug: 'phase-read', phase: 'P-draft', stateFilePath: 'issues/open/phase-read/state.yaml' }`.
   - **Series leaf read:** `readSeriesLeafPhase(fixture.root, 'series', 'folder')` returns `phase: 'P-draft'` with `target: 'series'` (the `folder` leaf is seeded P-draft).
   - **Control-root-vs-stale-worktree (the crux):** reuse the `transitionFixture` pattern — `git worktree add` a managed worktree, transition the control-root issue so it differs from the worktree's snapshot, then from the *worktree* root assert that **both** `readIssuePhase(worktreeRoot, slug)` **and** `runCli(['phase', 'issue', slug], worktreeRoot, capture)` return the control-root phase, not the stale worktree value. This test fails unless control-root resolution lives inside the helper, so it locks the design.
   - **Negative:** `runCli(['phase', 'issue'], root)` throws the Usage error; `readSeriesLeafPhase(fixture.root, 'series', 'missing')` throws `Expected series:missing in ...`.

5. Verify: `bun run hooks:typecheck` clean and `bun issues/.scripts/lifecycle.ts --self-test` green (per project CLAUDE.md; edit `.ts` only).

### Carriers (the ten global skill files)

6. Re-grep the *exact* current sentence in all ten carriers before any edit; do not trust the planning Scope table's byte-identity claim blindly. A single find-string silently skips any carrier whose wording drifted.
7. Apply the locked replacement sentence as one verbatim string per file. The sentence carries no leading whitespace, so explain-issue's indented step-2 list continuation is preserved (the match is the sentence text, not its indentation). The replacement must not introduce a leading newline.
8. Verify the replacement reads correctly both as a standalone paragraph (consult-issue, check-issue, implement-issue, merge-issue) and as explain-issue's indented step-2 continuation.

### Verification

9. Per-skill `.claude` vs `.codex` diff → only role-swap differences; the contract sentence itself byte-identical across both mirrors.
10. Completeness re-grep: the new distinctive phrase appears in exactly the ten carriers and nowhere new; the old fragile wording (`re-read the control-root ... as untrusted until that fresh read completes`) is gone everywhere.
11. Sanity-run the named command from a real checkout (`bun issues/.scripts/lifecycle.ts phase issue stale-state-read`) and confirm the JSON reports `I-draft` and the control-root `stateFilePath`.

# Risks

- **Carrier byte-identity drift** — a slightly different sentence in one carrier defeats a single find-string and leaves a stale carrier behind. Mitigation: step 6 re-grep; if drift is found, still apply the *identical* replacement so all ten converge.
- **explain-issue indented placement** — replacement must preserve the list flow and leading indentation; no leading newline in the replace string.
- **`resolveControlRoot` strictness** — it throws unless exactly one non-managed worktree exists (`Expected exactly one lifecycle control root`). The read verb inherits this from `transition`; it is the same failure mode the write path already accepts, and the contract's absolute-path shell-read fallback covers environments where the command cannot run (`issues/.scripts/lifecycle.ts`).
- **Self-test git dependency** — the worktree case shells out to `git worktree add`, exactly like the existing `transitionFixture`/`publicApprovalFixture` cases, so it adds no new infrastructure.
- **Scope creep** — keep the verb strictly read-only: no mutation, no checkpoint commit, no `git show HEAD:` read, no worktree-snapshot read, fixed JSON shape, no output flags or multi-mode behavior.
- **Sequencing** — editing the carriers before the verb is merged would name a non-existent command; Part 2 must land and self-test green before Part 1.
- **Global-file rollout** — the ten carriers live outside the repo working tree; edits take effect immediately for future invocations and are not gated by a repo commit. Completion is recorded in this issue's lifecycle state, not in the global files.

# Simpler Alternative

Within Option B, the simpler symmetry is to resolve the control root in the `runCli` `phase` branch (exactly like `transition`) and pass `(controlRoot, controlConfig, slug)` to thinner helpers. I do not recommend it: the helper would then be safe only by caller cooperation, and a direct caller passing a worktree root would silently read the inert snapshot — reintroducing, in code, the exact hazard this issue removes from prose. The marginal cost of resolving inside the helper is one `resolveControlRoot` call, identical to what `transition` and `advanceSeriesLeafForApproval` already pay (`issues/.scripts/lifecycle.ts`). I keep the two exported helpers as planning settled; the only open shape choice is control-root resolution placement, and the safe-by-construction placement wins for this issue specifically.

Option A (contract-only) is not a live alternative — the operator authorized B — and is retained in the plan only as the documented strict-minimal fallback wording.

# Checklist

### Workstream E — Engine verb (`issues/.scripts/lifecycle.ts`)
- [ ] Add `IssuePhaseRead` / `SeriesLeafPhaseRead` interfaces.
- [ ] Add `readIssuePhase(execRoot, slug)` resolving control root internally via `resolveControlRoot`, reading the control-root `state.yaml` with `fs.readFileSync`, parsing with `parseIssueState`.
- [ ] Add `readSeriesLeafPhase(execRoot, series, leaf)` parsing with `parseSeriesState`, throwing the existing missing-leaf error shape on an unknown leaf.
- [ ] Return repo-relative normalized `stateFilePath` (`normalizeRepoPath(path.relative(controlRoot, ...))`), consistent with the module's error/parser path form — not an absolute path.
- [ ] Add the `phase issue <slug>` / `phase series <series> <leaf>` `runCli` branch with `transition`-style Usage errors, emitting one `JSON.stringify` object via `log`.
- [ ] Update the inert usage message to list `phase`.

### Workstream E-test — Self-test
- [ ] Standalone issue read assertion (fresh `createIssueState`, full object-shape assert).
- [ ] Series leaf read assertion (`folder` leaf, P-draft).
- [ ] Control-root-vs-stale-worktree assertion invoked from the worktree root, via both the helper and `runCli`, proving the control-root value is returned.
- [ ] Negative: missing-slug Usage throw; missing-leaf throw.
- [ ] `bun run hooks:typecheck` clean; `bun issues/.scripts/lifecycle.ts --self-test` green.

### Workstream W — Carrier sentence (ten global files)
- [ ] Re-grep the exact current sentence in all ten carriers; record any drift.
- [ ] Apply the locked replacement verbatim per file (no leading newline; indentation preserved for explain-issue).
- [ ] Confirm standalone-paragraph and indented-list-continuation rendering.

### Workstream V — Verification
- [ ] Per-skill `.claude` vs `.codex` diff → only role-swap differences; contract sentence byte-identical.
- [ ] Completeness re-grep: new phrase in exactly ten carriers, nowhere new; old wording gone everywhere.
- [ ] Live `bun issues/.scripts/lifecycle.ts phase issue stale-state-read` returns JSON with the control-root phase and `stateFilePath`.

### Preservation constraints
- [ ] State machine, `transition`/`advance` behavior, and `state.yaml` schema unchanged.
- [ ] `## Issue Root State` heading (four skills) and explain-issue `## Investigation Workflow` step-2 list structure intact.
- [ ] `stale-state-read` contract concept and `.claude`/`.codex` mirror discipline preserved.

## Rebuttal Addendum

Codex's independent implementation position and mine converge almost completely: engine first (`phase` verb plus helpers) then carriers; two exported helpers `readIssuePhase`/`readSeriesLeafPhase`; reuse of `resolveControlRoot`/`readConfig`/`issueDir`/`seriesDir`/`parseIssueState`/`parseSeriesState`; one `phase` verb, read-only (no `writeIssuePhase`/`transitionSeriesLeaf`/`writeYaml`/`commitCheckpoint`), emitting one fixed-shape JSON object via `log`; an updated inert usage message; three self-test cases including a control-root-vs-stale-worktree case; and identical carrier verification (gone-everywhere re-grep, exactly-ten new-phrase, `.claude`/`.codex` parity diff, explain-issue indentation preserved). I retract no part of my independent position. (issues/open/stale-state-read/implementation/codex.md)

Three points where the rebuttal sharpens rather than disputes:

**1. Codex's scaffold-drift catch is correct and is a concrete synthesis action.** Codex flags that `implementation/plan.md` Workstream 2 still reads "`status`/`phase` branch" and "a small exported read helper" (singular), and that the stricter planning decision — `phase` only, two helpers — must win (issues/open/stale-state-read/implementation/plan.md). I agree without reservation; my independent position already specified `phase`-only and the two-helper split but did not call out the stale scaffold wording. The synthesis that rewrites `implementation/plan.md` should delete the `status` alias and the singular "exported read helper" phrasing so the execution brief cannot authorize a command the planning decision excluded.

**2. We reach the same code on control-root resolution, but for different stated reasons, and the stronger reason drives the self-test.** Codex places resolution inside the helpers and lists "second control-root resolution path" as a *DRY* risk — reuse `resolveControlRoot`, do not recompute paths by hand (issues/.scripts/lifecycle.ts). That is true but not the load-bearing reason. The load-bearing reason is safe-by-construction: the verb exists specifically to defeat stale snapshots, so the API must make a worktree-snapshot read *unrepresentable*, not merely non-duplicative. That framing forces a consequence Codex's DRY framing does not: the `runCli` `phase` branch must pass the *raw* `execRoot` to the helpers (deliberately unlike the `transition` branch, which pre-resolves the control root and passes it in), and the stale-worktree self-test must invoke the read *from the worktree root via both the helper and `runCli`* (issues/.scripts/lifecycle.ts). Codex's self-test case 3 ("a command invoked from the worktree reads the control-root phase") does exercise the `runCli`-from-worktree path, so we converge on the lock; I am making explicit why that exact case is the one that pins the design.

**3. One genuinely open sub-decision both passes left unpinned: the `stateFilePath` form.** Planning fixed the JSON's *fields* (target, identity, phase, stateFilePath) but not the path form (issues/open/stale-state-read/planning/plan.md). My independent position locked repo-relative normalized (`normalizeRepoPath(path.relative(controlRoot, ...))`) for consistency with the module's parser/error path form (issues/.scripts/lifecycle.ts); Codex's position names `stateFilePath` but leaves the form unspecified (issues/open/stale-state-read/implementation/codex.md). This is the one place the two positions are not already identical, and it touches the "self-evidencing / traceable from the contract text alone" acceptance criterion: a repo-relative path is byte-identical whether read from the control root or a worktree, so the *string alone* does not evidence which physical checkout was parsed. I still recommend repo-relative, because (a) it matches every other path the module emits, and (b) self-evidencing is satisfied by construction — the helper provably reads only the resolved control root, and the stale-worktree self-test proves it — rather than by the emitted string. But if synthesis weights human-traceability-from-the-JSON-alone above module-path consistency, an absolute control-root path is the defensible alternative. Recommend synthesis pick repo-relative and record the rationale so the choice is not made silently in code.

Two additive refinements Codex's checklist omits, both non-conflicting: keep the negative self-tests (missing-slug Usage throw; missing-leaf throw), and reuse `transitionSeriesLeaf`'s existing missing-leaf error string `Expected ${series}:${leaf} in ${stateFileRepoPath}` rather than inventing a new one (issues/.scripts/lifecycle.ts).

No fork here requires operator escalation. The lane (Option B), order (engine first), helper shape, verb, and verification are settled across both positions; the only open item is the `stateFilePath` form, which synthesis can resolve on evidence.

## Addendum Log

- 2026-06-14 — Independent Claude implementation position written from `implementation/plan.md` and inherited `planning/plan.md` plus a full read of live `issues/.scripts/lifecycle.ts`, without reading `implementation/codex.md`. Live corroboration of the stale-state-read failure class this turn: the turn-start cache-bypassing read reported `P-synth`, but the lifecycle engine's in-process `fs.readFileSync` reported the true control-root phase `I-draft` (already advanced and committed at `e1af1db2`); reconciled against git history before proceeding. No lifecycle state transition performed (issue already at `I-draft`).
- 2026-06-14 — Claude implementation rebuttal addendum written against Codex's independent implementation position (Codex's rebuttal addendum left unread — it is still pending). Control-root phase re-confirmed `I-draft` via a fresh cache-bypassing read this turn. High convergence; affirmed Codex's scaffold-drift catch (`status`→`phase`, singular→two helpers), sharpened control-root resolution to safe-by-construction (raw `execRoot` into the helpers; from-worktree self-test as the lock), and surfaced the one open sub-decision (`stateFilePath` repo-relative vs absolute) for synthesis. No state transition (issue stays `I-draft` until Codex's rebuttal addendum lands).
