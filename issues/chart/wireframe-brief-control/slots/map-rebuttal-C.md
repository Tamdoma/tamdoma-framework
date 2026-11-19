# Map rebuttal: wireframe-brief-control (slot C)

## Picks accepted
- **F1 (O1):** no disagreement.
- **F2 (sidecar only):** no disagreement (one missing gate fact below).
- **F5 (#714):** no disagreement.
- **Leaves (no blocked-by):** no disagreement.

## Disagreements with A's proposed picks

### 1. F3: `claim_records` rewriting `required_topics[].source` to `{kind: client_fact, ref}` breaks #722 T1 grouping, crashes on `.md#heading`, and is vacuous on `.md` files
- **Fact & evidence:**
  1. `writer-follows-spec/forks/seed-decision-722.md:24` (locked T1, 2026-11-19): `"Topics that share a source.ref are one subject: the first entry names it and the rest are its points."`
  2. `arch-create-wireframe/scripts/verify-section-traceability.ts:131-138` (HEAD 2026-11-19): for any non-`facts/trust.yaml` `client_fact` ref, `resolve` checks only `existsSync(full)` when there is no `#key`, and calls `readYamlFile(full)` when `#key` is present.
  3. `arch-create-wireframe/scripts/assemble-wireframes.ts:143` (HEAD 2026-11-19): card topics currently carry `{kind: consensus|rare, ref: '<read>#<topic>'}`.
- **Concrete consequence if built as proposed:**
  - Two distinct hosted claim topics in one section citing `business/info.md` receive the exact same `source.ref`, so #722 T1 tells the writer to collapse them into one subject and treat the second topic as a sub-point of the first.
  - Any model writing a markdown anchor (e.g. `business/info.md#facts`) fails `SOURCE_UNRESOLVED` / YAML parse error in `resolve`, while bare `business/info.md` passes `existsSync` even when `business/info.md:26` marks `"family-owned"` unverified (false confidence).
  - Overwriting `source` erases `<read>#<topic>` card provenance from the page brief.
- **Fix:** Do not overwrite `required_topics[].source` in assembly (keep `{kind: consensus|rare, ref: '<read>#<topic>'}`). Either drop `claim_records` from the sidecar schema and log record backing in `finalize` `## Decisions` (signpost 3a), or if kept on sidecars for audit only, check `ref` without mutating `PageBrief` `source` and restrict `#key` to `.yaml` files.

### 2. F4: Dropping the `card.required_topics` sub-point ban filter leaves self-contradictory briefs on operator bans
- **Fact & evidence:** `assemble-wireframes.ts:136-145` (HEAD 2026-11-19) filters `section.topics` by `!view.banned.has(topic)`, then appends `...(view.card.get(topic)?.required_topics ?? [])` unchecked. `kit/contracts.md:290` states `"Operator entries win over evidence"`.
- **Concrete consequence if built as proposed:** Relying solely on `topic-card` (a model stage) to never put a claim in a sub-point fails both when the model misses a split and whenever an operator bans any sub-point via `overrides.yaml` `prohibited_topics` (e.g. `upfront pricing`, `heat`, `response time`). Assembly emits a brief that simultaneously bans the phrase (`prohibited_topics`, `reason: operator`) and requires it (`required_sections[].required_topics`), and `verify-section-traceability.ts` PASSes it.
- **Fix:** Filter `card.required_topics` against `!view.banned.has(sub) && !operatorRequired.has(sub)` in `assemble-wireframes.ts:144` (1-line deterministic guard; signpost 2a).

### 3. F6: Deferring U5 (`winners_with: 0`) forces a second paid `capture-wireframes.ts` re-record later
- **Fact & evidence:** `finalize/pool-stems.md:60` (HEAD 2026-11-19) is already edited and re-recorded via `capture-wireframes.ts` in the #712 leaf (signpost 4a); Buffalo `counts.yaml` (2026-11-19) shows `winners_with: 0, inconclusive: true` topics (`DIY versus professional ant control`) hosted because `punished: false`.
- **Concrete consequence if built as proposed:** Recording U5 separately costs a second prompt edit to `pool-stems.md:60` and a second paid stage-6 model re-record later; no disagreement on U1-U4.

## Missed / misstated facts in merged notes
- **RC6 overstates Buffalo `business/info.md`:** Buffalo `business/info.md:10` (read 2026-11-19, under `## Facts`, sourced to operator Ivan Juras 2026-11-09) explicitly records `"Founded: May 2022 as this company; Robert Mettal and his team bring over 15 years of individual pest control industry experience"`. The 2026-11-18 QA run (`2026-11-18-buffalo-wireframing-qa-fixes.md:261`) kept `"15+ years of experience, founded 2022"`, matching `:10` rather than misreading `## Unverified claims` (`:25,29`).
- **Missing gate on route `targeted` (F2 / #713):** `arch-create-wireframe/verification-gates.json:28` (HEAD 2026-11-19) registers `section-traceability` only for `routes: ["finalize"]` (confirmed in Buffalo log `2026-11-18-buffalo-wireframing-qa-fixes.md:294`: `"run-verification-gates.ts runs no gate on route targeted"`). Without adding `"targeted"` to `section-traceability.routes` in #713, `targeted/apply-change` runs lack blocking gate enforcement via `run-verification-gates.ts`.
