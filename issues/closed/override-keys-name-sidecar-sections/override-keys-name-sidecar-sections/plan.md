# Plan: override-keys-name-sidecar-sections

Slot A, plan.synthesis, 2026-11-19. Base `a8cf0aa87` (`AKROGON_BASE`). Worktree `/home/ivan/.akrogon/worktrees/framework/override-keys-name-sidecar-sections`.

## Read first

- `docs/reference-index.md` (IA spine entry, line 11)
- `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 6 (restart boundary and re-record triggers, line 167)
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts` `staleOverrides` (line 137), `stemOverrides`, `sectionPatterns`, `readSidecars`
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` line 79 (call), `operatorTopics`, `operatorSection`, `pageSection`, stem brief `kept.map`
- `.claude/skills/arch-create-wireframe/scripts/check-prep.ts` lines 16-17
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` `operatorEntry`, lines 237-238
- `.claude/skills/arch-create-wireframe/kit/contracts.md` line 35 (§Sections) and line 292 (§Overrides)
- `.claude/hooks/tests/ia-spine.test.ts` stage 6 helpers (`handSet`, `writeSidecars`, `wfPaths`, `checkPrep`, `assemble`, `gateRun`) and `[wf-c11]`
- `learnings/LESSONS.md`: no lesson about wireframe overrides, sidecars or stage 6 (searched `wireframe|override|sidecar|ia-spine|stage 6`). Gap, nothing cited.

No credential, grant, paid call or live system. `akrogon status` shows no `Missing:` lines and the design names no variable.

## Decisions

- **D1** `staleOverrides(overrides: Overrides, pages: readonly RouteFactsPage[], sidecars: ReadonlyMap<string, Sidecar>): string[]` in `wireframe-scripts.ts`. It computes the library ids itself from `sectionPatterns()` (passing preloaded ids is out of scope) and the stem set as route-facts stems plus sidecar keys (stem validity unchanged). Return shape unchanged: `<stem>` or `<stem>.<field>.<id>`.
- **D2** For key K, `own(K)` = the section ids of every sidecar whose `stem` is K or whose `base_stem` is K. Nothing else counts: not other stems' sidecars, and not K's base stem's sidecar when K is a split stem. That follows seed point 1 to the letter.
- **D3** `required_sections` ids are checked against the library ids only. `prohibited_sections` ids and `required_topics` keys are checked against library ∪ own(K).
- **D4** An unknown stem key returns `[K]` and skips its section ids.
- **D5** Callers make the one call `staleOverrides(overrides, pages, sidecars)`:
  - `assemble-wireframes.ts:79`: keeps `patterns` for `operatorSection`.
  - `check-prep.ts:16-17`: `staleOverrides(readOverrides(layout.overrides), pages, readSidecars(args.wireframes))`. Drops the `stems` variable and the `sectionPatterns` import.
  - `verify-section-traceability.ts:237-238`: drops the `stems` variable. `patterns` stays for `resolve`.
  - Each caller keeps its own `OVERRIDE_STALE` formatting.
- **D6** (Open for the plan, answered.) A `required_topics` key naming a sidecar section reaches the briefs by sidecar id, not through the pattern map. `operatorTopics(section.id)` is merged in the stem brief `kept.map` and in `pageSection` for the page brief. `operatorSection`, the only `patterns.get(...)!` lookup, runs only for `added`, which comes from `ov.required_sections`. D3 keeps that library-only, so the `!` precondition holds. No assembly change is needed. `[wf-c13]` asserts the operator topic in both briefs.
- **D7** The gate's `operatorEntry` already resolves `overrides.yaml#<K>.required_topics.<id>` through `entry.required_topics?.[id]`, and a prohibited ref through `entry.prohibited_sections`. No gate change beyond D5. `[wf-c13]` asserts gate PASS on the applied briefs.
- **D8** Edits to `kit/contracts.md`:
  - §Sections (line 35): two vocabularies. The library ids are what `required_sections` may add. A stem's sidecar section ids are also valid for `prohibited_sections` and `required_topics`.
  - §Overrides (line 292): names the prep gate, `assemble-wireframes.ts` and `verify-section-traceability.ts`. Stem keys are checked against the route-facts stems plus the sidecar stems. `required_sections` ids are checked against the library ids. `prohibited_sections` and `required_topics` keys may name any section id of the stem's sidecars (its own, or a split sidecar whose `base_stem` is the stem). An unknown stem reports the stem alone. A failed key halts `OVERRIDE_STALE: <file>: <key>`, exit 1, nothing written.
