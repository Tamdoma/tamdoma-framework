# unit-outputs: slot B blind notes

Read 2026-11-23 at HEAD cd021adb3d. No tests run. Both consumer repos and their transcripts are absent on this host, so #800 and #856 stay `practitioner`, seen once. Code facts below are `better-than-training`, read today. Harness facts come from `code.claude.com/docs/en/` pages `hooks`, `skills`, `sub-agents`, `permissions`, `permission-modes`, `sandboxing`, `settings-reference`, `worktrees`, fetched 2026-11-23. Installed CLI is 2.1.330.

Disclosure: a fact-gathering agent opened `issues/chart/hook-guards/forks/hook-scope.md`, which the brief does not list. I did not read it and use nothing from it. A should check Q2 against it for overlap.

## System view

- Stock S1: the set of `complete` units. Inflow: the posttool hook calls `evaluateAttempt` after the Skill returns (`skill-completion.ts:283-289`) and hashes whatever is on disk at that moment. Outflow: a later hash mismatch (`revisionsMatch`, `unit-outcomes.ts:649-664`).
- The inflow has no content valve for satellite units. `domainCheck` asks only "exists and non-empty" (`unit-outcomes.ts:356-387`). The bytes sit in a folder every worker on the network can write, because each batch declares the whole network root (`batch-size-fit.ts:80`). Status is computed from bytes another worker can write, against signpost 1a.
- The only content valve is at finalize, after every batch is paid, and it tests only that `generation` is present (`finalize-network.ts:410-414`). This is the post-spend preflight class in the map.
- Stock S2 (Q3): pool observation entries, written by the model. The checks read form (https, date), which a copied entry also has, so the fix belongs at the read.

## Q1 (status)

### Pick P1: the record admits a satellite unit only when its evidence is its own valid content

1. One shared function holds the evidence-side checks `verify-network.ts:636-677` already makes inline: file present, `slug` equals the unit slug, `generation` present, `generation.body_sha256` and `anchor_judgments_body_sha256` equal the sha256 of the unit's body. It lives in `_shared/libraries`, where `unit-outcomes.ts:14` already imports review parsers.
2. `domainCheck` calls it for `write-satellite-batch` units. A failing unit records `unresolved`, so sync prints `pending` in the same content phase and the lane's own rewrite reissues it.
3. The evaluator hashes the manifest unit's `evidence_path`, not only what the worker's log lists (`unit-outcomes.ts:513-520`). The worker's claim stops deciding which bytes are pinned.
4. `verify-network.ts` and the finalize preflight call the same function (signpost 3a). The finalize halt keeps its place and recovery groups. Only its predicate changes from "has `generation`" to the shared check, so it also catches a stamped file that belongs to another slug or body.

Reason: validation at the inflow plus the existing hash pin gives "complete means own valid content" with no new state. In #800 the six b10 units would record `unresolved` and b11's three already went pending.

Cost: one extracted function, three call sites, one path added to the hashed set. Tests that seed satellite units with dummy evidence must seed a computed valid file.

### Rejected

- O1b: validate content inside `unitStatus` on every read. Ten consumers call it for every lane. Record-time validation plus the hash pin gives the same guarantee.
- O1c: delete the finalize preflight and rely on `MANIFEST_SCHEMA_INVALID` (`finalize-network.ts:503`). It catches a missing `generation` but loses the recovery commands, and it is the only check on retained keep-set pages outside the manifest.
- O1d: a verification gate on `write-satellite-batch`. The record is written before the failure classes run (`skill-completion.ts:279-289`), so units would still be `complete`.
- O1e: a per-lane `check` field in the `batch:` block. New configurability for one lane.

### Evidence

- `unitStatus` and `current`: `unit-outcomes.ts:770-772, 797-804`.
- Placeholder passes when the log says `done`: `unit-outcomes.ts:528-535`.
- Evidence schema makes `generation` optional, validated only in `assemble-page.ts:691`.
- Phase gates read unit status: `advance-phase.ts:512, 618, 754`.
- Same class seen before: `learnings/LESSONS.md:9` (2026-11-05), a batch ran `sed -i` over `evidence/*.json`.

### Pitfalls

