# Review B: research-worker-commands

Date: 2026-12-04. Phase: check.review. Verdict: **fix**.

Base: `87591dd71310911267dfd847daef0a34e339ca2a`.
Reviewed head: `0d92082740eb870e6925df73a87774755d727a2e`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/research-worker-commands`.

Read the current brief, design, plan including implementation notes, implementation report, check-issue references, standing design, affected source and tests, and the documentation reached through `docs/reference-index.md`. This is the initial blind B review. No peer review was read. No code was changed or committed.

## Fixes

### F1 — A raw newline allows a second shell command

Location: `.claude/hooks/pretool/pretool-bash-lease.ts:63`.

The lexer accepts an unquoted newline as word whitespace. With a declared script followed by `<args>`, the matcher consumes every following word, including a second command after that newline. Both Bash and Monitor therefore allow:

```sh
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts
cat /absolute/sibling/pool-observations.json
```

Realistic source: the declaring worker's `tool_input.command`, which is the untrusted shell input this hook is supposed to restrict. The actual path is hook stdin → `lexWorkerCommand` → the declared script's trailing `<args>` → `exitAllow` → shell execution. Shell newlines delimit commands, so the accepted input executes the sibling read regardless of the script's exit status. This defeats the client boundary today and violates brief criterion 1's chained-command refusal and design binding decision 2's explicit newline refusal.

Evidence: `check b-newline-bypass: 0 implementation/check-b-newline-bypass-1796344739663-3387945.log` (read back with `akrogon log`). The existing command-test fixture seeded a bound declaring worker. Bash and Monitor each exited 0 on the raw-newline command. A shell then executed the same command against a harmless local script and synthetic sibling JSON, printing `declared script ran` followed by `{"network_id":"other"}`. The proof's success means the bypass reproduced, not that the required refusal passed. Temporary script and fixture trees were deleted in `finally`/TemporaryDirectory cleanup.

Required result: refuse a raw unquoted newline before matching entries, preserving the documented backslash-newline continuation and quoted literal behavior. Add a fail-before/pass-after regression at the real hook boundary for this second-command form. The existing `&&` case does not catch it.

### F2 — The newly declared predeploy script reads outside the consumer root

Location: `.claude/skills/arch-discover-providers/SKILL.md:22`.

The declaration adds a sixth script, `write-satellite-content/scripts/predeploy-dilutor-swap.ts <args>`, but only the five discovery scripts receive the new path boundary. The sixth script accepts its first argument as `networkId` and sends it through `loadSwapContext` → `readSatelliteConfig` → `networkConfigPath` → `networkControlRootIn`, which simply joins it to the spec tree. No segment or canonical-root check runs before the read.

Realistic source: a declaring worker's allowed predeploy command with a traversal-valued network id. The hook accepts this exact command:

```sh
bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts ../../../../../client-other https://example.com
```

For a normal `<repo>/.spec/workspaces/seo/satellite-network` control base, this reaches `<repo>/../client-other/satellite-network-config.json`. The new command gate thus still gives this worker a script route to another client's files. This defeats the brief's consumer-repo isolation outcome and design decision 3's script-owned boundary, independently of F1.

Evidence: `check b-predeploy-path-bypass: 0 implementation/check-b-predeploy-path-bypass-1796344797990-3390509.log` (read back). The real hook exited 0. The real predeploy CLI then read a synthetic sibling config and emitted `SATELLITE_CONFIG_SCHEMA_MISMATCH` naming that external absolute path and `_schema_version=synthetic-sibling-read`, a value present only inside that file. The schema error occurs after the forbidden read. No live network, client data or ledger mutation was used. All temporary fixtures were removed.

Required result: every declared script route must preserve the repo/spec boundary before opening a file. Close this route at its input boundary, or remove the extra route and adjust the documented remedy consistently. Keep ordinary documented invocations working and add a fail-before/pass-after regression for the chosen boundary. Checking only the five discovery parsers cannot accept this repair.

### F3 — The required Chrome refusal was not measured before enabling eval

Location: `.claude/skills/arch-discover-providers/SKILL.md:29`; implementation report, “The eval measurement”.

Design binding decision 1 permits `eval` only after a measured **Chrome** refusal of `file:` navigation from the batch tab. The report's measurement is `blepsis navigate ... file:///...` returning `Only http/https URLs allowed`. This is blepsis's own argument rejection, before it sends Chrome any navigation request.

