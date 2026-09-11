# Intake: hooks-selftest-green

## Scope
Destination: `bun run hooks:selftest` exits 0 on main so it can move from `advisory` to `checks` in `issues/config.yaml`. One issue, one leaf, unless the operator splits the actor policy out.

## Provenance
- Operator: 2026-09-12 /chart-issues note
- Legacy path: issues/open/user-phase-agent-transcription.md

## Source: operator 2026-09-12
fix the two failing test-phase-actor cases so hooks:selftest can become blocking. import the reports about hooks. Use slot b

## Source: issues/open/user-phase-agent-transcription.md

# Seeded Issue

## Observed Behavior

During the `info-gathering` phase (actor `user`) of the `local-business-website` blueprint, the operator asked the orchestrator to read the client's raw notes in `/.spec/shared/business/from-client/` and transcribe them into the structured business files. The Write and Edit tools were refused by the `user-phase-write` gate for every path under `/.spec/shared/business/`. Bash heredoc and `cp` writes to the same folder were inconsistently gated: a `cat > README.md` heredoc and `cp` of photos went through, a Python heredoc was refused as an "opaque nested interpreter", and `sed -i` renames went through. The orchestrator ended up staging the files in the scratchpad and handing the operator a `cp` command to run by hand, twice.

The same session also hit the browser policy: any `node .../browser-core.mjs` call chained with another command, or prefixed with an environment variable, is refused as `raw-browser-core`, even though the connector doc shows exactly that entrypoint. Launching a headless Chrome with `--remote-debugging-port` for the CDP path is refused as `chrome-debug-launch`, so the only sanctioned live-browser route is the operator's own Chrome, which was not running with debugging. The render path worked, but full-page capture was capped at the viewport height.

## Expected Behavior

An operator instruction is user action. When the operator explicitly asks the orchestrator to populate user-owned business data from material the operator supplied, the write should be allowed, or there should be a sanctioned way for the operator to delegate that phase's writes. The gate should be consistent across tools: if Write is refused, Bash writes to the same path should be refused too, and vice versa.

The browser connector's documented invocation should pass the browser policy without needing the call to be the sole command on the line. Headless render should support true full-page capture.

## Where It Happened

Consumer project bootstrapped today. Hooks involved: `user-phase-write` in the orchestrator work validator, the spec Bash mutation classifier, and the browser policy. Skill context: blueprint phase `info-gathering` with `actor: user`.

## Reproduction Context

Fresh project, blueprint selected, phase index 1. Operator says "take the notes in from-client and put them where they belong". Every Write to `.spec/shared/business/**` is refused. Repeats on every project that starts with client-supplied notes rather than the operator typing files by hand. Workaround: stage in scratchpad, operator runs `cp`.

## Urgency

Medium. It does not corrupt state, but it turns the most common first step of every website project into a two-hop manual copy and forces the orchestrator to either break the hook contract via Bash or hand the work back. It also leaves the Bash lane as an accidental bypass, which is worse than either a clean allow or a clean block.

## Recommended Direction

Treat phases with `actor: user` as operator-delegable: the gate allows agent writes when the operator has explicitly instructed the transcription in the current turn, or the phase declares a `delegable: true` flag. Make the Bash classifier and the Write gate share one path decision so they cannot disagree. For the browser policy, match the connector entrypoint anywhere in the command rather than requiring it to be the whole line.

## Grounding Anchors

- `.claude/hooks/validation/validate-orchestrator-work.ts` — emits `user-phase-write` for any agent write under `/.spec/shared/business/` while the phase actor is `user`
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — classifies Bash mutations into `.spec/`; allowed `cat >` and `cp`, refused a Python heredoc
- `.claude/hooks/infrastructure/browser-policy.ts` — `APPROVED_COMMANDS` requires the browser-core call to be the entire command; `CHROME_LAUNCH_PATTERN` refuses `--remote-debugging-port` launches
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — documents `node "$ENTRY" <op>` as the invocation, which the policy only accepts in its bare form
- `.claude/workspaces/website/blueprints/local-business-website.md` — Phase 1 `info-gathering` declares `actor: user`

## Detected Overlap

- seed:activate-workspace-ordering — shared: .claude/hooks/validation/classify-spec-bash-mutation.ts
- seed:declared-output-window-blocks-versioning — shared: .claude/hooks/validation/classify-spec-bash-mutation.ts, .claude/hooks/validation/validate-orchestrator-work.ts
- seed:orphaned-refactor-consumers — shared: (directory only)
- seed:script-firing-unverified — shared: .claude/skills/_shared/subroutines/connectors/browser-automation.md

## Agent findings
See slots/map-merged.md and slots/map-rebuttal-B.md. Six failures in four files: test-phase-actor (2) and test-user-phase-gate (2) from the actor flip in 485c6835e; test-parallel-execution-mandate (1) from the batch/batch-writer declaration in the same commit; test-input-manifest-vocabulary (1) from the font-setup project_path path-class change in 9df4cffb8. The transcription report is imported here because it is the probable motive for the actor flip; its Bash-classifier and browser-policy complaints are separate hooks defects (B rebuttal R1).
