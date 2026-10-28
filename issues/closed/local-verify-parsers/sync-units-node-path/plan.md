# Plan: sync-units-node-path

Slot A synthesis from `brief.md` + `design.md` (Q5 5a). Serial-solo: one unit, no workers.

## Read-first

- `.claude/skills/_shared/scripts/batch-lane.ts` — `sync` line walker (to be replaced), `selectUnits`, `loadYaml`
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `unitStatus` (status authority, unchanged)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — `seedComplete`, `writeFixture`, `run`; existing sync indent-0/2 + fidelity cases
- `.claude/hooks/tests/batch-scripts.test.ts` — "sync marks units", "sync rewrites only status and updated lines", "binds status to the enclosing - unit_id:" cases
- `.claude/hooks/tests/batch-lane-rewrite.test.ts` — recorded `sync --units` tests 7/8
- `.claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch/artifacts/manifest.yaml` — real `members:` + `status:` manifest shape
- `.claude/skills/AREA.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/skills/write-content/subroutines/finalize/sync-manifest.md` — prose consumers (unchanged)
- `package.json` / `bun.lock` — `js-yaml` is a direct dep; `yaml` is only a vite peer, not installed

## Decisions

- **D1** Parse once with `yaml` `parseDocument(source)`; `doc.errors.length > 0` → `fail()` before any `writeFileSync`. `doc.toJS()` supplies the object form for `selectUnits` (replaces the `loadYaml` re-read); traversal uses the CST nodes for source ranges.
- **D2** Walk only root-map pairs: `units` (YAMLSeq) → each YAMLMap item → `unit_id`/`status` direct pairs. Never descend into nested collections (`members`, `fidelity_source`, …) — member `unit_id`s are unreachable by construction. `unit_id` resolved wherever it sits in the map (need not be first key).
- **D3** Patch each bound `status` scalar's value-token range (`node.range[0]..range[1]`) with `unitStatus(manifestDir, { unit_id })`; bound `updated` root scalar the same way with `'<iso>'`. Edits sorted descending by offset and spliced end→start so earlier ranges stay valid. Trailing comments and quotes preserved (outside the patched token). A unit map with no `status` pair is left untouched.
- **D4** Root `updated:` patched only when a root `updated` pair exists (missing is not added — design's open question answered: keep today's behavior; no reader needs it).
- **D5** Counts come from the bound root `units` pairs only (post-patch values; unselected rows keep their stored value). Never line-regex — that was the overcount source.
- **D6** `yaml` added as a direct dependency (`bun add yaml` → `package.json` + `bun.lock`). `js-yaml` stays for `loadYaml`/`yaml.load` used elsewhere.
- **D7** `unitStatus`, `selectUnits`, `fail`, `absPath`/`relPath`, `main` unchanged. CLI contract unchanged.

## Needed interfaces

- `yaml`: `parseDocument(string): Document`; `isMap/isSeq/isScalar(Node)`; `YAMLMap.items: Pair[]`; `Pair.key/value: Node`; `Node.range: [start, valueEnd, nodeEnd]`; `Scalar.value`; `doc.errors`; `doc.toJS()`. Verified live on yaml@2.x probe.

## Waves (serial-solo — one unit)

1. **U1 — sync rewrite + dependency** (`batch-lane.ts`, `package.json`, `bun.lock`): new direct dep, delete line walker, implement D1–D5.

## Checklist

