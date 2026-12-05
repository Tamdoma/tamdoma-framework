# Review A — research-worker-commands (check.review, initial)

Base: `87591dd71310911267dfd847daef0a34e339ca2a` (AKROGON_BASE). Reviewed head: `0d92082740eb870e6925df73a87774755d727a2e`. Diff: 38 files, +1621/-312.

## Verdict: fix

## Fixes

### Fix 1 — newline is a word separator in the command lexer, so every `<args>` script entry is a one-line full-shell escape

- Realistic source: the `arch-discover-providers` worker's own Bash tool calls. The worker is the untrusted principal this leaf exists to constrain (the #856 premise); it crafts its own command strings.
- The lexer in `.claude/hooks/pretool/pretool-bash-lease.ts` `lexWorkerCommand` groups `\n` with space and tab as a word separator (`if (ch === ' ' || ch === '\t' || ch === '\n')`). Binding decision 2 says: outside quotes the hook refuses "`;`, `&`, `|`, `<`, `>`, `(`, `)`, `{`, `}`, `$`, backtick, `*`, `?`, `[`, a word-leading `~` or `#`, **a newline**, and `\` except backslash-newline" — newline is in the refused set, not the separator set, because bash executes the text after a newline as a second command.
- Concrete consequence today, reproduced on the reviewed head (`akrogon run-check` evidence `check-review-a-newline-bypass-1796345642378-3429657.log`): the command

  ```
  bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config x --output-dir y
  cat <sibling>/pool-observations.json
  ```

  (one `\n` between the two lines) **exits 0, allowed**. The words after the newline collapse into the trailing `<args>` slot of the build-pools entry. The same shape smuggles any second command: `bun <script> --network-config x --output-dir y` newline `rm -rf <anything>` newline `#` — every post-newline word is args fodder. Since all six script entries end in `<args>`, the entire command rule is void for any worker that uses one newline, and none of the script-side path refusals apply because the smuggled command never goes through a script. This is exactly the "refuses any second command" surface the leaf's criterion-1 tests were meant to pin — and the criterion-1 list in the brief names chained commands; newline-chaining is the one chaining form bash supports that needs no metacharacter.
- The criterion it hits: brief done-criterion 1 ("refuses any second command … failing before the change") — the enforcement the criterion attests is absent on this path — and design binding decision 2 verbatim. The test suite carries no newline case; the missing test rides with this Fix (done-criterion 1 has no test that would catch this failure).

### Fix 2 — the declared `predeploy-dilutor-swap.ts <network_id> <url>` entry hands the worker cross-repo ledger writes through `network_id` traversal

