# Design: plain-bun-launches

## Binding decisions, verbatim

### Consumer install (issues/chart/consumer-install/forks/consumer-install.md)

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

Excluded here: 2a, owned by chart consumer-tests.

### Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: this leaf removes text and code and adds none. Criteria 1, 4 and 5 are read. Criteria 2 and 3 are shown by the kept cases that already run those commands, changed to the new form; no new case. A case whose only subject was the flag is deleted with that reason.

## Held disagreements

- Not a decision, the decision stands. Against 3a: B says a check that always ends red in a client project teaches agents to ignore it, so a real missing route gets missed. Raised by B, 2026-12-10. State: A's pick under autopilot kept it.

## Leaf architecture

Owned:

- `.claude/skills/admin-satellite-approve/SKILL.md` `## Process`.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` `## Route init`: the launch line and the paragraph after it that says which file supplies which key.
- `.claude/skills/dev-cf-domain-purchase/SKILL.md` `## Validation Checklist` (the launch-line item goes) and `subroutines/phases/` `dry-run-availability.md`, `per-network.md`, `per-site.md`, with the sentences beside each line about which file wins. (B)
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` and `subroutines/phases/` `per-network.md`, `per-pitch.md`, `per-site.md`.
- `.claude/workspaces/seo/satellite-network/runbook.md`: the approve command, and the hosting ledger command in the network config bullet, which a client reads. `.claude/skills/_shared/libraries/hosting-ledger/cli.ts`: its header comment shows the same command.
- `.claude/docs/secret-env-operator-setup.md` `## Satellite Network Registrar Tokens`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `formatCheckpointApprovalCommand`: the flags, `frameworkRoot`, the comment inside it and the flag sentence in the comment above it go. (B,C)
- `.claude/hooks/tests/resolve-gate.test.ts`: the case that runs the printed command stays and loses its three flag assertions. The spaced-path case goes: the printed command no longer holds a path.
- `.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts`: the `.env.local` case runs plain `bun`. The "later env file wins" case goes: it tests Bun's flag, which no line uses. `runCheck`'s `envFiles` option goes with them, and so do the trailing comments about the launch rule.
- `.claude/skills/meta-create-blueprint/SKILL.md` `## Validation Checklist` and `.claude/skills/meta-create-extension/subroutines/finalize/write-definition.md` `### Step 4: Verify`, plus the last item of its `## Validation`, which names the same verifier. (B)

Consumers of what changes:

- `formatCheckpointApprovalCommand`'s output is run by the operator's main session from the project root, so the relative script path and Bun's own key loading both hold.
- Bun skips `.env.local` when `NODE_ENV` is `test`, and `bun test` sets that for its children. An agent's shell does not set it. The check-domains case must start its child without it.
- `contracts:verify` must stay in the release for criterion 5 to hold. Chart consumer-tests, which may trim the release, records that. (C)
- Known cost of 3a: each run of `contracts:verify` in a client project appends one ledger line per finding (`contracts-verify.ts` `appendFindingLines`). (C)

Stays, only a framework developer runs it: `.claude/**/recordings/**`, `.claude/hooks/tests/fixtures/ia-spine/`, `hosting-ledger/live.test.ts`, `admin-emdash-fleet/test/live-probe.ts`, `dev-cf-workers-deploy/test/live/`, `integrations/lens/scripts/prove-mockup-video.ts`, and fixtures.

Excluded: what `contracts:verify` checks (3b rejected); the framework's own tests in client projects (chart consumer-tests); `.env.example`.
