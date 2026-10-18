# Slot B: blind fork map, emdash-live-adoption (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/emdash-live-adoption/INTAKE.md` (#232) and its Agent findings. Open fork: `forks/adoption-path.md`. Locks: `issues/chart/emdash-cms/CHART.md` (runtime-shape, deploy-runtime "one Worker"). Carry: `issues/chart/form-uploads/forks/emdash-scope.md` Taken. Dependency chart just decided: `issues/chart/emdash-launch/CHART.md` and its `forks/*.md` Taken (launch-inputs and admin-csp transferred, fresh-bringup, launch-recovery and d1-location held for grants). Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md`. Repo at origin/main 77cde526f.

Questions:
1. Stock and flow: on a live site, which stocks does adoption change (deploy.yaml runtime and review mode, the Worker serving the domain, custom domain attachments, build triggers, canonical/SITE, Access)? Which change before conversion or acceptance is proven? Cite path:line.
2. Q1 candidate Worker: what does the smallest supported adoption path look like using existing machinery (launch with a different worker name, go-live custom-domain attach, static Worker build pause)? What already exists for moving custom domains between Workers (cite deploy-core go-live code), and for rollback? Which locks must be amended, and how narrowly?
3. Q2 attach: options (a) reopen admin-select-extensions past the attach point for emdash-cms only, (b) a dedicated adoption entry or blueprint, (c) mini-blueprint learns extension phases. What does each invite later (other extensions, blueprint drift)?
4. Is any part of this chart local-only (no live proof needed) and independent of emdash-launch's held leaves, so it can transfer now? For example the preflight config write moving after conversion (#232 consequence 5), or refusal guidance.
5. Outside calls needing a real proof (custom domain detach/attach between Workers, Access on a candidate workers.dev, rollback), with the identity each needs.
6. Any further fork, pitfall, wrong sensor or target, and the leaf split with dependencies.

Cite path:line for every claim. Read-only or disposable local probes only. Write to `issues/chart/emdash-live-adoption/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
