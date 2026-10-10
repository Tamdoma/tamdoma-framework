# Sub-brief 4 report — gate-route-binding U4

Commit: 47228c1e77c021992b3363fefd5b9b2c316c6eb5
Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-route-binding-u4

## Changed files and reasons

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — Commands section rewritten to the gate-list contract: read `verification-gates.json`, run `gates` in file order (file order is run order), skip `enabled: false` and non-bound routes, run each gate as its own `bun .claude/skills/dev-build-astro/<script>` Bash invocation (added the one-invocation-per-gate sentence after a recording showed a batched jq loop defeating attribution), substitute `${key}` from handoff inputs/outputs and `${dist_root}` from `<project_path>/.build-published.json` `built_root`, unbound placeholder halts with `GATE_INPUT_UNBOUND`. Grep checklist kept under "Manual checklist commands"; `verify-metadata-boundary.js` / `verify-content-specimen.js` explicitly labeled subroutine checks, not gate-list entries. "Hook-Enforced Gates" bullets updated: `phases` bullet replaced by route-binding semantics (`GATE_ROUTE_UNDECLARED`, `GATE_ROUTE_UNRESOLVED`, `GATE_BINDING_CONFLICT`), `enabled` flag, `${key}`/GATE_INPUT_UNBOUND binding, `${dist_root}` freshness rule (`GATE_DIST_ROOT_FOREIGN_BUILD`), mockup-prefix corrected to fixture-self-test-only.
- `.claude/docs/validation.md` — two stale "Development gate" rows (nav-closure, schema-conformance) restated as build-gates bound to the build-producing routes.
- `.claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts` — record driver: copies the trusted consumer wholesale into the lane-dedicated `.temp/proof-34b/consumer-u4`, syncs worktree `.claude`/`.spec` sources over it, stages `test/mpa-navigation` at `.temp/gate-route-binding/project` (bun install + bun run build), seeds `.env`, `.page-map.json`, and `.indexability-intent.json` (the page-assembly-finalize outputs the build-verify gate list reads), writes a real handoff (route build-verify, mode direct, no `dist_root` input), launches via `launchSkillSession` (claude-sonnet-5-5, effort medium, skipPermissions false), and writes meta.json, session.json, child-transcript.jsonl, commands.json, handoff.json, worker.log.md, gate-output.txt.
- `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/` — the recorded run: session `d15ab9a1-0412-4c09-8e04-33dead9cd38a`, one forked `dev-build-astro` dispatch (child model claude-opus-5-5), 12 verify invocations — all 11 enabled build-verify gates in file order plus the metadata-boundary subroutine check — worker log PASS.
- `.claude/hooks/tests/gate-route-binding-replay.test.ts` — blocking replay in `hooks:selftest`: artifact completeness, no invoked verify script absent from the gate list (subroutine verifiers excepted per the doc), enabled route-bound gates ran exactly once each in list order, composition-coverage < architecture-compliance ordering, commands.json mirrors the transcript-derived list.

## Real run evidence

- Dispatch: `Skill dev-build-astro .temp/gate-route-binding/handoff.json` inside `.temp/proof-34b/consumer-u4`, captured via hook captures + subagent transcript by `session-trace.ts` (the spine-lane launcher; skipPermissions: false, hooks fully active — the child was hook-blocked on an undated log name on the first attempt, proof hooks run).
- Gates ran from `verification-gates.json` in file order, each a separate Bash call: default-404, composition-coverage, data-granularity, markdown-leak-dist, h1-meta-content, motion-coverage, page-map, archetype-intent, nav-closure, analytics-id-presence, script-execution. All PASS. Disabled by registry: architecture-compliance, sitemap-shape, consent-lifecycle, schema-conformance.
- `${dist_root}` bound from `.build-published.json` `built_root` refreshed by the child's own `npm run build` (built_at 2026-10-07T23:42:33Z > dispatch opened_at).
- Worker log: `2026-10-07-build-verify.md` → `worker.log.md`, status PASS.

## Deviation from the brief (approved by parent)

The brief names `.temp/proof-34b/consumer` as the trusted consumer. A concurrent proof lane (session 98964f5b, design-create-components) deleted `.temp/gate-route-binding/` and `.temp/hook-capture/` mid-run on the shared consumer — the second recording's dispatch succeeded but its capture evidence was destroyed. On parent approval the recording uses a lane-dedicated wholesale copy at `.temp/proof-34b/consumer-u4` (same pattern as consumer-spine); `meta.json` records the consumer path. The copy's active workspace is `trace/`, so the handoff `output_path` is `trace/gate-route-binding-mpa`; the real build root stays `project_path`.

## Tests run

- `bun test --isolate ./.claude/hooks/tests/gate-route-binding-replay.test.ts` — 5 pass, 0 fail.
- `bun run hooks:selftest` — 2294 pass, 0 fail (155 files).
- `bun run hooks:typecheck` — clean.
- Direct gate dry-runs against the staged fixture during staging validation: all 11 enabled gates exit 0 after seeding `.indexability-intent.json`.

## Known limitations

- The blocking-replay test asserts structure and set/order of the recorded commands; it does not re-execute gates (replay is offline by design).
- `commands.json` argv splits the literal command line; shell variables resolved inline by the child (e.g. none in this recording) are recorded as written.
- The consumer-u4 copy pins the proof-34b consumer at copy time; later changes there are not picked up unless the copy is re-seeded (the record script re-syncs worktree sources on every run).