- **D9** Stage 6 recordings are not re-recorded in this leaf (locked by the design). No recording holds an `overrides.yaml`, which I checked with `find .claude/hooks/tests/fixtures/ia-spine -name overrides.yaml` (no hits). So the recorded `prep-gate` step (`PREP_OK`) and the replayed briefs do not change. The README re-record trigger (arch-create-wireframe prose, `check-prep.ts`) is met only literally. This is an open limitation that claims-need-a-record's re-record covers.
- **D10** The new test is `[wf-c13]`, because `[wf-c12]` already exists. One test proves criteria 1 and 2 at all three callers.

## Interfaces

```ts
// wireframe-scripts.ts (RouteFactsPage and Sidecar are already imported)
export function staleOverrides(overrides: Overrides, pages: readonly RouteFactsPage[], sidecars: ReadonlyMap<string, Sidecar>): string[]
```

This body, used for the planning reds, met every case:

```ts
const library = new Set(sectionPatterns().keys());
const stems = new Set([...pages.map((page: RouteFactsPage) => page.stem), ...sidecars.keys()]);
return Object.entries(overrides).flatMap(([stem, entry]): string[] => {
  if (!stems.has(stem)) return [stem];
  const own = new Set([...sidecars.values()].filter((sidecar: Sidecar) => sidecar.stem === stem || sidecar.base_stem === stem).flatMap((sidecar: Sidecar) => sidecar.sections.map((section) => section.id)));
  const named = (id: string): boolean => library.has(id) || own.has(id);
  return [
    ...(entry.required_sections ?? []).filter((id: string) => !library.has(id)).map((id: string) => `${stem}.required_sections.${id}`),
    ...(entry.prohibited_sections ?? []).filter((id: string) => !named(id)).map((id: string) => `${stem}.prohibited_sections.${id}`),
    ...Object.keys(entry.required_topics ?? {}).filter((id: string) => !named(id)).map((id: string) => `${stem}.required_topics.${id}`)
  ];
});
```

The comment above the function is updated to match D2-D4.

## Waves

Serial-solo: one wave holding one unit. A implements it with no workers.

### Wave 1

- **U1** override keys name sidecar sections
  - Owns:
    - `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts`
    - `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts`
    - `.claude/skills/arch-create-wireframe/scripts/check-prep.ts`
    - `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`
    - `.claude/skills/arch-create-wireframe/kit/contracts.md`
  - Shared test resource: `bun test ./.claude/hooks/tests/ia-spine.test.ts`. Temp dirs only, no live fixture.
  - Depends on: the committed test commit (`[wf-c13]`).
  - Checklist:
    - [ ] D1-D4 in `staleOverrides` (criteria 1, 2)
    - [ ] D5 at the three callers (criterion 1)
    - [ ] D8 in `kit/contracts.md` §Sections and §Overrides (criterion 3)
    - [ ] `bun run hooks:typecheck` clean
    - [ ] the full ia-spine suite green (criterion 4)

Docs:
- Agent doc `kit/contracts.md` changes (D8).
- These stay accurate unchanged: their "stem or section id no longer exists" wording still describes the check. `SKILL.md:247`, `subroutines/prep/plan-units.md:115`, `subroutines/finalize/pool-stems.md:88`, `subroutines/finalize/section-traceability.md:58`, `verification-gates.json:21`.
- No human doc is affected.

