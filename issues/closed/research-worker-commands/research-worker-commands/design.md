# Design: research-worker-commands

## Binding decisions, verbatim

### Signposts (issues/chart/research-isolation/forks/signposts.md, copy of parked-needs), heading `## Taken`

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words.

1a 2a 3a 4a 5a 6a 7a 8a.

Reasons: the operator's words for this session and the last ("Simplicity, clarity, elegance. No stacking code on top of code ... Think about problems from the systems perspective."; N6 "you can always check if they need to be improved"; N7 "no test deploys, do your best") and the built-in values (removing over adding, function over form, systems thinking). 1a and 2a stop the session porting what main already holds. 3a and 6a remove the free choice and the dead path instead of adding guards. 4a and 5a keep every proof local and the one live call inside the approved grant. Dissent: C on 7a's order and on shipping fake-API-proven Cloudflare code (signposts-C.md 3a, 5a).

What the session prioritizes and gives up: it lands the Buffalo build-gate port and the client-data boundary first. It gives up a live proof of #855's edge behaviour and any retrofit of already-deployed networks.

### The Bash route (issues/chart/research-isolation/forks/bash-route.md), heading `## Taken`

A's pick under Full autopilot, 2026-12-03, after blind notes, merge, rebuttals and three final-shape checks (slots/bash-route-final-shape.md, -2.md, -3.md). Not operator words. Signposts that decided: 1a (only what main lacks for #856), 3a (remove the free choice at the step the framework owns), 4a (local proof, red first), 6a (cut over), and the operator's "No stacking code on top of code".

1a, one leaf `research-worker-commands`. Binding decisions:

1. Declaration. A fork skill may declare, in one framework-only frontmatter key read through `skill-registry.ts` (spelling open for the plan), (a) its command entries and (b) the handoff input keys its worker writes under. An entry is fixed words plus typed slots. A `<text>` slot takes one word. A `<url>` slot takes one word whose scheme (`^[A-Za-z][A-Za-z0-9+.-]*:`) is `http` or `https` in any case. A trailing `<args>` takes the rest. `arch-discover-providers` declares `bun .claude/skills/arch-discover-providers/scripts/<name>.ts <args>` for each of its five scripts, `blepsis navigate <text> <url>`, the other blepsis ops its Maps read runs with `<text>` slots, and `output_path` as its write key. `open_tab`, `upload_file`, `screenshot` with a file, and every render op are not declared. `eval` is declared only after a measured Chrome refusal of a `file:` navigation from the batch tab. A skill without the key is unchanged. The key is framework-only, not `allowed-tools`, because `allowed-tools` only grants and cannot deny what settings allow.
2. Bash and Monitor. The matcher on `pretool-bash-lease.ts` becomes `Bash|Monitor`, and `browser-policy-hooks.test.ts`'s exact-matcher assertion follows. For a bound worker whose candidate dispatches include a declaring skill, the hook splits `command` into words with POSIX quoting, separating on space, tab and backslash-newline. Outside quotes it refuses `;`, `&`, `|`, `<`, `>`, `(`, `)`, `{`, `}`, `$`, backtick, `*`, `?`, `[`, a word-leading `~` or `#`, a newline, and `\` except backslash-newline. Inside double quotes it refuses `$`, backtick and `\`. Single quotes are literal, and adjacent quoted parts join into one word. The words must match one declared entry slot for slot, and `canonicalTail(cwd)` must equal `canonicalTail(repoRoot())`. The hook runs no path check on operands. Monitor gets the same check.
3. Scripts own their paths and URLs. In the five scripts, every path taken from an argument goes through `path-args.ts` `resolveRepoPathArg`, which refuses a path whose canonical form lies outside `repoRoot()` and `rootSpecDir()`. This applies to every caller (cut over). `build-pools.ts` refuses a network-config `site_id` that is not one path segment, where the config is parsed. `probe-source.ts` and `topic-facts.ts` `runCapture` refuse a URL whose scheme is not http or https, in any case. Callers that pass outside paths change in the same leaf. In `provider-paths-cwd.test.ts` the three pass-through tests flip to refusals. The seven `tmpdir` test files run under a temp project root the scripts honor. `run-satellite-live-replay.ts` (`buildResearchOutputs`, `buildOwnershipWhenAbsent`) and `run-satellite-cadence-capture.ts` stage their framework fixture files under `consumer.root/.temp/` before calling the scripts.
4. Writes. A Write or Edit by a declaring skill's bound worker is allowed only when its canonical target (`toScopeAbsolute` plus `canonicalTail`) is inside a declared write key's handoff value (canonicalized), equals the dispatch's `outputs.log_path` (`SkillDispatch.log_path`) canonically, or is inside the worker's own session folders. Everything else is refused. The rule reads the dispatch's handoff. It never uses output windows or their one-hour expiry. `preWriteValidation` passes `sessionId` to the caller.
5. Shared scope. `scopeAllows`, `toScopeAbsolute`, `canonicalTail`, their helpers and the bound-worker test move from `pretool-read.ts` to one shared module, imported by the read, Bash and write hooks. `pretool-read.ts` behaviour does not change.
6. Ambiguous candidates. An unbound caller with several open fork dispatches must pass every declaring candidate's rule. A parallel undeclared worker can be refused while that lasts. It fails closed and loud.
7. Skill text. `subroutines/finalize/build-providers-file.md` drops `mktemp` and writes the ranking object under `output_path`. Every command in the skill text is written in a form item 2 accepts.
8. A lookup failure refuses only when `agentId` is set.