- C1–C3 proofs below; affected docs: none — `AREA.md`, `parallel.md`, `sync-manifest.md` describe the contract (root units' status from `unit-outcomes.json`, `--units` scoping, counts), which the rewrite preserves; no prose change needed.

## Criterion proofs

Every proof command observes the real `batch-lane.ts sync` CLI over hand-written manifests and the real `unit-outcomes.json` store (`seedComplete` records through `evaluateAttempt`). Size: seconds each. Rerun trigger: any change to `batch-lane.ts` sync, `unit-outcomes.ts`, or the `yaml` dependency.

| Criterion | Test | Proof command | State before→after | Catches |
|---|---|---|---|---|
| 1: members before/after `status:`; `unit_id` not first key; member lines unchanged; counts over root units only | new test `sync binds a template unit status by node path past nested member unit_ids` in `batch-lane-fixtures.test.ts` | `akrogon run-check --name sync-tests -- bun test --test-name-pattern 'sync' ./.claude/hooks/tests/batch-lane-fixtures.test.ts` | manifest with `tpl-pre` (members→status), `tpl-post` (status→members), `plain` (path→unit_id→status), `nested.status: not-a-unit` → all three root statuses `complete`, member bytes unchanged, stdout `3 complete` | last-`- unit_id:` rebinding (design's deliberate break), indent binding, non-root status counted |
| 2: every byte outside root status values + root `updated` unchanged (comments, both indent styles) | same test (keep-filter byte compare + inline-comment asserts) + existing `sync uses the direct unit path with fidelity_source at item indent 0/2`, `sync rewrites only status and updated lines` | same + `akrogon run-check --name sync-scripts -- bun test --test-name-pattern 'sync' ./.claude/hooks/tests/batch-scripts.test.ts` | before/after differ only in status values + `updated` value token | whole-line rewrite eating trailing comments, js-yaml load+dump reformatting |
| 3a: `--units` still scopes | existing tests 7/8 (`batch-lane-rewrite.test.ts`, recorded state) | `akrogon run-check --name sync-rewrite -- bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts` | 6-unit recorded manifest: selected re-evaluated, others byte-kept | selection regression |
| 3b: unparseable manifest refused, file unchanged | new test `sync refuses a manifest that fails to parse and leaves the file unchanged` | same as C1 command (same file) | unterminated-quote manifest → exit 1, bytes identical | walker patching without a valid parse |

### Condition → decision trace (cases shown red at planning)

- "members before and after `status:`" (C1): D2 only reads direct pairs → member maps unreachable. Case: `tpl-pre`/`tpl-post` both seeded complete. **Red shown**: old walker leaves `tpl-pre` pending (`route: /m2/\n    status: complete` absent, check-new-sync-tests-red-1793151291165-1215969.log).
- "`unit_id` not its first key" (C1): D2 binds wherever it sits. Case: `plain` seeded complete. **Red shown**: old walker requires `- unit_id:` opener → stays pending (same log).
- "member lines unchanged" (C1/C2): D3 only emits ranges for direct `status` scalars. Case: inline comment + member byte assert.
- "counts over root units only" (C1): D5 counts bound pairs. Case: `nested.status: not-a-unit` must not appear in counts. Red under old regex (would print `1 not-a-unit`).
- "comments + both indent styles" (C2): D3 value-token patch. Cases: ` # stamp comment` after `updated` and `members: # inline comment` asserts + indent-0/2 fidelity tests.
- "parse errors refused before any write" (C3): D1 errors checked before `writeFileSync`. Case: `pe` manifest. **Red shown**: old code exits 0 printing `2 pending` after patching (same log).
- "`--units` scopes only listed root units" (C3): selection checked per bound pair. Case: existing test 7.
- "`updated` must carry a fresh timestamp" (D4): existing `updated:` regex asserts a new ISO value; no frozen expectation.
- `updated` when absent (D4): behavior preserved (not added) — no existing reader requires it; traceable: D4 emits no range when the pair is absent.

## Red records (at planning)

- `check-new-sync-tests-red-1793151291165-1215969.log`: template-bind test fails (`status: complete` after members absent; `plain` pending), parse-refusal test fails (exit 0, `2 pending`).
- Baseline green before leaf changes: `check-existing-sync-green-1793151019174-1196165.log`, `check-existing-sync-rewrite-green-1793151023587-1196577.log`, `check-existing-sync-fixtures-green-1793151030031-1197256.log`.

## Notes

- No credentials or `env` required (`env_names` empty); no live/model stage; no restart boundaries.
- `Test-Change` trailer: the test commit appends two cases to `batch-lane-fixtures.test.ts`; no existing expectation changed.