- Realistic source: the same worker runs `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <url>` — a declared entry the leaf itself added — with `network_id` of the form `../../../../<sibling-client>/.spec/workspaces/seo/satellite-network/<net>`.
- Trace: `predeploy-dilutor-swap.ts` `main` passes `network_id` unvalidated into `loadSwapContext` and `networkLedgerPath(networkId)`; `networkControlRoot` (`satellite-network/lib/network-paths.ts`) computes `join(rootSpecDir(), 'workspaces/seo/satellite-network', networkId)`; `join` normalizes, so each `../` segment walks out of the consumer repo's `.spec` tree. `ledger.json` exists in every sibling client network directory, so `updateNetworkLedger` (line 165) and the withdrawal/cycle writes land in a *different client's* repo. Sibling client repos share the exact directory layout the traversal targets, making the path trivially guessable.
- Consequence today: a bound worker writes ledger and update-cycle state in another client's repository. That is strictly worse than the read the leaf exists to close (#856), and it is reachable only *because* the leaf declared this entry — before the declaration the command was refused outright as undeclared, so the leaf creates this path as a reachable execution route for the constrained principal.
- The criterion it hits: brief done-criterion 1's "write-then-run"-class closure — the leaf's enforcing premise is that the declared command surface cannot reach outside the consumer repo; this declared entry does, through its input. (The five hardened scripts were given exactly this treatment for path arguments under binding decision 3; this script's `network_id` was never hardened, and the citation-refresh route is what keeps the entry declared rather than doc-rewritten out.) Hardening `network_id` to one path segment in `predeploy-dilutor-swap.ts`, mirroring the `site_id` refusal, closes it; a test at the script boundary naming the traversal `network_id` is the proof.

## Non-blocking observations (nits, not repaired here)

- Nit: `worker-scope.ts` `runningWorkerDispatches` duplicates `running-dispatches.ts`'s selection filter byte-identically in a second synchronous copy. The copy is exact today (verified line by line); divergence later is the risk. Deferred because the synchronous constraint is real (`validateWritePath` is sync) and the factoring alternative (a shared sync core consumed by both) is a design choice the seats may prefer as-is. Evidence that would promote it: any behavior change to one copy that the other misses.
- Nit: `resolveRepoPathField`'s artifact-field re-rooting can reinterpret an absolute path whose first segment exists at the repo root (e.g. `/node_modules/x` in a repo that has `node_modules`). It is pre-existing shared-resolver behavior this leaf inherits, not introduced here, and I found no realistic input that turns it into a bypass (worker file paths are absolute `/home/...` or repo-relative; no repo carries top-level `home`). Handcrafted-only — stays a Nit.
- Nit: with two declaring candidates whose write grants diverge, the intersection rule can permanently deny a write both workers need (design decision 6 accepts this as fail-closed). Recorded behavior, not a defect.

## What I verified as correct (no findings)

- Lexer: quoting model correct — single quotes literal, adjacent quoted parts join, unterminated quote refuses, `$`/backtick/`\` inside double quotes refuse, metacharacter set matches decision 2 otherwise (including `&`, `;`, `|`, backslash outside quotes, word-leading `~`/`#`, brace/glob chars). `\r`, vertical tab and form feed are word characters in both bash and the lexer, so no separator mismatch there. Backslash-newline joins words in both, carrying no escape.
- `cwd` canonical-equality check with fail-closed absent-cwd, lookup failure refusing only under `agent_id` (decision 8), intersection semantics for unbound multi-candidate callers (decision 6, verified in both the command and write rules).
- Write rule: write-key handoff values canonicalized and containment-compared, `outputs.log_path` canonical equality, session folders, positioned before all other branches and never consulting output windows; the criterion-3 expired-window tests prove the window independence. The fixture correction commit is sound (the lane/workspace gates stay real gates).
- Script side: every path flag of the five scripts routes through `resolveRepoPathArg` (verified flag inventory per script); `assertHttpUrl` wired into `probe-source` unconditionally and `topic-facts` capture mode, matching the brief's criterion 2 exactly; `site_id` one-segment refusal at config parse; canonicalization follows symlinks through nearest existing ancestor.
- `blepsis eval` declaration is consistent with the design's own measured condition, and the measurement is verbatim in report.md (file: navigation refused by blepsis itself).
- Extraction test reads the real skill tree, joins continuations, replaces placeholders, spawns the real hook; no model-written text gates anywhere in the diff; tests assert exit codes and marker presence at real process boundaries.
- No test mocks the unit under test; test migrations (tmpdir re-staging, consumer-staged drivers) preserve the suites green (implementation check logs verified present: c1-command-scope/write-scope/browser-policy, c2-provider-discovery, c4 read-scope/bash-lease/satellite-network/satellite-fixture-network/hooks-selftest/hooks-typecheck, verify green receipt on the reviewed head).
- The AREA.md added line: all four named paths exist in the tree (verified by listing). Documentation edits match the enforced forms; no documented behavior contradicts the implementation except where Fix 1/Fix 2 apply.
- No `learnings/LESSONS.md` lines touched. U2's self-reported stash deviation affected no committed content (verified the cherry-pick chain).
- The Census completeness claim holds at spot check: `capture-topic-facts.ts` is an in-process importer with run-root inputs; all census-called suites are green in the implementation evidence.

## Process record

- Blind review; no contact with B, no reads of B's review artifacts.
- No paid or live operations launched (none needed; every proof is local per signpost 4a).
- No commits made in this pass (review-only).
- The implement pass's timed-out first `c4-satellite-fixture-network` run-check left no abandoned capture pair and no leaked resources: `/tmp/akr-run` exists but is empty (verified by listing and lsof), so there is nothing to recover or record beyond this note.