Rejected: 1b `bwrap` namespace around every bound worker's Bash (C's pick). It needs a paid proof of `updatedInput`, guesses at folder layout and runs on Linux only. The blepsis browser can sit outside the namespace and still needs the URL rule. 1c: close #856 on the landed read scope. Also rejected: refusing Monitor for every bound worker (widens past #856), B's script-only marker (misses blepsis), hook-side operand path checks (misfire on selectors, JS and text, and judge words the shell never resolves), and a write rule built on output windows (lexical `..`, one-hour expiry).

Standing dissent C: a kernel namespace covers all 79 fork skills with Bash at once, and a per-skill list leaves 78 with a full shell (signposts 3a "once for every skill").

### Standing design

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

How it applies here: every test is the proof of a done-criterion or a red-first reproduction. The refused cases are red on main. The hook tests use crafted stdin and a temp sibling folder holding synthetic JSON, the same way `hooks/tests/worker-read-scope.test.ts` does. No client content and no paid or live run. The "every skill command passes" test reads the skill's own SKILL.md and subroutines and never keeps a copied command list. Tests whose expectations the cut-over makes false (the three pass-through tests in `provider-paths-cwd.test.ts`, and the exact `Bash` matcher assertion in `browser-policy-hooks.test.ts`) change with the reason stated. No machinery is built.

## Held disagreements

- Not a decision, the decision stands. It is against Taken 1a's scope of one skill. Fact: 79 fork skills hold Bash, and after this leaf 78 keep a full shell beside sibling client repos. Consequence: a worker of any other skill can still read a sibling folder through Bash. Raised by C (slots/bash-route-C.md, -rebuttal-C.md), who prefers a `bwrap` namespace for every bound worker. State: unanswered. Under signposts 1a no report names those skills, and each can adopt by declaration.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/infrastructure/` new shared scope module: `expandHome`, `underDir`, `toScopeAbsolute`, `canonicalTail`, `scopeAllows` and the bound-worker test, moved from `.claude/hooks/pretool/pretool-read.ts`. `pretool-read.ts` imports them and keeps its behaviour.
- `.claude/hooks/infrastructure/skill-registry.ts`: reads the new declaration key (commands, write keys). The spelling is the plan's. Only skills that declare it are affected.
- `.claude/hooks/pretool/pretool-bash-lease.ts` and `.claude/settings.json` PreToolUse matcher `Bash|Monitor`. The selection-writer refusal and lease refresh stay. The command check applies to the `command` field of both tools.
- `.claude/hooks/index.ts` `preWriteValidation` and `.claude/hooks/validation/validate-orchestrator-work.ts`: pass `sessionId` to the write caller, and add the declaring-worker write rule. It never consults output windows (`windowCoversPath` is lexical and windows expire after one hour, `DECLARED_OUTPUT_WINDOW_TTL_MS`). For a declaring skill's bound worker, the new rule decides in `validateWritePath` before the business and skill-output window branches, so an expired window cannot refuse a write the rule allows (B).
- `.claude/skills/arch-discover-providers/SKILL.md` (declaration), `subroutines/finalize/build-providers-file.md` (no `mktemp`, ranking file under `output_path`), and any skill command line not in a form the hook accepts.
- `.claude/skills/arch-discover-providers/scripts/path-args.ts` `resolveRepoPathArg` (canonical refusal outside `repoRoot()` and `rootSpecDir()`), `build-pools.ts` (`site_id` one segment, checked where the config is parsed; the `scratchGate` copy target in `tmpdir` is not a read and is not routed through `resolveRepoPathArg`), `probe-source.ts` and `topic-facts.ts` `runCapture` (scheme http or https, any case).
- Callers and tests the cut-over changes: every caller that runs one of the five scripts through its argument parser (CLI or `main`) with a path outside its project root stages that input inside the root first (B,C). Named here: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`runOnce`, `execPoolBuild`; runs in `test:satellite-fixture-network` under `framework:verify:cheap`), `three-theme-network.test.ts` (`stage`, `seedAboutTitles`, `build`) and `topic-ownership-fixtures.test.ts` in the same folder (C), and `.claude/workflow/scripts/run-satellite-live-replay.ts` (`buildResearchOutputs`, `buildOwnershipWhenAbsent`) and `run-satellite-cadence-capture.ts` stage their framework fixture files under `consumer.root/.temp/` before calling the scripts. The seven `tmpdir` test files under `arch-discover-providers/test/` run their fixtures under a temp project root the scripts honor. `provider-paths-cwd.test.ts`'s three pass-through tests become refusal tests. `.claude/hooks/tests/browser-policy-hooks.test.ts` follows the matcher.

