# Design: identity-topic-rewrite

## Binding decisions, verbatim

### Identity fit
Verbatim from [identity-fit](../../../chart/satellite-identity-spread/forks/identity-fit.md) `## Taken`:

2026-10-21, A's pick in autopilot (not an operator answer).

Q1 1a. Reason: removes the trade frame at its one source with no new input, mapping or model stage; matches the report's "or stays neutral". Records must still differ from each other in reader purpose. Rejected: 1b coverage debt and filtered-pool exhaustion (A,B,C); 1c niche words are not niche fit (C); 1d adds a model contract and invented-expertise risk (B,C), kept as the next step only if 1a's records come out interchangeable; 1e schema change across frozen-persona readers, out of scope (C).

Q2 2a. Reason: the per-record, per-niche judgment is the check #284's proof lacked, and recording today's pool failing it shows the check has teeth. Rejected: 2b already passed the broken pool; 2c rejected by the earlier lock. C's standing fixture is not taken: a mechanical fixture cannot judge fit (B). Standing dissent: C prefers a standing fixture.

### Deployed persona keep (consumed)
Verbatim from [deployed-persona-keep](../../../chart/satellite-identity-spread/forks/deployed-persona-keep.md) `## Taken`:

2026-10-21, A's pick in autopilot (not an operator answer).

1a. Reason: one rule removes the whole class (any future pool or rule edit) and states the replan lock in code instead of relying on pools never changing. Rejected: 1b turns a data fix into an operator stop on every deployed network; 1c keeps dead pool copies and multiplies with every edit. Standing dissent: none recorded; B proposed the regression, C was not asked (focused check at leaf review).

2026-10-21 correction, A's pick in autopilot after [leaf review B](../slots/leaf-review-B.md) F4, F5 and [leaf review C](../slots/leaf-review-C.md) D1, D2, D3:

1. No distinct persona-changing replan path exists: the network-plan CLI takes only config, control root, artifact root and time, and a snapshot is attached only in update mode (`site-draws.ts` `previewSiteDraws`). The cited replanned-site test is an update with no snapshot (B,C). The replan path is therefore a fresh plan, which never consults a snapshot and draws as today. The leaf builds no new replan lever (A, C's first option).
2. The recorded identity ids of snapshot-covered affected sites are reserved before any fresh identity draw, so an earlier fresh site never takes a later kept site's identity; unchanged draws stay unchanged where no reserved id is hit (B F5).
3. A snapshot-covered site whose configured `business_name_override` differs from its recorded `business_name` halts naming the site; silent ignore hides operator intent and silent honouring breaks the replan lock (C D2, A agrees).
4. A recorded persona that does not parse under the current persona schema halts with a named error naming the site; today the same site already halts `PLAN_DRIFT` after its redraw, so this is no regression (C D3, A agrees).

### Other chart decisions

Excluded: [name-rule](../../../chart/satellite-identity-spread/forks/name-rule.md) and [name-allocation](../../../chart/satellite-identity-spread/forks/name-allocation.md) belong to sibling-name-distinct. The deployed-persona-keep mechanism is owned by the deployed-persona-keep leaf; this leaf only relies on it.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Criterion 1 is judged by a thinking reviewer against the three named niches, not by a banned-word list (earlier lock). The base-pool judgment is the red-first record for this data bug.
- Criteria 2 and 3 use the repo's existing bun tests at the generator entry and `prepare-briefs.ts`, inside the cheap `checks`. Criterion 3 runs real code with no model: the brief copy is deterministic.
- No model launch, outside call, browser, secret or live run. A live content replay adds no evidence about record text, since the record is copied verbatim.

## Leaf architecture

- Owned: `.claude/skills/arch-define-entity/data/editorial-identities.json` text fields, and tests under `.claude/skills/arch-define-entity/` and `.claude/skills/write-satellite-content/` that prove criteria 2 and 3.
- Unchanged: `identity_id` values, record order, `_schema_version`, `persona.schema.json` identity shape and length bounds, `selectEditorialIdentity`, `assertIdentityPoolFits`.
- Consumers of the record text: `prepare-briefs.ts` `briefJson`, `verify-network.ts` chrome repair brief, `generate-satellite-tokens.ts`. Each copies or reads the text without parsing its words; Open for the plan: confirm none matches on old wording.
- Existing tests that assert old record text are false expectations; delete or update them with the reason.
- Exclusions: names (sibling-name-distinct), snapshot staging (deployed-persona-keep), `archetypes.json` cells, paths under `issues/`.