- R1: `review_only` units (`satellite-update`) and pages a passing review edited (commit e06ca7df17) may hold evidence whose stamp predates the body edit. Removed by a charting probe: run the shared check read-only over the three recorded fixture roots and the reviewed-pages test seed.
- R2: recorded fixtures. `hooks/tests/fixtures/unit-outcome/**` (228 evidence files), `fixture-network` (75) and `client-voice-spine` (18) all carry `generation`. None has hash `"0"`. The same probe shows whether any stamp mismatches its body. A mismatch is fixed by computing the stamp, not by a paid re-record. No paid launch expected.
- R3: `finalize-network.test.ts:645` asserts the unstamped manifest unit halts and the printed rewrite completes it. It stays valid if the halt code is kept. Renaming the code touches the blueprint, `finalize.md` and `SKILL.md`. Keep the code.
- R4: `finding-records.ts:35` tells the repairer to add `generation` by hand, against `write-satellite-batch/SKILL.md:92`. A hand-added stamp with the right hash would pass. Removed by deleting that repair line in this leaf.

### Question the fork does not ask

Does finalize need its manifest-unit branch at all once a pending unit blocks the phase (`advance-phase.ts:512`)? If A proves the gate refuses `content-finalize` with any selected unit pending, the `rewriteUnits` group is dead and can be deleted.

### Leaf

`unit-complete-by-own-content`. No dependency on another leaf.

## Q2 (writes)

### Pick P2: no write guard. Q1's content rule is the answer, and cross-client writes are closed by Q3's sandbox

What the hooks see:

- Write and Edit reach `validate-orchestrator-work.ts`. It guards only `.spec/.../deliverables/`, `qa/`, `logs/` and `browser-automation/` (`:231-256`). A satellite path such as `seo/satellite-network/<id>/site-4/04-content/evidence/a.json` falls through to `return { allowed: true }` (`:411`) for any caller, with no window lookup.
- On guarded paths a worker is admitted by any live covering window (`:373-374`), and every batch window on a network has the same `directory_roots`.
- Bash reaches `pretool-bash-lease.ts`, which checks one regex for `select-mockup|approve-checkpoint` (`:26-28`). No hook reads a Bash command for write targets. The final evidence and page are written by `assemble-page.ts` through Bash (`:715-716`), so even the normal route is invisible to Write hooks.

What the harness can do per worker: nothing for shell writes. Sandbox and permission rules are session-wide. `isolation: worktree` blocks Write and Edit to the main checkout, but "a shell redirect isn't refused". `agent_id` reaches hooks, so a Write hook could bind to its own dispatch, but the reported overwrite was a shell loop.

Reason: a guard on Write and Edit would miss the observed route and the script route. Under P1 a foreign byte in an owned output always makes that unit pending. A clobber then costs a re-run of the hit units, never a false `complete`.

Cost: none in code. The offender batch is not named (see O2d).

### Rejected

- O2a: bind the window to the caller's dispatch through `resolveDispatchByAgent` and add the satellite path family. Misses Bash and `assemble-page.ts`.
- O2b: parse Bash commands for write targets. Never complete (loops, `bun -e`, scripts).
- O2c: remove Bash from the worker and let the lane run assembly. The worker needs the `ASSEMBLY_REFUSED` loop to fix its body. Skill `allowed-tools` "does not restrict which tools are available", so removal needs a new agent type.
- O2d: post-batch diff of changed files against the batch's units. With parallel batches a changed foreign file cannot be attributed.

### Pitfalls

- R5: signpost 4a calls a write to another unit's output hard safety, and P2 detects it instead of preventing it. Removed by a done-criterion in the Q1 leaf: overwrite one running batch's evidence and one finished batch's evidence with a placeholder, then sync shows every hit unit `pending`. A states in the chart that same-network prevention is not available from the harness.

### Question the fork does not ask

