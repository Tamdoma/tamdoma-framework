# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned; material fuzz: none.

### C1 — Scope is one optional key on the existing `client_link` object, defaulting to `page`

- Recommendation: add `scope` with values `page` and `site` to the planned client link, absent meaning `page`.
- Evidence: `.claude/skills/write-network-link-plan/link-plan.schema.json:properties.pages.items.properties.client_link` declares `position` as the only placement dimension and sets `additionalProperties: false`, so every new dimension is a deliberate schema edit and no plan can carry scope today.
- Smallest safe change: one optional enum property on `client_link`, plus the reader treating absent as `page`. Existing plans validate unchanged because the key is not in `required`.
- Verify: `bun .claude/skills/write-network-link-plan/test/fixture.ts` passes with a scope-less fixture and a `scope: "site"` fixture.

### C2 — Home-page-only is blocked by `client_link` being required per page, not by a missing scope value

- Recommendation: make `client_link` optional on a page rather than inventing a `home-only` scope token.
- Evidence: the same schema lists `client_link` in the per-page `required` array, and `.claude/skills/write-network-link-plan/subroutines/prep/select-eligible-pages.md` step 8 assigns a position to *every* page, so "one client link per page" is a structural invariant of both schema and planner.
- Smallest safe change: drop `client_link` from the per-page `required` set, and give `select-eligible-pages` one branch that emits no `client_link` for non-selected pages. Home-page-only is then "the home page carries a link, other pages carry none" — expressible with no new vocabulary.
- Verify: `bun .claude/skills/write-network-link-plan/test/fixture.ts` with a home-only fixture: exactly one page carries `client_link`, `anchor_summary` totals 1.

### C3 — The audit is surplus-blind, which is the actual green-on-broken defect

- Recommendation: fix the gate by counting rendered instances, not by re-unitizing the plan.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:evaluateClientLink` fails only on `planned_page_missing`, `rendered_anchor_missing`, and `planned_position_mismatch`; it computes `matchingAnchors` and then tests `matchingAnchors.length === 0` and `.some(...)`, so a page rendering the client link ten times, or a body-planned page also carrying a site-wide footer copy, is indistinguishable from a correct page.
- Smallest safe change: compare `matchingAnchors.length` against the instance count the page's scope implies and add one `MissingClientLink.reason` value for surplus; `checkLinkPayload` already renders `missing` into `details` and halts on non-empty, so the halt path needs no change.
- Verify: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` with a fixture whose `dist` carries a footer link on a body-planned page — `check-link-payload` must fail, where it passes today.

### C4 — Shared-chrome realization is a build fact the plan cannot observe, so it is detected at audit time

- Recommendation: reject recording shared-chrome realization at plan time; detect it against `dist`.
- Evidence: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:injectClientLink` appends a per-page `<footer>` block to that page's own body, so the in-repo weaver emits exactly one footer instance per planned page and never shares chrome. The site-wide footprint enters later: `.claude/skills/dev-build-astro/SKILL.md:shared_inputs` lists `layout_components` as an input shared across every page route, which is the layer that can carry a client link outside the plan's accounting.
- Smallest safe change: none at plan time. The scope field of C1 states intent; C3's instance count is what observes realization, and `dist` is the only surface where the plan and the layout chrome are both visible.
- Verify: `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` still asserts per-page footer emission after the scope field lands — the weaver's behavior is unchanged by this leaf.

### C5 — The intra-site repetition dimension is a new check id in the existing per-site registry, not a new mechanism

- Recommendation: add it as an ordinary per-site check.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:perSiteCheckIds` enumerates eleven per-site checks and none measures intra-site outbound repetition; the repetition-shaped scripts in that folder (`network-content-overlap-pairwise.ts`, `network-dom-structural-pairwise.ts`, `network-url-slug-jaccard.ts`) are all cross-site pairwise, and `check-cross-site-content-overlap-deferred.ts` is cross-site by name. Searched surfaces: that script folder, `.claude/skills/test-audit-satellite-network/subroutines/validation/`, and the check table in that skill's `SKILL.md`.
- Smallest safe change: one id in `perSiteCheckIds`, one dispatch arm beside `checkLinkPayload` in the `runNamedCheck` chain, one six-line `scripts/check-<id>.ts` wrapper matching `check-link-payload.ts`, one `subroutines/validation/<id>.md`, and one row in `SKILL.md`.
- Verify: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the new id appears in the per-site readiness checks and fails a fixture whose pages repeat one outbound target beyond threshold.

