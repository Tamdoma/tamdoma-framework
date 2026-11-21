# Chart: design-lane-runs

## Destination

Six design-lane faults fixed in the framework so a design run finishes on its own: Fable-pinned design workers dispatch on their own slot (#734), finalize writes its underscore-named notes (#735), a Markdown/YAML design-system audit ends complete with no screenshots (#736), a `const` alias of `document` counts as the motion driver (#737), the resolver keeps a producer's not-yet-created output path (#741), and mockups use one `mockups/[project]/` layout with the content gate reading the prep handoff (#733).

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks

- [seed decision #734](forks/seed-decision-734.md): taken at import
- [seed decision #735](forks/seed-decision-735.md): taken at import
- [seed decision #736](forks/seed-decision-736.md): taken at import
- [path-resolution](forks/path-resolution.md): A's picks: one `mockups/[project]/` layout; the gate reads the prep handoff and its own assignments/state inputs; producers' output paths declared `path_class: write-destination`
- [checks-and-proofs](forks/checks-and-proofs.md): A's picks: `const` document alias only; free guard-boundary proof for #734; hook proof for #735; recorded consumer run for #736; modelFamily recorded only
- [charting-proofs](forks/charting-proofs.md): P1-P7 observed on main 2026-11-19

## Open forks

none

## Fog

## Off route

- Nine live-pin tests and recorder opus mentions (#734 map): recorded only.
- effort-guard.ts `modelFamily` misses `fable` (seed-decision-734 Findings): non-blocking, C dissents.
- Resolver writing an AMBIGUOUS draft without the key; validateSpecPath at draft time; orchestrator wiring of phase_handoff_path from walk history; dropping inputs.output_path for outputs.deliverable_dir (path-resolution Taken).
- `_?` on category and shared deliverable patterns (checks-and-proofs Taken).
- agent-ledger.test.ts:211 depends on readdir order (fails on tmpfs); main checkout's CRLF kit finalizer; fork-terminal-stop.test.ts "p12-missing-list" load flake (charting-proofs P6).

## Pending steps

none

## Mode record

- mode 2026-11-19T13:10:38Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/c9971871-f9dc-47c4-bc19-10c72da8d210.jsonl: on full autopilot (signposts: A); handed design-lane-runs, completion-log-stops, test-run-fixes, satellite-ops-fixes, operator-network-spread, area-facts-in-context, review-copy-cost; consultants B fw-slot-b claude claude-fable-5-2 medium, C fw-slot-c agy gemini-4-neon-high high (door-created); instructions: operator door message 2026-11-19 verbatim in INTAKE.md (notify w-framework t1xw after each handoff; slot A claude claude-opus-5-5 medium in each handed index)

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-19`
- signposts: A — original in issues/chart/design-lane-runs/forks/signposts.md
- route: lifecycle
- picks: path-resolution and checks-and-proofs taken by A (standing dissents: C on Q2 hop superseded, C on #737 1b, C on modelFamily Fix bar)
- finding: seed-decision-734 modelFamily, non-blocking, recorded
- handoff review (A's under full autopilot, 2026-11-19T13:48:41Z): tree issues/open/{fable-design-pins, underscore-deliverable-names, impeccable-html-captures, motion-document-alias, resolver-keeps-output-path, one-mockup-layout}, one standalone issue each, repo framework, lifecycle route, slot A claude claude-opus-5-5 medium in each ISSUE.md per the door message, no blocked-by (file overlap only: fable-design-pins and resolver-keeps-output-path both edit design-create-design-system/SKILL.md). Seed decisions #734, #735, #736 copied whole. Leaf review B, C folded (slots/leaf-review-{B,C}.md): halt narrowed to the flat directory, consumers propagate it; existing path_class reused and orchestrator-wrapper.test.ts narrowed; #736 guard case dropped and hunks quoted; #737 observer clause split; new proofs P2b, P3b, P3c, P5b, P6 clean worktree. Grants: none; no leaf needs a paid or live run, so need N1 is not consumed here. Live runs: none. Key parts: forks/charting-proofs.md P1-P7. Usage: chart-usage.ts A=119946, B=68405, C=unmeasured output, outcome partial. akrogon pull 31 open issues, preflight exit 0, akrogon status parses all six.
- recorded only: fork-terminal-stop.test.ts "p12-missing-list" load flake; agent-ledger.test.ts:211 readdir order on tmpfs.

Handed off 2026-11-19