## Criteria, observations and proofs

Proof command for criteria 1, 2 and 4: `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`. It runs in seconds (the base had 131 pass, the new case takes about 1.5 s). Rerun it when `staleOverrides`, any of the three callers, the stage 6 helpers or the stage 6 recordings change. No model or outside stage runs.

### C1: sidecar ids apply, stale ids halt, at all three callers

- **Boundary.** The CLI processes `check-prep.ts`, `assemble-wireframes.ts` and `verify-section-traceability.ts --json`, spawned on a hand Buffalo set. The set is `handSet` with ants, bees, wasps and mosquitoes, with `/mosquitoes/buffalo-ny` split to `service-location-seasonal`.
- **Sidecar sections added.** `pest-facts` goes on the `service-location` sidecar and `season-facts` on the split sidecar. The test asserts neither is a library id.
- **Before (base).** prep exits 1 with `OVERRIDE_STALE … service-location.required_topics.pest-facts` and `… prohibited_sections.season-facts`.
- **After, applying.** Two variants keyed on the base stem `service-location`:
  - `required_topics.pest-facts` + `prohibited_sections: [season-facts]`
  - `required_topics.season-facts` + `prohibited_sections: [pest-facts]`

  For each variant: prep exits 0 with `PREP_OK` and sidecars present (the rerun case). Assemble exits 0. The operator topic sits on the named section in both the stem brief and the page brief. The prohibited id is absent from the stem brief and the stem list and present in `prohibited_sections`. The gate exits 0 with PASS.