### C6 — Pre-deploy execution needs no new gate wiring

- Recommendation: do not build a separate pre-deploy hook for the new dimension.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts` documents its halt-code set as the union of every per-site check, and `audit-core.ts:runCli` routes `per-site` through `runPerSite`, so membership in `perSiteCheckIds` is what makes a check run in the per-site pass. Deploy is a separate skill (`dev-cf-pages-deploy`), so a halting per-site check already blocks publication.
- Smallest safe change: rely on C5's registry entry; record the halt code in the `run-per-site.ts` header comment alongside the existing list.
- Verify: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` per-site run halts with the new code and writes no deploy artifact.

# Recommended Direction

Add `scope` to `client_link` and make `client_link` per-page optional, then make the audit count rendered instances against that scope and add one per-site repetition check. The weaver is not edited.

# Simpler Alternative

Fix only the audit (C3 and C5) and leave the plan schema alone: a surplus-counting gate already turns the reported green-on-broken case red. Rejected — it detects the site-wide footprint but leaves home-page-only inexpressible, which is deliverable 1. Taken partially: it is the correct execution order, C3 before C1.

# Checklist

- Ground first: `link-plan.schema.json` `client_link` and the per-page `required` array; `audit-core.ts:evaluateClientLink`, `checkLinkPayload`, `perSiteCheckIds`, `runNamedCheck`; `select-eligible-pages.md` steps 3-8; `content-weaver-contract.ts:injectClientLink`.
- Add optional `scope` enum to `client_link`; absent reads as `page`. Basis: C1.
- Remove `client_link` from the per-page `required` array and add the no-link branch to `select-eligible-pages`. Basis: C2.
- Count `matchingAnchors` against the scope-implied instance count; add the surplus reason. Basis: C3.
- Leave `injectClientLink` unedited; assert the existing per-page footer behavior still holds. Basis: C4.
- Register the intra-site repetition check id, wrapper script, subroutine doc, and SKILL row. Basis: C5.
- Record the new halt code in the `run-per-site.ts` header comment. Basis: C6.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | What the placement scope vocabulary is | An optional `scope` key on `client_link` valued `page` or `site`, absent meaning `page` | `additionalProperties: false` makes any new dimension explicit, and an absent-defaults key keeps every existing plan valid with no migration | If scope is encoded by widening the `position` enum instead, position and scope become one axis and a body-position site-wide link is inexpressible | C1 |
| F2 | How home-page-only is expressed | By making `client_link` optional per page, not by a scope token | The blocker is the per-page `required` entry and the planner's assign-every-page loop, not a missing enum value | If a `home-only` token is added instead, the schema still requires `client_link` on every page and the planner still assigns one, so the token is unenforced metadata | C2 |
| F3 | Whether shared-chrome realization is recorded at plan time or detected at audit time | Detected at audit time against `dist` | The weaver emits per-page footers and the site-wide footprint enters at the Astro layout layer, which the plan never sees | If recorded at plan time, the plan asserts a realization fact it cannot observe and the gate stays green when the layout changes | C4 |
| F4 | How planned-versus-built is made comparable | By counting rendered instances per page against the scope-implied count | The current check tests only presence and one position match, so surplus instances are invisible | If the plan is instead re-unitized into site-level totals, a per-page position mismatch stops being detectable | C3 |
| F5 | Where the intra-site repetition dimension lives | A new id in `perSiteCheckIds` with the standard wrapper, subroutine doc, and SKILL row | Per-site membership is what makes a check run before deploy, and eleven checks already follow this exact shape | If it is built as a standalone script outside the registry, it never runs in the per-site pass and cannot halt publication | C5, C6 |

## Outside Frame

Doc/code tension: the brief's acceptance criterion assumes shared-chrome footer realization exists in the weave step, and `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:injectClientLink` shows the in-repo weaver appending a per-page footer instead. The reported symptom is real but originates at `dev-build-astro`'s `layout_components`, which this leaf does not own. C4 keeps the leaf's response inside its scope by detecting the footprint rather than editing chrome.