Evidence: `check b-eval-condition: 0 implementation/check-b-eval-condition-1796344894601-3394129.log` (read back) records installed blepsis revision `f7fa98d66f4f144d86bf7ba03775f6e9c1c3583a` and the relevant source. In `scripts/cdp-core.mjs:1924`, `navStr` throws that exact error before `Page.enable` or `Page.navigate`. The separate `evalStr` at line 1477 sends the supplied expression directly to `Runtime.evaluate`, without passing through `navStr`.

Realistic source: the declaring worker may now send arbitrary page expressions through the newly permitted `blepsis eval` entry, including navigation expressions which bypass the measured CLI guard. The consequence established here is an enabled execution surface without its locked prerequisite, not a claim that Chrome definitely permits local-file reads. The report's conclusion that the batch tab “can never sit on a file: page” is unsupported by this measurement. This is a material security-proof gap against design decision 1.

Required result: record the actual Chrome-level refusal from the batch tab through the execution surface that remains allowed, or omit `eval` as the design requires when that refusal has not been shown. Review launches no browser proof. Repair owns any required local measurement and its cleanup.

## Verification evidence

The existing required cheap receipt is green on the exact reviewed head. Read back the kept command logs. No new full-suite run was justified because the head and proof inputs were unchanged during review.

| Proof | Kept log under implementation/ | Observed result |
|---|---|---|
| Required `akrogon verify` / cheap | `check-cheap-1796344641235-3360255.log` | Green on reviewed head per receipt/report; configured install, own-modules guard and `framework:verify:cheap` completed |
| Planned c1 command scope | `check-c1-command-scope-1796344407947-3322288.log` | 17 pass, 0 fail; does not test F1 or F2 |
| Planned c1 write scope | `check-c1-write-scope-1796344408459-3323146.log` | 10 pass, 0 fail |
| Planned browser matcher | `check-c1-browser-policy-1796342363496-2528509.log` | 3 pass, 0 fail |
| Planned c2 discovery directory | `check-c2-provider-discovery-1796344426541-3323438.log` | 246 pass, 0 fail across 15 files |
| Planned c4 read scope | `check-c4-read-scope-1796342368333-2528874.log` | 10 pass, 0 fail |
| Planned c4 Bash lease | `check-c4-bash-lease-1796342368677-2529391.log` | 7 pass, 0 fail |
| Planned c4 hooks selftest | `check-c4-hooks-selftest-1796344374808-3209063.log` | 6286 pass, 8 skip, 0 fail across 411 files |
| Satellite network directory | `check-c4-satellite-network-1796343646447-2666992.log` | 218 pass, 1 skip, 0 fail |
| Satellite fixture network | `check-c4-satellite-fixture-network-1796344241600-3157959.log` | Product fixture stages completed, final chain-negative proof passed |

The reported proofs use the plan's command names and scopes. No changed runner configuration skips, filters or disables their planned cases. The final code change was the duplicate-import repair in recorded-fit-pages, followed by its targeted green and the final cheap receipt. Later HEAD differs only by the hooks area-map documentation commit. The extraction and write-fixture corrections precede their final green runs. Existing suites retain their assertions apart from the three explicitly required outside-path expectation flips and matcher change. Their restaged inputs remain the same recorded data, now under the project root.

The report's earlier stale-install and duplicate-import failures have later green evidence. No known-red cover was needed. Review ran only local synthetic proofs and source/path inspection, with no paid sessions or external mutations. Dependency setup for the first dependency-using proof ran under the configured install flock. The new proof commands each printed a completed `check` line, so no abandoned capture recovery was needed.

## Documentation and area paths

Changed behavior was checked against the actual declaring skill, its affected finalize subroutines and quickref, `.claude/hooks/README.md`, `.claude/docs/validation.md`, and the hooks area map. The added area entry describes the command/write contract, but the security exceptions above mean the implementation does not yet deliver that contract.

`check b-area-paths: 0 implementation/check-b-area-paths-1796344894738-3394220.log` lists the paths named by the changed `.claude/hooks/AREA.md` in one command from the repo root, resolving shorthand filenames to their actual locations. All source, test-support, config and documentation paths exist. The only absent paths are runtime `.spec/orchestrator/.hook-state.json` and agent-ledger directories, which are generated state rather than dead source pointers. `typed-entry.ts` resolves to `.claude/hooks/userprompt/typed-entry.ts`. No dead-pointer Fix.

