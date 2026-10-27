# Independent territory map B

Inspected 2026-10-27. Repository paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`. This is a map, not an implementation. Behavioral reproduction results in the intake remain reported evidence. I ran version/help commands and read sources, but did not run tests or create probe fixtures.

## Findings

- **F1: The reported leak is visible in the source.** `launch-sequence.test.ts` replaces `Bun.spawn`, `Bun.sleep`, and `globalThis.fetch` at `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:953`, `:970`, and `:971`. Its `afterEach` at `:37` resets repository state, environment, and scratch roots, but does not restore those functions. The throwing fetch at `:976` can therefore survive the test. The downstream poller catches fetch errors and retries against a 180-second deadline at `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts:29` and `:61`, explaining how a leaked stub can look like slow server startup. This supports the mechanism, but does not independently establish the cause of every reported failure.
- **F2: The live inventory differs from the intake estimates.** Reading every entry of `package.json`'s `scripts` object found 65 script bodies containing literal `bun test`: six contain explicit `--isolate`, one more isolates through `--parallel=4`, and 58 contain neither. Examples include the wrapped selftest at `package.json:8`, a preparatory command followed by tests at `:31`, tests followed by another command at `:37`, single-file tests at `:86`, and directory tests at `:61`. `test:render-satellite` at `:210` is already isolated because parallel execution implies it. Count scripts and invocations separately if a future body contains multiple test commands.
- **F3: Isolation is a runtime boundary, not an afterEach cleanup list.** PATH Bun's `bun test --help` on 2026-10-27 reports version 1.4.4 and says `--isolate` gives every file a fresh global, `--parallel` implies isolation, and `--no-isolate` allows worker state reuse. The earlier lesson already records a different leak through module state, not fetch: `learnings/LESSONS.md`, sole `Lessons` section, entry dated 2026-09-26 beginning “file-scoped”; history `learnings/history/2026-09-26-bun-test-shared-process-ordering.md`, sections `Case`, `Evidence`, and `Learning`. Restoring three functions in one file cannot address that whole class.
- **F4: There are two relevant Bun binaries.** PATH `bun --revision` returned `1.4.4+38afee6c8`. `node_modules/.bin/bun --revision` returned `1.4.3-canary.1+620b50f6a`. The manifest pins package version `1.4.2-canary.20261008.1` at `package.json:274`, and the installed package includes revision suffix `+620b50f` at `node_modules/bun/package.json:4`. The existing pin verifier compares that package version and revision prefix at `.claude/hooks/scripts/verify-bun-pin.ts:50` and `:64`. Both binaries advertise the needed isolation flags in their help. These version labels alone do not establish a broken installation or justify changing the pin.

## Material forks

### D1: Where to establish isolation

**Options:** add CLI isolation to package test invocations, try a bunfig default, introduce a test launcher, or repair individual stub restorations.

**Recommendation:** use the CLI boundary already present in `package.json`. Preserve each invocation's paths, timeout, wrapper, ignore patterns, sequencing, and existing worker count. The current bunfig only supplies a preload (`bunfig.toml:1`). The intake's `Reproduction` section reports that `[test] isolate = true` was ineffective. The official [bunfig reference](https://bun.com/docs/runtime/bunfig), checked 2026-10-27, documents no isolation setting. A launcher adds another execution surface where the scripts already expose Bun directly (`package.json:19`, `:31`, `:61`). Per-file cleanup leaves other globals and module caches exposed, as F1 and the lesson in F3 show.

**Lifetime consequence:** a config key that Bun ignores could give false confidence. A launcher would also require preserving the special checkout guard at `package.json:8`. Individual restorations would depend on every future test author remembering every mutation. No separate cleanup refactor is needed to achieve this intake's package-script outcome.

### D2: Which scripts and which isolation spellings

**Options:** change only the emdash suite, change only commands selecting several files today, or cover every package-script test invocation. Separately, require literal `--isolate` everywhere or accept effective isolation through `--parallel`.

**Recommendation:** cover all package-script invocations and judge effective isolation. Single-file invocations already exist (`package.json:86`, `:215`), and multi-file invocations already exist beside them (`:214`, `:216`). Giving both the same policy avoids needing file-discovery logic or exceptions when their arguments change. Leave the already isolated render command at `:210` valid. Adding an explicit flag there is harmless but not necessary to fix its behavior.

**Lifetime consequence:** a directory-only rule needs to keep reconstructing Bun's discovery behavior. An exact-text rule can reject working `--parallel` commands. An acceptance rule must also account for `--no-isolate`, which both installed binaries document as disabling worker isolation. Keep flags attached to their own invocation, not to the script body as a whole.

### D3: How to stop recurrence

**Options:** a one-time manifest edit, a regression assertion in the existing alias tests, or a check inside `contracts:verify`.

**Recommendation:** decide explicitly whether the cheap verifier must report this defect. If yes, extend the existing verifier rather than add another package command. It already reads package scripts at `.claude/workflow/scripts/contracts-verify.ts:1030`, and `contracts:verify` already belongs to `framework:verify:cheap` at `package.json:177`. Scan the entire scripts object. `reachableScriptNames` at verifier `:1006` answers reachability from one root, whereas the intake's `Scope` covers package scripts generally. For example, `test:emdash-conversion` exists at `package.json:61` but is not named in the inspected framework lane definitions at `:177` through `:182` and `:221`.

An assertion in `.claude/hooks/tests/verify-aliases.test.ts` is a smaller alternative if detection during hooks:selftest is sufficient. That file already reads the live manifest at `:33` and checks script relationships at `:302`. Do not implement both production checks for the same invariant.

**Lifetime consequence:** a verifier finding must reach its exit status and visible diagnostic. Existing integration points include `ContractsReport` at verifier `:56`, `toExitCode` at `:1305`, finding references at `:1326`, and CLI reporting at `:1365`. Merely returning an unused array would not enforce the policy. A cheap-stage check prevents advancement to core, but does not stop sibling cheap-stage commands already running in parallel (`package.json:177`, `:182`).

### D4: How much command parsing is justified

**Options:** check whether the entire body contains a flag, inspect each actual test invocation, or build a general shell parser.

**Recommendation:** inspect invocation-local arguments for the repository's command forms. Existing forms demand support for a wrapper and chained commands (`package.json:8`, `:31`, `:37`). A body-wide flag search could let one safe invocation conceal an unsafe one, or mistake a flag in unrelated arguments for test isolation. Validate those failure cases without prescribing one exact flag position.

There is already a related helper, `bunTestInvocations`, in `.claude/hooks/tests/verify-aliases.test.ts:154`. It splits on `&&`, finds the first `bun test` in each segment, and extracts paths. That is useful precedent, not an existing production isolation validator. It does not currently represent isolation arguments. `reachableScriptNames` and `collectScriptPathsFromCommand` in the verifier at `:997` and `:1006` also solve different problems. Avoid widening this change into shell-parser or evidence-collector refactoring.

### D5: Whether to add concurrency

**Options:** serial isolation, parallel isolation, or separate Bun processes per file.

**Recommendation:** add isolation while preserving existing scheduling. `hooks:selftest` already uses eight workers and render uses four (`package.json:8`, `:210`). Those commands show that worker counts are deliberate existing choices. Bun's help distinguishes isolated globals from worker processes. Isolation does not require introducing more workers.

**Lifetime consequence:** new parallelism would add a second behavioral change and complicate runtime comparisons. Separate per-file processes would require managing discovery, arguments, and failure aggregation. Neither is needed while the installed runtime provides the requested boundary.

### D6: Where the framework outcome ends

**Options:** finish package-script isolation here, or also rewrite raw test commands in process guidance and historical plans.

**Recommendation:** keep this work in framework. The intake's `Scope` names package scripts, and `Agent findings` says the relevant plan/review guidance belongs to Tamdoma/akrogon. Record that external follow-up without editing another repository or historical issue artifacts. Passing a package script cannot change the semantics of a later raw `bun test <dir>` command.

## Questions to settle before implementation

- **Q1: Must cheap verification reject future unsafe scripts?** D3 determines whether the existing verifier needs a new finding or the existing hooks tests are sufficient. Both execution paths already exist (`package.json:8`, `:10`, `:177`).
- **Q2: Will implied isolation remain valid?** `test:render-satellite` already relies on it (`package.json:210`). Accepting it follows the runtime contract and avoids a wording-only failure. A stricter explicit-flag policy should be a deliberate choice.
- **Q3: What constitutes evidence for the claimed outcome?** The intake's `Observation` and `Not inspected` content distinguish order-dependent failures from unclassified failures. Require evidence that globals stop crossing files, rather than assuming an entirely green emdash suite is guaranteed by this change.
- **Q4: Which runtime will validation execute?** F4 shows why logs should include the binary and revision. Check the project runtime as well as the reporter's PATH Bun before attributing differing results to isolation.

## Lifetime pitfalls and validation

- **R1: Per-file setup repeats under isolation.** The preload creates a scratch root, installs cleanup, sets the test root, and writes inert git configuration at `.claude/hooks/tests/harness/spec-sandbox-preload.ts:9` through `:23`. The official [isolation documentation](https://bun.com/docs/test/parallel#isolate), checked 2026-10-27, says imports and preloads rerun per file. Verify scratch cleanup and measure representative runtime. Preserve this preload.
- **R2: Isolation does not reset tests within one file.** F1's mutations can still affect later tests in that same file. Treat remaining failures on their own evidence. Do not declare the original test internally clean merely because cross-file isolation works. The documented boundary is per file, as both installed `test --help` outputs state.
- **R3: “Every failure is contamination” would overclaim.** The intake explicitly leaves several head/base failures unclassified. Compare the failing files alone and in an isolated group on the same runtime before deciding whether another defect belongs here. The slow polling loops are visible at offer-hub `:61` and fill-local `:65`, so avoid repeating long shared-state runs merely to collect more instances of the known pattern.
- **R4: A static flag check alone cannot prove behavior.** Validate the checker with safe, unsafe, wrapped, chained, parallel, and opt-out cases. Separately, the implementation should demonstrate a deliberately leaked fetch cannot reach a following file through the chosen execution path. The intake's `Reproduction` provides the minimal pair, but I did not independently run it in this read-only map task.
- **R5: Updating script text must preserve existing work.** Review the manifest diff for unchanged test selection, preparatory commands, follow-up checks, timeouts, wrappers, and worker counts. Representative source forms are `package.json:8`, `:26`, `:31`, `:37`, `:52`, and `:210`. Reuse existing verifier and alias-test fixtures at `.claude/hooks/tests/contracts-verify.test.ts:21` and `.claude/hooks/tests/verify-aliases.test.ts:26` where they fit. Tests should assert the boundary and resulting failure status, not an exact command sentence.

The smallest defensible route is invocation-level isolation across package scripts, one existing verification owner for recurrence, and focused runtime evidence. Raw-command guidance and unrelated emdash failures remain separate destinations.
