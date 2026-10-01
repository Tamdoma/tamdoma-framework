Slot B, independent fork round, under 12 minutes. Do not edit repository files except the output file. Do not modify any consumer repo; read-only git commands only (no fetch into consumer repos, no checkout). Write to exactly:
/home/ivan/Work/infra/tamdoma/framework/issues/chart/legacy-update-adoption/slots/first-adoption-B.md

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/legacy-update-adoption (read INTAKE.md, CHART.md, forks/first-adoption.md, forks/shim-arguments.md, forks/split.md). Do not read A's work beyond those files; slots/map-*.md are shared prior work and allowed.

Question (forks/first-adoption.md Q1): Which older framework generations adopt the snapshot updater automatically, and from what trusted history?

Carries: Lock Q6 (issues/closed/framework-update-snapshot/snapshot-updater/design.md): each consumer runs its current updater one last time; forwards stay one more release; no bootstrap. Lock Q37 (issues/closed/update-ownership/file-ownership/design.md:10,90): automatic recognition from published releases; the operator never writes or selects the marker. Never weaken --overwrite into an ownership bypass or fabricate a marker.

Context: the runner's markerless path (.claude/skills/admin-factory-update/scripts/run-factory-update.ts:16,300-322,488-545) trusts a HEAD tuple only if it appears on release first-parent history from incoming back to genesis b8026b2b. Seven local markerless legacy consumers: /home/ivan/Work/*/{Arimed,flexadur,360Wellness,corporate-site,north-fork-radiance,clinique-la-roya,SafiraMD} (find exact paths). Stopsol at /home/ivan/Work/personal/Stopsol already migrated manually.

Give: options per generation with cost, your recommendation, pitfalls, and any measurement you can make read-only (for example which consumer generation merges main vs release, how many of a consumer's owned-path tuples appear in main first-parent history vs release history). Cite file:line and measured numbers. Short.