Plan notes N1 (intersection), N2 (wave regrouping), and N7 (inject-context exemption) preserve the design's outcomes. N6 replaces a planner-added scan that was never implemented with source inspection; it does not remove a brief criterion or a running test. The scope scan found the extra predeploy route in F2. The report's stash/install deviations have no demonstrated remaining code defect. The shared synchronous selector currently matches running-dispatches; duplication alone is not a Fix without a present consequence.

## Test-Change trailer audit

The following are every `Test-Change:` trailer in `87591dd71310911267dfd847daef0a34e339ca2a..HEAD`, in commit order. Judgments:

- T1: the plan-time files and matcher assertion implement brief criteria 1–4 and the binding matcher change. New cases require no additional external source.
- T2: the write fixture correction cites criterion 3 and the observed real lane/log-facts refusals. It restores representative allowed-write input without weakening the product refusals.
- T3: the extraction correction cites the framework's inject-context prompt-assembly contract and exempts only bang-prefixed spans, preserving extraction of worker commands. The final green run follows the correction.
- T4: the U2 restaging and three outside-path expectation flips cite design decision 3, which explicitly cuts over all parser callers. Source data and behavior assertions otherwise stay intact. The biome import repair changes no expectation.


Commit `8d8b5d864ddce09fef15cf46217c2f8284dc58bc`:

- Test-Change: .claude/hooks/tests/worker-command-scope.test.ts new plan-time test file proving done-criteria 1/3/4 for the Bash/Monitor command rule at the real hook boundary
- Test-Change: .claude/hooks/tests/worker-write-scope.test.ts new plan-time test file proving done-criteria 1/3/4 for the write-key rule at the real hook boundary
- Test-Change: .claude/skills/arch-discover-providers/test/path-scope.test.ts new plan-time test file proving done-criterion 2 at the script CLI boundary
- Test-Change: .claude/hooks/tests/browser-policy-hooks.test.ts matcher assertion rewritten to Bash|Monitor per design binding decision 1, red until settings.json is re-matched

Commit `49f01c87f2dbe87bcd2a95cca852cf87fa46429b`:

- Test-Change: .claude/hooks/tests/worker-write-scope.test.ts correction of one wrong expectation: the fixture activated no workspace, so the production lane routing (workspace namespace, malformed log filename, log-facts context) refused even the writes done-criterion 3 declares allowed; the fixture now activates the architecture workspace, seeds hook state in both resolution locations, copies the real subroutine tree, dates the log filename, and writes valid log-facts content. Red shape after correction: exactly the five rule-dependent tests fail, the three criterion-3 allowed-write tests pass pre-change as the criterion-3 controls they are

Commit `8c96a90aee97a2182812f0e7af40bb1e180b87c8`:

- Test-Change: .claude/hooks/tests/worker-command-scope.test.ts correction of one wrong expectation: the extraction's documented semantics always exempted `!`-prefixed injection lines (harness shell resolved at prompt assembly, never worker Bash calls, per skill-shape-contract.md), but the inline-span branch extracted them anyway; the ten inject-context spans in SKILL.md carry $(...) substitutions that can never match the declared-command grammar. The span extraction now skips spans directly preceded by '!', matching the fenced-block branch's intent; verified 22 commands extracted, zero inject-context lines

Commit `e60aa9be015f04fe75db8fa55005af9aa9d4279d`:

- Test-Change: .claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts binding decision 3: the three pass-through tests flip to refusals
- Test-Change: .claude/skills/arch-discover-providers/test/build-pools.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/skills/arch-discover-providers/test/build-providers.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/skills/arch-discover-providers/test/dilutor-fit.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/skills/arch-discover-providers/test/topic-facts.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/skills/arch-discover-providers/test/provider-exclusion.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/skills/arch-discover-providers/test/provider-paths.test.ts binding decision 3: callers that pass outside paths change in the same leaf — tmpdir inputs re-staged inside a temp project root
- Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts binding decision 3: callers that pass outside paths change in the same leaf — execPoolBuild reads the copies seedRun staged inside the run root
- Test-Change: .claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts binding decision 3: callers that pass outside paths change in the same leaf — the about-titles input is staged inside the network root
- Test-Change: .claude/workspaces/seo/satellite-network/test/topic-ownership-fixtures.test.ts binding decision 3: callers that pass outside paths change in the same leaf — the about-titles input is staged inside the consumer root
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts binding decision 3: callers that pass outside paths change in the same leaf — the bookstore pool inputs stage inside a temp project root
- Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts binding decision 3: callers that pass outside paths change in the same leaf — makeRepo fixtures live inside temp project roots
- Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts binding decision 3: callers that pass outside paths change in the same leaf — the repo root is a temp project root and the observations fixture stages inside it
- Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts binding decision 3: callers that pass outside paths change in the same leaf — observations and the negative-run inputs stage inside the run/project roots