Interfaces: a declaration entry is fixed words plus slots `<text>` (one word), `<url>` (one word, scheme `^[A-Za-z][A-Za-z0-9+.-]*:` equal to http or https in any case) and a trailing `<args>`. A refusal names the rule, the command or path, and the skill, through `exitBlock` as the existing hooks do.

States and consumers this changes:

- A bound worker of a declaring skill loses free Bash, Monitor and free writes. Consumer: the `arch-discover-providers` worker, whose every documented command is held to pass by done-criterion 3.
- `resolveRepoPathArg` refusing outside paths changes every caller of the five scripts. The consumers are the main session, the two workflow drivers and the tests above.
- An unbound caller with several open fork dispatches must pass every declaring candidate's rule (`running-dispatches.ts` `runningDispatches`).

Other worker tools need nothing here: `pretool-agent.ts` refuses an undeclared `Agent` call, and `pretool-personal-browser.ts` denies `mcp__claude-in-chrome__*` calls carrying `agent_id` (B).

Test homes: the command extraction to reuse is in `arch-discover-providers/test/provider-paths.test.ts` (`'every documented invocation of a skill script names the repo-root script path'`). The hook suites that stay green are `worker-read-scope.test.ts`, `business-read-guard.test.ts`, `pretool-bash-lease.test.ts` and `browser-policy-hooks.test.ts`, whose matcher assertion follows.

Exclusions: other fork skills (no declaration, owner: future reports). Network-level scope inside one repo. The r1 handoff text. Claude Code `allowed-tools` (unchanged). Output-window semantics for other callers (unchanged).

Open for the plan:

- Enumerate every caller that spawns or runs `main` of the five scripts, and fix each one that passes a path outside its project root. B's candidates to read: `arch-plan-satellite-network/test/network-plan.test.ts`, `appended-page-records-e2e.test.ts`, `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`, `arch-define-entity/test/editorial-identity-e2e.fixtures.ts`, `write-satellite-content/test/verify-network.test.ts`, `hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts` (B). Callers that import functions without the argument parser are unaffected.

- The spelling of the declaration key, and how `skill-registry.ts` exposes it.
- Which blepsis ops the Maps read needs (`subroutines/discovery/search-providers.md`, `_shared/subroutines/connectors/browser-automation.md`). `eval` is declared only after a measured Chrome refusal of a `file:` navigation from the batch tab, recorded in the report. Otherwise it is not declared, and the skill text reads the panel another way.
- Where the dispatch record keeps its handoff path, so the write rule can read the write key's value and `log_path`.
- How long a worker stays unbound, from the binding code in `hook-state-tracking.ts`.
- How the seven `tmpdir` test files set a project root the scripts honor (`repoRoot()` and `CLAUDE_PROJECT_DIR`, or `rootSpecDir()` and `TAMDOMA_TEST_SPEC_ROOT`).