- **After, halting.** Each key gets prep exit 1, assemble exit 1 with the `wireframes/` snapshot unchanged, and gate exit 1. Each caller's output has exactly one `OVERRIDE_STALE` line, and that line names the key. The keys:
  - typo `service-location.required_topics.pest-fact`
  - typo `service-location.prohibited_sections.pest-fcts`
  - `location.required_topics.pest-facts` (another stem's sidecar has it)
  - `service-location-seasonal.prohibited_sections.pest-facts` (only the base sidecar has it)
  - `service-location.required_sections.pest-facts` (non-library)
- **Product failure caught.** The operator cannot target a real sidecar section (#714 Buffalo `pest-facts`). Or a typo or foreign id slips through and the brief silently misses the operator's intent.
- **Test.** `[wf-c13]` in `.claude/hooks/tests/ia-spine.test.ts` stage 6.
- **Red on base.** `check wf-c13-red-base: 1 …/implementation/check-wf-c13-red-base-1795057708906-512981.log`, which shows `error: prep with sidecars present, service-location: required_topics pest-facts, prohibited_sections season-facts`, two `OVERRIDE_STALE` lines, Expected 0, Received 1. The earlier `wf-c12-red-base` logs were a dependency-less run and a run under the clashing label. They are superseded.
- **Green on the temporary D1-D5 implementation.** `check wf-c13-temp-impl: 0 …/implementation/check-wf-c13-temp-impl-1795057753004-557332.log` (wf-c11 and wf-c13 pass, 139 expects). That implementation was discarded before the test commit.

Conditions checked. Each was shown red by a temporary edit on that implementation, run with `-t wf-c13`. All edits were discarded.

| Condition | Decision | Case | Red (temp edit → output) |
|---|---|---|---|
| Only K's own and split sidecars count, not every sidecar | D2 | `location.required_topics.pest-facts` halts | v1, every sidecar counted → `prep location.required_topics.pest-facts` Expected 1 Received 0 (`check-wf-c13-v1-union-all-sidecars-1795057767962-582622.log`) |
| `required_sections` stays library-only | D3 | `service-location.required_sections.pest-facts` halts | v2, checked against sidecar ids → `prep service-location.required_sections.pest-facts` Expected 1 Received 0 (`…v2-required-sections-sidecar-1795057769384-584793.log`) |
| A split sidecar's ids count for its base stem key | D2 | variant 1: `prohibited_sections: [season-facts]` on `service-location` applies | v3, `base_stem` clause dropped → prep Expected 0 Received 1 (`…v3-no-base-stem-1795057770094-587036.log`) |
| The base relation is one-way (a split key does not see base sidecar ids) | D2 | `service-location-seasonal.prohibited_sections.pest-facts` halts | v4, symmetric → Expected 1 Received 0 (`…v4-symmetric-base-1795057771369-588031.log`) |
| Prep sees the sidecars on a rerun | D5 | applying variants at prep | v6, prep passes `new Map()` → prep Expected 0 Received 1 (`…v6-prep-no-sidecars-1795057773339-593389.log`) |
| Assemble passes the sidecars | D5 | applying variants at assemble | v7, `new Map()` → `assemble, …` Expected 0 Received 1 (`…v7-assemble-no-sidecars-1795057787465-621570.log`) |
| Gate passes the sidecars | D5 | applying variants at the gate | v8, `new Map()` → gate Expected 0 Received 1 (`…v8-gate-no-sidecars-1795057788231-622591.log`) |
| Assemble halts before any write | D5 | halting keys at assemble, snapshot unchanged | v9, throw disabled → `assemble service-location.required_topics.pest-fact` Expected 1 Received 0 (`…v9-assemble-no-check-1795057789150-623953.log`) |
| The gate reports the stale key | D5 | halting keys, gate line count | v10, gate ignores stale keys → `gate service-location.required_topics.pest-fact` Expected length 1 Received 0 (`…v10-gate-no-check-1795057790169-625701.log`). Gate exit 1 alone is no proof: stale overrides also cause `SOURCE_UNRESOLVED`. |

"Nothing written" is traced, not a new decision. `assemble-wireframes.ts` throws at line 80, and every write sits in the final loop after all inputs are read. D5 keeps the throw in place, and v9 shows the snapshot assertion depends on it.

### C2: an unknown stem key prints one line, for the stem only

- **Boundary.** The same three CLIs. Overrides: `{no-such-stem: {prohibited_sections: [pest-facts], required_topics: {no-such-section: [...]}}}`.
- **Before.** Three keys are reported (the stem plus two section ids).
- **After.** Each caller prints exactly one `OVERRIDE_STALE` line, naming `no-such-stem`, with no `no-such-stem.` key. Prep and the gate print one line per key. Assemble prints one joined line.
- **Product failure caught.** Noise lines send the operator to fix ids under a stem that does not exist.
- **Test.** `[wf-c13]`, last halting case.
- **Red.** v5 (unknown stem also reports its `required_topics` ids) → `prep no-such-stem` Expected length 1 Received length 2 (`…v5-unknown-stem-ids-1795057772778-590470.log`). On base the run stops earlier at C1's applying case. Base code reports all three keys (see the old `staleOverrides` body).
- **Size and rerun trigger.** Same as C1.

### C3: contract text

The reviewing seat reads `kit/contracts.md` §Sections and §Overrides against D8. No test: it is prose.

### C4: suite green, recorded stage 6 cases unchanged

- **Proof.** `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` exits 0 on the implementation head with 132 tests (131 base + `[wf-c13]`).
- **Observation.** The recorded stage 6 replays (`replayFrom`, which compares the briefs snapshot to `wireframes/<case>/run`) pass with no fixture change. The leaf diff touches no file under `.claude/hooks/tests/fixtures/`, which `git --no-pager diff --stat "$AKROGON_BASE"...HEAD -- .claude/hooks/tests/fixtures` shows (empty).
- **Size.** Minutes or less.
- **Rerun trigger.** Same as C1.

## Notes for review

- The brief and the design agree. No conflict.
- Open limitation (D9): the stage 6 recordings meet the README re-record trigger only literally and are not re-recorded here.
- The test commit adds a case to an existing test file. It carries `Test-Change: .claude/hooks/tests/ia-spine.test.ts plan.synthesis — added [wf-c13] stage 6 case; no existing expectation changed`.