Commit `f089db23e1bdd21868de2c701a485f70298397e2`:

- Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts lint repair only — the re-staging added a second identical import line beside the existing one (biome noRedeclare); no expectation changes, the file's suite passes green

## Nits and operator actions

No additional Nits. No operator-only action. F1–F3 are repairable within the leaf workflow.

## Phase request

Request `check.repair` with verdict `fix`. The phase command's actual aggregate result is recorded below after submission.

Actual result: `akrogon phase research-worker-commands check.repair --slot B --verdict fix` exited 0 and printed `recorded`. B's verdict is saved. The command is waiting for the other initial verdict, so movement to check.repair is not yet confirmed.

## 2026-12-04 check.repair — routing before edits

Base `87591dd71310911267dfd847daef0a34e339ca2a`; incoming and latest reviewed head `0d92082740eb870e6925df73a87774755d727a2e`. Both initial reviews have been read. A's Fix 1 duplicates B's F1, and A's Fix 2 duplicates B's F2. The worktree is clean and neither behavior has changed since review. The kept F1, F2 and F3 evidence was read back with `akrogon log` during this pass.

### Handed to A

- F1 / A Fix 1: the newline refusal needs a product lexer change and its missing Bash/Monitor regression. No unchanged proof catches this raw-newline path, so the code-and-proof pair goes to A under the repair split. Extend `.claude/hooks/tests/worker-command-scope.test.ts` at the existing real-hook boundary, show the new reproduction red on the incoming head, commit it first, then repair the lexer and show green. Preserve backslash-newline continuations and quoted literal newlines.
- F2 / A Fix 2: the declared predeploy traversal route needs a product boundary change (or consistent removal of the extra command route) plus a regression that catches the chosen repair. No unchanged proof covers this sixth script's traversal boundary, so the pair goes to A under the same split. The existing hook fixture and real predeploy CLI used in `check-b-predeploy-path-bypass-1796344797990-3390509.log` provide the tools. Show refusal before the synthetic sibling config is opened, while preserving ordinary documented invocations. No locked design change is needed.

### B-owned F3

Design binding decision 1 explicitly allows omitting `eval` when the required Chrome refusal has not been shown. Remove only `blepsis eval <text> <text>` from the declaration. The skill's Maps procedure already reads through the retained `snapshot` and `html` entries and contains no eval recipe, so no replacement workflow is needed. This is a command-declaration correction with unchanged hook code and unchanged planned acceptance tests. Before/after declaration text and a real-hook command check will establish the removal; rerun the unchanged planned c1 command and write proofs, which consume the declaration. No browser, paid session or outside mutation is needed. No grant or operator action is required.

### F3 repaired

Commit `94330c1ce986672efe78da4ddcf73e3aee5813e6` removes the single declaration entry `blepsis eval <text> <text>`; the new value is absence of that entry. This implements design binding decision 1's explicit alternative when the Chrome-level prerequisite is unproven. No test, hook implementation or other command entry changed. `discovery/search-providers.md` already instructs the worker to read the selected panel, with `snapshot` and `html` still declared; a search of the skill's markdown found no eval command recipe to rewrite. The implementation report's earlier eval measurement establishes only the CLI refusal and no longer justifies an enabled eval entry.

Kept evidence, each read back through `akrogon log`:

- `check b-repair-setup: 0 implementation/check-b-repair-setup-1796368210173-3115585.log`: configured frozen install under the install flock, no dependency changes.
- `check b-repair-f3-before: 0 implementation/check-b-repair-f3-before-1796368225666-3116095.log`: on incoming head, the real hook allowed `blepsis eval T 'document.title'` through Bash and Monitor (both exit 0). This is the before-state observation, not a passing security refusal.
- `check b-repair-f3-after: 0 implementation/check-b-repair-f3-after-1796368230630-3116325.log`: after the one-line removal, the same hook command through both tools exits 2 with `worker-command-undeclared`, naming the full command. No browser command was executed. Each temporary synthetic project was removed and its absence checked. The refusal logger also reports that the synthetic project has no git repository; this diagnostic does not change the observed command-gate refusal.
- `check c1-command-scope: 0 implementation/check-c1-command-scope-1796368257041-3117618.log`: unchanged planned command tests on committed head `94330c1ce9`, 17 pass / 0 fail, including documented command extraction and the retained browser forms.
- `check c1-write-scope: 0 implementation/check-c1-write-scope-1796368255962-3117617.log`: unchanged planned write tests on that head, 10 pass / 0 fail.
- `check c4-read-scope: 0 implementation/check-c4-read-scope-1796368256112-3117619.log`: unchanged planned read tests on that head, 10 pass / 0 fail.