Both recorded clobbers (#800 and `LESSONS.md:9`) were bulk edits of model-written drafts in the shared `evidence/` folder. The draft and the final share one path (`assemble-page.ts:334, 393, 716`). Should the draft move to the worker's own scratch folder, so `evidence/` holds only script-written files? It would remove the reason a model touches `evidence/` at all and would cut the finalize "assemble" recovery group. I do not pick it blind: the b9 transcript is absent, and the paid recorders may write drafts at `evidence_path`.

### Leaf

No leaf of its own. One done-criterion in `unit-complete-by-own-content`.

## Q3 (reads)

### Pick P3: a harness read boundary in the shipped `.claude/settings.json`, and no provenance rule in `build-pools.ts`

1. `permissions.blockReadsOutsideWorkingDirectories: true` (CLI v2.1.257 or later). The settings reference says it denies Read, Grep, Glob and LSP outside the working directories "in every permission mode, including `bypassPermissions`".
2. `sandbox.enabled: true`, `sandbox.failIfUnavailable: true`, `allowUnsandboxedCommands: false`. The sandbox is OS-level (bubblewrap on Linux) and "Bash commands inside a subagent are sandboxed when sandboxing is enabled in the parent session". The settings reference section `sandboxed-commands-under-the-block` says that with item 1 on, sandboxed commands keep read access to the working directories, the session temp directory, parts of `~/.claude` and git config. If A proves that, no `denyRead` path entry is needed.
3. Cross-client writes for Q2: the sandbox default write scope is the working directory, and `permissions.blockWritesOutsideWorkingDirectories: true` (v2.1.314 or later) does the same for Write and Edit.

Reason: reads are unscoped at every layer today. `pretool-read.ts` handles only Read, never compares a path to the project root and fails open (`:60-62, 156-159`). No matcher exists for Grep or Glob (`settings.json:94-168`). No hook reads Bash for paths. The harness setting removes the class for every worker and phase with no framework code, and `settings.json` already ships to consumers (`run-factory-update.ts:18, 304-310`).

Cost: every Bash call in every phase runs sandboxed, including its network. The docs give no filesystem-only switch.

### Rejected

- O3a: hooks (root compare in `pretool-read.ts`, register Grep and Glob, parse Bash). The suspected route was Bash, and the docs say read rules "don't apply to arbitrary subprocesses".
- O3b: a prose rule in `SKILL.md`. The r2 handoff already did this by hand. It is the "prose rules patched one by one" mistake.
- O3c: bind each observation to this session's searches. The model writes the entries, a copied entry with a live URL passes any re-probe, and the framework's own replay copies recorded observations and bans WebSearch (`satellite-replay-consumer.ts:307-310, 341`). A new required field breaks every observation fixture (`additionalProperties: false`), and re-recording needs a paid session and live web.
- O3d: add the `network_id` compare to `build-providers.ts` (`build-pools.ts:1403` has it). A worker pastes copied entries into its own file, so it catches nothing here.

### Pitfalls

- R7: sandboxed network. "Your allowed domains start empty". `probe-source.ts` and `topic-facts.ts` fetch arbitrary hosts, and deploy scripts call Cloudflare and GitHub. The docs say the sandbox honors a bare `*` in a `WebFetch(domain:...)` rule and are silent on `-p` runs. Removed by a charting probe in a scratch consumer: one fetching script runs sandboxed in a forked worker. No paid launch.
- R8: home-folder reads. `~/.bun` and `~/.config/gh` are not on the documented readable list. Removed by the same probe: `bun` and `gh` run sandboxed. If not, add `allowRead` entries with the documented `~/` prefix, which is not machine-specific. A `..` form is not documented, so do not rely on one.
- R9: without `failIfUnavailable`, a machine missing `bubblewrap` or `socat` "runs commands unsandboxed". Removed by the key and a named operator step: install both and run CLI v2.1.314 or later.
- R10: legitimate reads outside the project (a local `tamdomasource` remote for `admin-factory-update`, the session scratchpad for Read). Removed by the probe.
- R11: sandbox off, or `excludedCommands`, reopens the Bash route. Item 1 alone covers only file tools. A states items 1 and 2 as one done-criterion.

Harness behavior A must prove at charting, on CLI 2.1.330: the keys bind forked-skill workers (`context: fork`, `agent: general-purpose`), `dangerouslyDisableSandbox` is ignored, and a worker's `cat ../<sibling>/file` and Read of the same path are both refused.

### Question the fork does not ask

The Destination says a worker reads "only inside its own network". Q3 says "its own consumer repo". The harness can hold the repo boundary. It cannot hold a per-network boundary inside one repo, because rules and sandbox are session-wide. #856 names "three sibling networks" without saying whether they were the same client's. Which boundary is the done-criterion?

### Leaf

`worker-read-scope`. Settings only. No fixture goes stale. No dependency on the Q1 leaf.
