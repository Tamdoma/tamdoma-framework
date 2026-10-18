# Slot B: blind fork map, satellite-current (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/satellite-current/INTAKE.md` (#188, #214) and its Agent findings. Open forks: `forks/drip-inputs.md`, `forks/ideation.md`. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules`, corrected by `sysmap-rebuttal-B.md` R2, R3. Related: `issues/chart/satellite-plan-fit/CHART.md` Off route line on update-path dilutor fit, and your own `satellite-plan-fit/slots/leaf-review-B.md` F5, F6. Repo at origin/main edf36f806.

Questions:
1. Stock and flows: for each drip engine input (both pools, banned list, site domains, per-site page inventory, network config, ledger), name the existing stock that already holds the same truth (ledger, control-root `satellite-network-config.json`, frozen pools from research, per-site IA or content files), and who writes it. Which inputs are a second copy of an existing stock, and which have no source at all?
2. Q-inputs: options are (a) a provisioning step that writes the declared files, (b) the engine derives from the existing stocks directly, (c) the engine reads the control-root config plus explicit `--network-config-path` and `--ledger-path` flags. What does each break or invite later (staleness of a copied inventory, two sources of truth)? The nonempty banned-list assertion (`run-drip-cadence.ts` near `:544`): legitimately empty or not?
3. Q-ideation: what production caller runs model ideation for new articles, refreshes and dilutor refreshes? The cadence SKILL forbids invoking Skill and calls the engine over Bash. Options: a model session the admin skill runs before the engine, a subroutine the cadence phase runs, or a labelled stub (B earlier: a stub does not resolve #188). Should the update-path dilutor fit judgment from satellite-plan-fit join this same producer? Name the existing capture machinery that can prove it for real, and its launch pin and flags, or say none exists.
4. Q-sensor: today's sensors pass canned fixtures and a hand-made network. What check would have caught "ten live sites, the cadence cannot run"?
5. Any further fork, pitfall or wrong target.

Cite path:line for every claim. Run only read-only or disposable local probes. Write to `issues/chart/satellite-current/slots/forks-map-B.md`. Do not edit repo files. Do not open, grep or list `.env*` files (use `--exclude='.env*'`), and skip `.spec/orchestrator`.
