# Plan: lookup-tools-webfetch

Debate: off (`debate: "no"`). Direct synthesis from brief + design + live surfaces.

## Decisions

- D1: Document-fetch becomes an agent-chosen lane. `orchestrator.md` and `browser-default.md` state the choice (WebFetch, honest plain HTTP, or connectors/browser-automation); DOM interaction, screenshots, rendered state stay on the connector; personal-browser MCP, UA spoofing and direct engine use stay banned.
- D2: `default-browser-policy.ts` loses the WebFetch-only instruction lane: `scanInstructionTextFile` is deleted and its two call sites (`collectInstructionSurfaceFiles`, the merge into violations) go with it. `scanTextFile`, negation/historical handling and `scanMcpTools` are untouched.
- D3: `webfetch-prescription.md` becomes an allowed fixture (kept, no longer asserted as a violation); `webfetch-guidance.md:1`'s stale prohibition is removed; `scan-snapshot.json` is re-recorded without the two prescription entries.
- D4: `WebSearch` and `WebFetch` are appended to `tools:` and `allowed-tools:` on the named skills, to `allowed-tools:` on meta-batch-slot-1..10 and the `make-batch-slots.sh` template line, and the `_template/SKILL.md`/`parallel.md` allowed-tools rules gain a lookup-tool clause.
- D5: `subject_identity` is a new top-level handoff field `{name, installed|planned, version|api_revision, links, unavailable: string[]}` per lookup subject. Producers resolve it once — prep writes it into the manifest for `create`, gate authors it into the repairs envelope for `repair` — and `batchHandoffJson` copies it from `HandoffFields` into the handoff. Consumers see it rendered by `context-build.ts` next to the `docs:` block. Extra envelope keys already pass through `parseRepairsEnvelope`, and `validate-handoff-schema.ts` has no unknown-key rejection, so no schema change is needed; `handoff-schema.md` documents the field.
- D6: Worker turn shape is `one parallel read stage → lookup rounds as needed → one write stage`, with `Turns:` = 2 + lookup rounds and no fixed lookup cap. `dev-assemble-batch/SKILL.md`'s Context7-only lookup-turn paragraph is generalized to WebSearch/WebFetch (Context7 remains available through its connector contract) and `parallel.md`'s two-turn wording is updated the same way.
- D7: The criterion-3 proof runs through `launchSkillSession` with `skipPermissions: false` against the trusted consumer `.temp/proof-34b/consumer` (reused, not rebuilt inside the proof — `createAcceptanceConsumer` refuses a dirty worktree, so the proof runs after the leaf commit, or the consumer is synced by the acceptance rebuild when one runs). Child pin: `claude-sonnet-5-5`, effort `high` — the sonnet-group slot shape.
- D8: Checksums are regenerated last: `default-browser-policy.ts` edits change `.claude/hooks/checksums.json` entries; regenerate only after all hook-tree writes (lesson 2026-09-13).

## Read first

- `docs/reference-index.md` — area entry points.
- `brief.md`, `design.md` — binding scope.
- `.claude/workflow/orchestrator.md` :67-73 (Browser Access tiers), `.claude/docs/browser-default.md` :19-24, :36-45, :95-119.
- `.claude/hooks/infrastructure/default-browser-policy.ts` :225-270 (`scanTextFile`, `scanInstructionTextFile`), :395-415 (scan merge).
- `.claude/hooks/tests/default-browser-policy.test.ts` :45-160 and fixtures `.claude/hooks/tests/fixtures/browser-policy/`.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (`HandoffFields`, `batchHandoffJson`, `createBatchItems`), `batch-lane.ts` (`emitHandoffs` :151, `create` :247, `repair` :347, `loadDeclaredBatches` :216), `repairs-envelope.ts` (pass-through `raw`), `context-build.ts` (`HandoffData` :59, docs block :239-250, `buildSlotRender` :306).
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `buildArgv` skipPermissions semantics), `lib/context-acceptance-consumer.ts` (CONSUMER_ROOT, dirty-worktree rule).
- `learnings/LESSONS.md` — checksums-last (2026-09-13), leaf artifacts in authoritative checkout (2026-09-13), bun install before checks (2026-10-05).

## Waves

### Wave 1 — independent surfaces (up to 3 units)

- U1 — Policy unban. Owns: `.claude/workflow/orchestrator.md`, `.claude/docs/browser-default.md`, `.claude/hooks/infrastructure/default-browser-policy.ts`, `.claude/hooks/tests/default-browser-policy.test.ts`, `.claude/hooks/tests/fixtures/browser-policy/{webfetch-prescription.md? (scanner-positive/.claude/docs/), webfetch-guidance.md, scan-snapshot.json}`. No doc beyond the two named.
- U2 — Tool declarations. Owns: `arch-create-analytics-config/SKILL.md` (tools :15, allowed-tools :20), `dev-build-astro/SKILL.md` (tools :9, allowed-tools :244), `dev-cf-workers-deploy/SKILL.md` (allowed-tools :12), `dev-assemble-batch/SKILL.md` (allowed-tools :9), `meta-batch-slot-1..10/SKILL.md` (:9 each), `_shared/scripts/make-batch-slots.sh` :24, `_template/SKILL.md` :139-141. No doc beyond the named.
- U3 — Worker turn shape + rendering. Owns: `dev-assemble-batch/SKILL.md` :55-61, :84; `orchestrator/parallel.md` :82, :306-308; `context-build.ts` (`HandoffData` + render of `subject_identity`); `handoff-schema.md` (field row). Shared test resource with U4: `context-build` and handoff fixtures — U3 owns the render half, U4 owns the emit half; they touch disjoint files, so they share the wave.