The before/after hook command is command-removal evidence, not a new or edited acceptance test. The unchanged planned tests accept B's declaration repair. F1 and F2 remain open despite their existing suites being green, precisely because those suites lack their reproductions. All rerun commands so far completed with a `check` line; there is no abandoned capture to recover. No operator actions are open.

### Repair validation and disposition

`check c4-hooks-selftest: 0 implementation/check-c4-hooks-selftest-1796368372404-3117676.log` completed on committed head `94330c1ce9`: 6335 pass, 8 skip, 0 fail across 413 files, 116.16 seconds. The kept output was read back with `akrogon log`; the eight existing recording skips are reported as skipped, not passing. This also exercises the declaration-consuming hook regressions. The only branch change this pass is the single F3 deletion. Earlier green script-boundary and satellite proofs remain applicable because this deletion changes no script, parser, fixture input, driver or documented script command. No tests or runner configuration were edited.

F3 is repaired; F1 and F2 are handed to A as recorded above. The leaf is not ready to merge. Request `check.fix --slot B`. No `akrogon verify` or merge suite is run for a check.fix handoff, as the repair skill requires. No new lesson work is needed at this handoff; Nits were not repaired.

Actual phase result: `akrogon phase research-worker-commands check.fix --slot B` exited 0 and printed `moved check.fix`. Worktree clean at handoff; head `94330c1ce986672efe78da4ddcf73e3aee5813e6`. The completed selftest terminal created by B was removed.

## 2026-12-04 check.review — re-check after A's repair

Verdict: **ready**. No open Fix, new Nit or operator action.

Prior reviewed base `87591dd71310911267dfd847daef0a34e339ca2a`, prior reviewed head `0d92082740eb870e6925df73a87774755d727a2e`. B's repair handoff head was `94330c1ce986672efe78da4ddcf73e3aee5813e6`. Current base `ce270c16b2cf1228be44c50bf13c49896bd11fe8`; reviewed repair head `a68771f027cb807fdd90e9891556d4f9f59483f2`. Re-read the current skill and references, brief, design, plan including N8/N9, implementation report and previous B findings. Reviewed only the repair and rebase changes, not main's implementation changes.

### Refresh and repair scope

Computed the required range-diff directly:

`git range-diff 87591dd71310911267dfd847daef0a34e339ca2a..0d92082740eb870e6925df73a87774755d727a2e ce270c16b2cf1228be44c50bf13c49896bd11fe8..a68771f027cb807fdd90e9891556d4f9f59483f2`

`check b-recheck-range-diff: 0 implementation/check-b-recheck-range-diff-1796369422659-3450059.log`, read back with `akrogon log`, shows the seven initial code/test commits unchanged, the area-map commit differing only in upstream context, B's F3 removal rebased as `081ef1b303`, and the three A repair commits below. Comparing the old/new bases confirms the area-map context is the pre-existing upstream handback/exit-refusal description. It was preserved; there is no conflict-resolution behavior change. The F3 declaration file is byte-identical across its rebase. A's repair diff from `081ef1b303..HEAD` touches only the lexer, the predeploy entry point and their two test files.

### Findings closed

