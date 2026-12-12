# Consumer install

## Question

### 1 · How should a client project start a script that reads keys?

20 launch lines in 16 files tell agents to run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local <script>`. Nothing says what `<framework>` is, so workers search the disk for it (#1038). What replaces the line, and which lines stay because only the framework's own developers run them?

### 2 · What should a client project get instead of the framework's own tests?

`bun run hooks:verify` fails in a client project (#1037), because the framework's own tests run against the client's files. Assume the operator will answer N3 (stop shipping them) either way later. What exactly leaves the release on a yes, what breaks when it leaves, and what is worth doing before the answer or on a no?

### 3 · Should `contracts:verify` judge skills the client wrote?

`meta-create-blueprint` tells a client's agent that `bun run contracts:verify` must pass. It applies the framework's own model and effort list to every skill in the folder, so a client with one skill of its own cannot pass.

### Carries

- Signposts 1a (fix where it is made, remove the guard), 2a (close dead reports), 3a (keep a settled rule unless its reason no longer applies): forks/signposts.md.
- N3 is the operator's alone and pending. No seat answers it.
- Operator: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on." "you don't have to refix what's already been actually fixed". No full test suite while charting. No visible window.
- Already landed from chart verify-signal, out of scope here: the `CLAUDECODE` leak, the byte-freeze test, the spaces-in-path preload.
- The launch line was A's own autopilot pick (issues/chart/domain-lane/forks/early-check.md Q1), not operator words, so signpost 3a applies to it and A may change it.

## Findings

Facts on main 833d2601be, 2026-12-10, A:

- The flag's history: before 30235bd8ad, `arch-plan-satellite-network` ran `bun --env-file=<framework>/.env` alone and the deploy runners ran plain `bun`. Bun stops loading `.env` and `.env.local` by itself once any `--env-file` is given, so the single flag is what hid the project's keys in #602. The fix added two more flags to every line.
- Bun 1.4.5, scratch folder with dummy files: plain `bun p.ts` and the three-flag form print the same values, `.env.local` winning. With `NODE_ENV=test`, plain `bun` skips `.env.local` and the flags do not.
- No install on this machine has a linked `.claude` folder (46 checked), so the case `<framework>` was written for does not occur here.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `formatCheckpointApprovalCommand` prints the same three flags, and two cases in `resolve-gate.test.ts` pin them.
- The release ships 21,909 files. About 18,200 (72% of the bytes) are tests, fixtures, recordings and learnings.
- `.claude/workflow/scripts/lib/consumer-exclusions.ts` already lists "committed paths a consumer must never materialize", used only by the framework's own consumer-like test runs. `release-build.ts` `RELEASE_DROPS` does not use it.
- `bunfig.toml` ships and preloads `.claude/hooks/tests/harness/spec-sandbox-preload.ts` for every `bun test`.
- No Shopify blueprint was ever tracked in this repo (`git log --all`). #1037 calls them shipped; they are the client's own.
- `meta-create-extension/subroutines/finalize/write-definition.md` runs `.claude/hooks/tests/test-extension-verify-gates.ts`, which does not exist on main.
- `contracts-verify.test.ts` T68 already runs the model and effort list against the live tree, and `contracts:verify` runs it again.

Merged notes: slots/consumer-install-merged.md. Blind notes slots/consumer-install-{A,B,C}.md, rebuttals slots/consumer-install-rebuttal-{B,C}.md.

- A's probes, Bun 1.4.5, dummy files, 2026-12-10: from a subfolder plain and flagged forms both find nothing; a bunfig like the shipped one changes nothing; `NODE_ENV` is unset in an agent's shell.
- C's runtime import of hooks/tests in `default-browser-policy.ts` is a path string, not an import.

## Charting proofs

- Operation: Bun loads the project's key files by itself. Command: `bun p.ts` in a scratch folder holding dummy `.env` and `.env.local`. Version Bun 1.4.5, 2026-12-10. Result: both values read, `.env.local` winning, the same as with the three flags. Cleanup: scratch folder, left to the session. Limits: dummy names, not a client repository; with `NODE_ENV=test` plain `bun` skips `.env.local`. Free, so no budget.

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a.

1a. Every line a client's agent or operator runs becomes plain `bun <script>`, with no key-file flag, and the approve command the checkpoint refusal prints loses its three flags too. Decided by signpost 1a. Reason: Bun reads `.env` then `.env.local` from the project root by itself. Naming any file switches that off, which is what hid keys in #602. It replaces the three-flag launch rule, A's own pick of 2026-11-12 (domain-lane early-check Q1), whose reason was a linked `.claude` folder that no install here has (signpost 3a). Lines only a framework developer runs (recording captures, ia-spine capture, live probes) stay. Cost: the hosting ledger keys must be in the client's own `.env`. Avoids: a path nobody can resolve; a safety stop on a `.env` path in a command. The key setup doc says where keys live.
   Rejected: 1b keep the two project flags (repeats Bun's default); defining `<framework>` (no such place in an install); a wrapper (new code).

```
1a  bun script ──> Bun reads .env, .env.local ──> runs
1b  bun + 2 file names + script ──> same files ──> runs
```

2a. #1037 moves to its own chart, consumer-tests, which waits on N3 (operator). On a yes the release stops shipping the framework's tests, using the list in `consumer-exclusions.ts`. Nothing is built before the answer. Decided by signpost 1a.
   Rejected: 2b make the tests pass at every client.

```
2a  wait for N3 ──yes──> tests leave the release
                └─no───> new round
2b  patch the tests ──> patch again next release
```

3a. `meta-create-blueprint`'s checklist keeps `bun run contracts:verify`, and passes when it names nothing about the new blueprint. `meta-create-extension`'s check names a file that does not exist; it gets the same sentence for the new extension. Decided by signpost 1a. Cost: a client still sees lines about its own skills.
   Rejected: 3b a client mode in the checker (about 10 lines and a second way to run); deleting the step (it caught real missing routes in a client's blueprints).

```
3a  run check ──> read lines about my blueprint ──> done
3b  run check ──> client? ──> shorter check ──> done
```

Standing dissent, B: 3b. A check that always ends red teaches agents to ignore it, so a real missing route gets missed.