The intra-site repetition threshold value is not decided here. It is a configured number in the shape of `.claude/skills/test-audit-satellite-network/data/jaccard-threshold.json`, and picking it is data, not a fork.

## Rebuttal Addendum

### Rebuttal Round 1

**A1 (`b-F1`) — conceded on the unit, contested on the migration scope.** A `page-set` scope carrying explicit slugs cannot live on a per-page record, so my F1 flat `page | site` enum cannot express the form this brief's interview locked; b-F1's top-level placement unit is the right home and C1 is superseded on that point. Three consumers b-C1 does not price. `anchor_summary` is a required root object counted by `anchor_type`, so one site-wide placement makes its total non-derivable from `pages` and b-C1 states no derivation rule (`.claude/skills/write-network-link-plan/link-plan.schema.json:$defs.anchorSummary`). The audit reads `page.client_link.url` and `.position` non-optionally over `plan.pages`, so a scoped plan that omits the page-level link throws inside the existing check before any new check runs (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:plannedClientLink`). And "new scoped plans omit page-level `client_link`" requires dropping `client_link` from the per-page `required` array (`.claude/skills/write-network-link-plan/link-plan.schema.json:pages.items.required`) — which is exactly the a-F2 change b contested at row A4. b-F1 cannot land without it.

**A2 (`b-F3`) — the fork is false; both halves are owed.** C4 rejected plan-time recording because the plan cannot observe realization. That is an argument against the plan asserting a *built* fact, not against it declaring the intended unit, and b-F3 declares intent. Concede the plan-time placement unit; keep the `dist` instance count as the only surface that catches a footer injected by shared layout chrome, which neither plan nor manifest sees. The cost b-C3 understates is the manifest itself: `runPerSiteDispatch` writes `weave-manifest.json` as a four-field object literal (`_schema_version`, `site_id`, `placed_dilutor_urls`, `pages`) while its schema declares seventeen required root fields under `additionalProperties: false` (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch`, `.claude/skills/write-satellite-content/data/weave-manifest.schema.json:required`). The emitted manifest does not validate against its own contract today, so a placement migration lands on a broken baseline and "atomic with weaving" understates the work.

**A3 (`b-F4`) — the same change, and b's stated placement realizes b's stated risk.** A new id in `perSiteCheckIds` and a blocking ordered named check are one thing, not two. Two facts neither position recorded. `runNamedCheck` falls through to `genericCheckResult`, which returns `pass` with `Check passed deterministically.` for any id it carries no arm for, so an id added to `perSiteCheckIds()` without a dispatch arm reports green forever (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck`). And `checkLinkPayload` throws `CheckResultHalt` on any missing link while `runPerSiteStrict` maps the ids in declaration order, so b-C4's placement "immediately after client-link payload validation" hides every repetition finding whenever the payload check fails — b's own ordering risk, caused by b's own placement (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runPerSiteStrict`). Place the repetition check before `check-link-payload`.

**A6 (`b-F2`) — adopt.** Singleton `page-set` per legacy row is lossless rather than a guess: the schema requires exactly one `client_link` on every page, so one placement per row reads the file with no inference (`.claude/skills/write-network-link-plan/link-plan.schema.json:pages.items.required`). Refusing equality-based coalescing into `site-wide` is correct for the same reason C4 gave — byte-identical footers are a build fact, not a plan fact.

**A7 (`b-F5`) — adopt.** `test:audit-satellite-network` already runs the fixture suite and `ClientLinkScenario` is a closed union new cases extend by adding members (`package.json:scripts.test:audit-satellite-network`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:ClientLinkScenario`). One addition to b-C5's list: a weaver-side case over `assertClientLinkSourceParity`, which a placement migration would otherwise pass silently (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch`).

**A9 (b Outside Frame) — adopt.** X1, X2, and X3 restate this brief's `## Constraints And Exclusions` without widening them.

## Addendum Log

- 2026-08-24: slot A combined position written; judgment authored in-pane because this host exposes no tier-scoped spawn API (`lanes/position.md` `## Bounded Judgment Child` rule 5).