### Wave 2 — handoff transport (depends on D5 interface from U3's plan, not its files)

- U4 — `subject_identity` transport. Owns: `batch-size-fit.ts` (`HandoffFields`, `batchHandoffJson`), `batch-lane.ts` (`EmitOpts`, `create` manifest read, `repair` envelope `raw` read), `repairs-envelope.ts` only if validation of the key is added (preferred: none — pass-through stays). Prep-side guidance: `dev-build-astro/subroutines/prep/compute-batch-assignments.md` names the manifest field prep writes. Owns the emit-side tests in `batch-scripts.test.ts`/`batch-size-fit.test.ts`.

### Wave 3 — live proof (depends on all merged edits)

- U5 — Criterion-3 proof driver. Owns: `.claude/workflow/scripts/run-lookup-tools-proof.ts` (new) and the proof report under the leaf's evidence dir. Runs after U1-U4 land and commit: rebuilds or verifies `.temp/proof-34b/consumer` carries the new tool lists, launches (a) an `arch-create-analytics-config` session and (b) a `meta-batch-slot-6` (sonnet group, `claude-sonnet-5-5` + `effort: high` pin) dispatch of a `test-*-batch` worker whose `allowed-tools` includes WebSearch/WebFetch, each performing one real WebSearch + one real WebFetch of a docs page; records commands, session ids and outcomes in the report. Requires `bun install` in the worktree first (lesson 2026-10-05) and trust acceptance for the consumer path (operator action only if `checkConsumerTrust` throws).

## Interface

```yaml
# handoff top level, optional
subject_identity:
  - name: <package or publisher+product>
    resolution: installed | planned
    version: <exact installed/planned version> | api_revision: <revision>
    links: [<package/repo/homepage URLs>]
    unavailable: [<fact keys that could not be resolved>]
```

- Source for `create`: `manifest.subject_identity` (prep writes it after resolving the consuming project's package.json/lockfile).
- Source for `repair`: envelope `subject_identity` (passes through `parseRepairsEnvelope` raw; `repair` reads `raw.subject_identity`).
- Missing fact → `unavailable` entry; a boundary question the worker cannot answer returns to the owner, never a fabricated value.

## Verification map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (guidance unbans WebFetch; scan clean) | `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` | Instruction lane still flags WebFetch; fixture/snapshot drift | seconds | any edit in U1 |
| 2 (skills + slots declare tools) | `bun run contracts:verify` plus `grep -l "WebFetch" .claude/skills/{arch-create-analytics-config,dev-build-astro,dev-cf-workers-deploy,dev-assemble-batch,meta-batch-slot-*}/SKILL.md .claude/skills/_shared/scripts/make-batch-slots.sh` (13+ files) | Missing declaration; schema rejection | seconds | any edit in U2 |
| 3 (real WebSearch+WebFetch in both contexts) | `bun .claude/workflow/scripts/run-lookup-tools-proof.ts` against `.temp/proof-34b/consumer`; report records argv, session ids, observed tool calls | Tool denied or absent under `skipPermissions: false`; slot `allowed-tools` not carrying lookup tools | minutes | re-run after consumer rebuild or pin change |
| 4 (handoff carries subject facts, both modes; rendered) | `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` with new hand-written create+repair handoffs carrying `subject_identity`; `inject-context.ts` render check shows the section | Field dropped by emit; envelope pass-through broken; render missing | seconds | any edit in U3/U4 |
| 5 (worker log records 2 + lookup rounds) | dev-assemble-batch SKILL.md + parallel.md text change verified by `contracts:verify` and the U5 proof worker log `Turns:` line | Old "at most one" cap still taught | seconds→minutes (log line proven in U5) | U3 edits |

Also runs the leaf checks: `bun run hooks:parity` + `bun run contracts:verify` (configured `test`). No `merge_checks` pre-pass; `framework:verify` runs at merge per the command, not duplicated here.

## Doc checklist

Agent docs: `orchestrator.md` Browser Access; `browser-default.md` policy + verifier overview; `dev-assemble-batch/SKILL.md` Work block; `parallel.md` two bullets; `_template/SKILL.md` allowed-tools comment; `handoff-schema.md` field row; `compute-batch-assignments.md` manifest field note. Human docs: none — no operator-facing doc names these surfaces.

## Open limitation

`subject_identity` resolution quality lives in prep/envelope authors; this leaf transports and renders but does not verify fact correctness (that belongs to the excluded docs-identity leaf scope). If U5's consumer rebuild hits an untrusted path, the seat stops and records the operator action (run `claude` once at `.temp/proof-34b/consumer`, accept trust) rather than passing a permission-skip flag.
