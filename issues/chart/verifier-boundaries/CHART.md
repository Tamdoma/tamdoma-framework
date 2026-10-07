# Chart: verifier-boundaries

## Destination
Build verifiers read the real producer artifacts (schema recommendations, sitemap routes, transport and visible copy, dist root) and pass correct builds while failing broken ones, and page assembly emits the JSON-LD the schema plan names (#169).

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `verifier-boundaries` (sources #166, #169, #170, #174):
  - `dist-root-binding`, blocked-by none
  - `schema-machine-plan`, blocked-by `dist-root-binding`
  - `verifier-function-repairs`, blocked-by `dist-root-binding`

## Spine

### Schema chain spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test lives under `.claude/hooks/tests/`, and its recordings and fixture project live beside it.

| Stage | Owner leaf | Runs as |
|---|---|---|
| producer: test-audit-technical-seo planning-local writes `schema-recommendations.md` with the marked plan | schema-machine-plan | replay of one real planning-local run recorded by this leaf (capture via the existing `launchSkillSession` headless launcher (`.claude/workflow/scripts/lib/session-trace.ts:197`) used by `.claude/workflow/scripts/run-context-acceptance.ts`, with `skipPermissions: false` (`--allowedTools Skill`, no skip-permissions flag), cwd the trusted consumer `.temp/proof-34b/consumer` with the framework's settings.json, and an effort-writing child model such as Sonnet 5.5 at a pinned effort, because a Haiku 4.5 child fails `checkChildTier` with effort-missing (B). Source, framework revision and date are saved with the recording) |
| shared reader: marked plan parsed into the typed plan | schema-machine-plan | real |
| parent injection: page-assembly prep reads the plan plus site, business and page facts and writes per-unit route schema facts into batch handoffs and context, counted in slot fit | schema-machine-plan | real |
| worker emission: dev-assemble-batch writes Astro pages with JSON-LD from injected facts | schema-machine-plan | replay of one real assembly worker run on the injected handoff, recorded by this leaf with the same launcher settings and capture fields (B) |
| build and publish: real `astro build` of the fixture project, completed-build record and `dist_root` published | schema-machine-plan (wires the stage, using dist-root-binding's merged code) | real |
| finalize: page-assembly-finalize verifies built route output | schema-machine-plan | real |
| live verifier: `verify-schema-conformance.js` with the plan and `dist_root` | schema-machine-plan | real |
| repair dispatch: a planned-route failure becomes an assembly repair handoff carrying injected facts | schema-machine-plan | real (the repair worker's output is not replayed. The criterion is the dispatched handoff) |

Rule owner: schema-machine-plan owns the plan definition, the shared reader and the injected fact shape. dist-root-binding owns the build record and `dist_root` reader, which this spine imports. No other leaf owns a stage. A later leaf that changes a stage's code adds its change to this spine.

## Forks taken
- [Schema recommendation format](forks/schema-format.md): one marked machine plan inside schema-recommendations.md read by one shared reader; parent injects per-unit schema facts so assembly emits JSON-LD (#169); plain repairs and form verdicts stop blocking (1a).
- [Canonical dist root](forks/dist-root.md): inputs.dist_root bound to the completed build, named errors, no fallback or rebuild (2a).

## Open forks
None.

## Fog
None. #169 moved into forks/schema-format.md (Round 23: emission owner known, delivery by parent injection).

## Off route
- #174 empty-TMPDIR host branch: not reproduced (B X10).
Handed off 2026-10-07