- F1 / A Fix 1: closed by `a68771f027`. The lexer now refuses an unquoted raw newline before entry matching. Quoted newlines and backslash-newline continuations retain their existing handling. The real-hook regression covers the second-command form through both Bash and Monitor, plus trailing-newline refusal and the required allowed controls. The original review reproduction now reports exit 2, refused, in `check-fix-newline-bypass-after-1796369116537-3289293.log`.
- F2 / A Fix 2: closed by `fd195bfa76`. `main` rejects `/`, backslash, `.` and `..` in `network_id` immediately after argument validation, before `loadSwapContext` or any path-based read. This blocks the reviewed sibling traversal before it reaches the path join. The new test invokes the real main through the existing in-process CLI runner, checks the refusal and offending value, and retains a one-segment control. The existing successful opener scenarios remain green, including ledger, withdrawal and live-site cases. No unit under test is mocked.
- F3: remains closed by `081ef1b303` (B's `94330c1ce9` rebased). The eval entry remains absent, with snapshot/html/click and documented Maps commands retained. No Chrome or paid proof is needed for the design's omit-eval option. The report's original eval paragraph is historical and is superseded by its check.fix record and this closure.

### Test changes and verification

New `Test-Change:` trailers since B's handoff occur in `1e4d7f190c8f4d67444abefbb063652d6ae4cc4d`:

- `.claude/hooks/tests/worker-command-scope.test.ts`: cites the declaring worker's attacker-reachable `tool_input.command` and F1, adding the newline regression and design-decision-2 controls.
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`: cites the worker's declared predeploy invocation and F2, adding the network-id traversal regression and one-segment control.

Both trailers have the required real source. The diff adds cases without changing or removing an existing assertion, fixture or case. The reproduction commit precedes both product repairs. Its kept red evidence (`check-fix-f1-f2-tests-red-1796368759090-3256447.log`) records command tests at 18 pass / 2 fail and the opener suite at 50 pass / 1 fail. Its summaries agree with the new refusal cases failing on the unfixed implementations and the preservation controls passing. Separate product commits repair F2 and F1. No test/helper changes follow these proofs, and no runner scope, skip or filter was changed.

Read the following kept logs with `akrogon log`:

| Proof | Log under implementation/ | Result |
|---|---|---|
| F2 opener suite | `check-fix-u5-lane-1796369038383-3278250.log` | 51 pass, 0 fail |
| Planned command scope | `check-c1-command-scope-1796369106394-3288067.log` | 20 pass, 0 fail |
| Planned write scope | `check-c1-write-scope-1796369121210-3289550.log` | 10 pass, 0 fail |
| Planned matcher | `check-c1-browser-policy-1796369122446-3290639.log` | 3 pass, 0 fail |
| Planned provider-discovery directory | `check-c2-provider-discovery-1796369145801-3291043.log` | 246 pass, 0 fail |
| Planned read scope | `check-c4-read-scope-1796369121835-3289846.log` | 10 pass, 0 fail |
| Planned Bash lease | `check-c4-bash-lease-1796369122180-3290410.log` | 7 pass, 0 fail |
| Write-satellite-content directory | `check-c4-write-satellite-content-1796369177604-3294039.log` | 972 pass, 0 fail |
| Planned hooks selftest | `check-c4-hooks-selftest-1796369298300-3300515.log` | 6379 pass, 8 existing skips, 0 fail |
| Required cheap check | `check-cheap-1796369345593-3416014.log` | Completed green |

The final verification run `ec56a30c-a7ba-4380-bad0-27aa319880dc` has status 0; its `record.yaml` binds leaf scope, the configured cheap command, frozen-install/own-modules setup, base `ce270c16b2` and exact reviewed SHA `a68771f027cb807fdd90e9891556d4f9f59483f2`. The repair evidence is current. No repeat test run or full-suite launch is justified in review. The earlier satellite proofs remain applicable: neither repair changes those drivers, fixtures or the five discovery parsers, and the changed opener's entire directory has current green evidence. No known-red cover was used.

### Documentation and disposition

Opened the existing predeploy remedy in `arch-discover-providers/subroutines/finalize/build-pools-file.md`, the skill declaration, hook code and area map. The ordinary documented command is preserved. No additional documented behavior changed beyond restoring the already-required refusals. `check b-recheck-area-paths: 0 implementation/check-b-recheck-area-paths-1796369472408-3452606.log`, read back with `akrogon log`, lists the area map's named paths and their existence in one command from the repo root. All source/config/doc paths resolve. The absent `.spec` paths are generated runtime state, `<module>.test.ts` is a naming pattern, and `src/data/` is the documented consumer-site path, not a missing framework pointer.

No lesson lines changed in the repair. B holds no reusable Nit requiring a lesson record. No code or test was edited or committed in this review, no covered/live operation or paid session launched, and no abandoned capture exists for B's completed inspection commands. Worktree clean at the reviewed head. Request `merge --slot B --verdict ready`.

Actual phase result: `akrogon phase research-worker-commands merge --slot B --verdict ready` exited 0 and printed `moved merge`. The command now owns the merge run; this review does not claim that landing has completed.
