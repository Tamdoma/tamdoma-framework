# Design: deployed-persona-keep

## Binding decisions, verbatim

### Deployed persona keep
Verbatim from [deployed-persona-keep](../../../chart/satellite-identity-spread/forks/deployed-persona-keep.md) `## Taken`:

2026-10-21, A's pick in autopilot (not an operator answer).

1a. Reason: one rule removes the whole class (any future pool or rule edit) and states the replan lock in code instead of relying on pools never changing. Rejected: 1b turns a data fix into an operator stop on every deployed network; 1c keeps dead pool copies and multiplies with every edit. Standing dissent: none recorded; B proposed the regression, C was not asked (focused check at leaf review).

2026-10-21 correction, A's pick in autopilot after [leaf review B](../slots/leaf-review-B.md) F4, F5 and [leaf review C](../slots/leaf-review-C.md) D1, D2, D3:

1. No distinct persona-changing replan path exists: the network-plan CLI takes only config, control root, artifact root and time, and a snapshot is attached only in update mode (`site-draws.ts` `previewSiteDraws`). The cited replanned-site test is an update with no snapshot (B,C). The replan path is therefore a fresh plan, which never consults a snapshot and draws as today. The leaf builds no new replan lever (A, C's first option).
2. The recorded identity ids of snapshot-covered affected sites are reserved before any fresh identity draw, so an earlier fresh site never takes a later kept site's identity; unchanged draws stay unchanged where no reserved id is hit (B F5).
3. A snapshot-covered site whose configured `business_name_override` differs from its recorded `business_name` halts naming the site; silent ignore hides operator intent and silent honouring breaks the replan lock (C D2, A agrees).
4. A recorded persona that does not parse under the current persona schema halts with a named error naming the site; today the same site already halts `PLAN_DRIFT` after its redraw, so this is no regression (C D3, A agrees).

### Other chart decisions

Excluded: [name-rule](../../../chart/satellite-identity-spread/forks/name-rule.md) and [name-allocation](../../../chart/satellite-identity-spread/forks/name-allocation.md) belong to sibling-name-distinct; [identity-fit](../../../chart/satellite-identity-spread/forks/identity-fit.md) belongs to identity-topic-rewrite.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof is the repo's existing bun tests through network-plan's real CLI or exported entry on a temporary artifact root with a snapshot tree, inside the cheap `checks`. Criterion 1 is a bug fix: its test fails on the base commit with `PLAN_DRIFT` and passes after.
- No model, outside call, browser, secret or live run.

## Leaf architecture

- Owned: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (the persona step of the per-site loop and its staging into `checkDrift`) and its tests under `.claude/skills/arch-plan-satellite-network/test/`.
- State the change alters: for a snapshot-covered site the staged persona and persona log come from the snapshot, not from `generatePersona`. Consumers: `checkDrift` (compares staged files, now equal for persona), the later steps in the same loop that read `personaDoc` (`renderTemplate` outputs, schema, chrome plan, tokens) and the identity blacklist push. Open for the plan: which of those read the persona value and must read the recorded one.
- Open for the plan: how the persona log is kept or rewritten for a kept persona, given `checkDrift` also compares `01-persona/persona-log.json`.
- The keep rule applies only in update mode with a snapshot covering the persona; a fresh plan never consults a snapshot (correction 1) (A,B,C).
- `planSites` pre-reserves unaffected peers' identity ids today; kept sites' recorded ids join that pre-reservation (correction 2) (A,B).
- The kept persona is parsed with `persona-contract.ts` `parsePersona` before staging; a parse failure is the named halt of criterion 5 (A,C).
- Exclusions: name allocation and the name rule (sibling-name-distinct); identity record text (identity-topic-rewrite); paths under `issues/`.
