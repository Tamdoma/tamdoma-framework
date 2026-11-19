# Implementation report: status-pages-get-a-writer

- Base: `1b553644eced5c73d531de504bdae29977604141` (`AKROGON_BASE`, equal to `origin/main` at both refreshes; the branch did not move).
- Committed head: `3470d7412`.
- Mode: delegated, one wave of three workers (U1, U2, U3), each in `<worktree_store>/status-pages-get-a-writer-u<N>` at `b866f7f5c`. All three were cherry-picked serially and their worktrees removed.
- Grants: none. No paid or live operation ran, so there are no count lines.

## Commits

| Commit | Unit | Files |
|---|---|---|
| `b866f7f5c` | plan (tests) | `.claude/hooks/tests/map-unit-types.test.ts` (Test-Change trailer) |
| `cb9f73bb8` | U1 (D1) | `.claude/skills/write-content/scripts/map-unit-types.ts` |
| `992da587b` | U2 (D3, D4, D6) | `.claude/skills/write-content/subroutines/units/custom-page.md`, `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` |
| `3470d7412` | U3 (D4, D5) | `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/kit/contracts.md` |

## Changed files and reasons

- `map-unit-types.ts`: the CUSTOM rule is now `types: ['CUSTOM', 'SECONDARY']`, so every SECONDARY row no URL rule binds maps to `custom-page` in every scope. `PAGE_TYPES` drops its manual `'SECONDARY'` and stays the same 16 values in the same order.
- `custom-page.md`:
  - The Input list marks `inputs.seo.keywords` as used when present and adds the optional `inputs.offices`.
  - Step 1 drops `inputs.seo.keywords` from `required:` and says `[]` or no key passes.
  - Step 4 gains the **Status pages** block after the display-line paragraph.
- `meta-tag-generation.md`: one P2 title bullet and one P4 H1 sentence say a page whose wireframe briefs ask it to report an outcome gets a title tag and H1 stating it.
- `extract-unit-specs.md`:
  - Step 2 gains **Office phones (all scopes)**: read `facts/gbp-profiles.yaml`, write `inputs.offices: [{label, phone}]` on custom-page units. `label` is the `# ` title of `locations/<name>/info.md`, never the slug. An office with a blank phone is skipped. The list is `[]` when no office has a phone, and the field is omitted without the record.
  - Step 2.6b's allowed list gains `offices[]`.
  - Custom Page Fields lists `inputs.offices` and `inputs.seo.keywords` (used when present).
- `kit/contracts.md`: the custom-page contract drops `seo.keywords` from required (used when present) and lists the optional `offices` field.

## Criteria and evidence (all on head `3470d7412` unless noted)

### C1: SECONDARY rows map; `/privacy`, `/terms` stay legal

- Test: `map-unit-types.test.ts`, describe "SECONDARY rows map to custom-page in every scope (status-pages-get-a-writer criterion 1)" plus the flipped refusal case.
- `akrogon run-check --name c1-c2-mapper -- bun test ./.claude/hooks/tests/map-unit-types.test.ts`: 19 pass, 0 fail. `check c1-c2-mapper: 0 .../implementation/check-c1-c2-mapper-1795053863939-2671717.log`.
- Deliberate break: the CUSTOM rule reverted to `['CUSTOM']`. 5 fail: the flipped case, the three scope cases, and PAGE_TYPES (it loses SECONDARY). `check c1-deliberate-break: 1 .../implementation/check-c1-deliberate-break-1795053864365-2672016.log`. Restored with `git checkout`: `check c1-after-restore: 0 .../implementation/check-c1-after-restore-1795053864896-2672357.log`.
- Planning-era red evidence (base, B1 URL list, B2 type-first) is in `plan.md` C1.

### C2: `PAGE_TYPES` unchanged

- Test: "PAGE_TYPES keeps the same pageType set (status-pages-get-a-writer criterion 2)", same run as C1 (green).
- Break B3 at planning: `check plan-red-b3-duplicate-secondary: 1`.
- Consumer: `akrogon run-check --name mapper-consumers -- bun test ./.claude/hooks/tests/url-rule.test.ts ./.claude/hooks/tests/keyword-duplicates.test.ts ./.claude/hooks/tests/business-facts-check.test.ts`: 57 pass, 5 skip, 0 fail. `check mapper-consumers: 0 .../implementation/check-mapper-consumers-1795053878594-2675129.log`. The 5 skips are the url-rule "criterion 5: recorded arch-create-ia default-route session" tests, which skipped the same way in the planning preview on base code.

### C3: rendered write-batch worker holds the Status pages block

- `akrogon run-check --name c3-render -- sh -c 'for p in 1 2 3 4 5 6 7 8 9 10; do bun .claude/skills/_shared/scripts/inject-context.ts write-batch .claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json --page $p; done'`: `check c3-render: 0 .../implementation/check-c3-render-1795053877916-2674828.log`.
- In that log: `## Subroutine: units/custom-page` at line 1648, `inputs.offices` input at 1763, `**Status pages.**` at 1832, the phone rule at 1840. The reviewing seat reads lines 1832-1840.
- Unproven: a real writer run on a status unit. No recording has one, and no grant exists.

### C4: meta-tag guidance

- Read on the `992da587b` diff of `meta-tag-generation.md` (P2 bullet, P4 sentence).
- Limitation: `national-meta-tag-generation.md` and `ecommerce-meta-tag-generation.md` do not carry the line. The brief names only the local file.

### C5: prep `inputs.offices`, contract, keywords used when present

- Read on the `3470d7412` and `992da587b` diffs.
- Text pins: `akrogon run-check --name c5-text-pins -- bun test ./.claude/hooks/tests/custom-page-registration.test.ts ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/repair-rule-text.test.ts ./.claude/hooks/tests/blueprint-team-record.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts`: 289 pass, 0 fail, wall 17 s. `check c5-text-pins: 0 .../implementation/check-c5-text-pins-1795053895446-2675565.log`.
- Unproven: a real prep run emitting `inputs.offices`. No recording has a gbp-profiles record.

### C6: leaf statements

- A SECONDARY route with no wireframe stem or meta-mapping H1 no longer stops at prep Step 4 with `UNMAPPED_IA_PAGE`. It maps to `custom-page` and stops later on its own missing input:
  - **No stem:** `ROUTE_STEM_MISSING` naming the route, raised at the route's first wireframe read (`_shared/libraries/wireframe/wireframe.ts:346`). That read is Step 2.6's `read-wireframes.ts` when Step 2.6c framing or Step 5b's area-using check reads the route. Step 5b reads every route in a LOCAL prep that has `facts/local.md`, as in Buffalo's prep-3 run. Otherwise it is Step 5c's `carry-wireframe-briefs.ts`.
  - **Stem but no H1:** `H1_MISSING` naming the route at Step 5c (`carry-wireframe-briefs.ts:48-50`, which joins the stem first and then checks the H1).
- NATIONAL and ECOMMERCE status pages carry no phone. Prep writes `inputs.offices` only from `facts/gbp-profiles.yaml`, which those scopes do not have today, and the Status pages block then writes no phone and invents none.
- Correction (check.fix, B F2): the implement-pass line said both halts happen at Step 5c. See `plan.md` Implementation notes (check.fix).

## Worker returns (folded)

- U1 `67246faf6` → `cb9f73bb8`: `check u1-mapper: 0` (76 pass, 5 skip, 0 fail). Limitations: none.
- U2 `1cfbc6482` → `992da587b`: `check u2-tests: 0` (53 pass), `check u2-render: 0`, `check u2-scan: 0` (sections:scan, 0 violations). It noted that `contracts.md` still required keywords, which U3 resolved.
- U3 `b037f34b7` → `3470d7412`: `check u3-text-pins: 0` (55 pass), `check u3-voice-spine-26b: 0`. Limitation: text only, since prep is a model stage.
- After each pick: `check pick-u1: 0` (76 pass, 5 skip), `check pick-u2: 0` (53 pass), `check pick-u3: 0` (55 pass).

## Recordings

No recording is re-recorded and no paid call is made (plan D7). The recorded custom-page units (`services`, `new-patients`) are hub pages with keywords. Their briefs report no outcome, and the voice-spine fixtures have no `gbp-profiles.yaml`. `client-voice-spine.test.ts` stays green on head (C5 run).

## Test changes and removals

- `b866f7f5c` changes `map-unit-types.test.ts` with a `Test-Change:` trailer: the `/careers`, `/help` refusal expectation is corrected after the #718 lock, and the criterion 1 and 2 cases are added.
- No implement-time test edits. No check or gate removed.

## Docs

The four owned docs are updated. `arch-create-ia/SKILL.md:279`, `write-content/kit/quickref.md` and `.claude/skills/AREA.md` stay true. No other doc goes stale.

## Known limitations

- National and ecommerce meta-tag subroutines lack the outcome line (C4).
- No real writer or prep run on a status page exists (C3, C5).

## Unverified criteria

None mechanical. C3, C4 and C5 are read by the reviewing seat on the cited render and diffs.

## Verify

`akrogon verify` in the leaf worktree on `3470d74128cdceece51d083a98807252788c03b9`: `verify leaf 3470d74128cdceece51d083a98807252788c03b9: green`, exit 0, wall 23 s. It ran `checks.cheap` on a fresh checkout. `merge_checks` are left to merge.

## check.fix (2026-11-19)

- Prior reviewed base and head: `1b553644e` / `3470d7412`.
- Refresh: `origin/main` still at `1b553644e`, so the branch did not move.
- Handed-off base and head: `1b553644e` / `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`.
- Repair commits on the branch since the review:
  - `a8cf0aa87` (B, check.repair) fixes A F1 and B F1: the Status pages block now takes precedence over writer-brief § Structural outputs (checked in Step 8) and the contracts missing-line rule. B's evidence on `a8cf0aa87`: `check c3-render: 0 .../implementation/check-c3-render-1795054325892-2765262.log` and `check c5-text-pins: 0 .../implementation/check-c5-text-pins-1795054341183-2765260.log` (289 pass).
  - A made no code commit. The handed B F2 is a report and plan correction.
- B F2 repair: the C6 section above is corrected, and `plan.md` Implementation notes (check.fix) correct D8.
- Executable check of the corrected rule: `akrogon run-check --name fix-f2-stem-missing-at-2-6c -- bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes .claude/hooks/tests/fixtures/schema-spine/family/plan/local/wireframes --route /unsubscribe` prints `ROUTE_STEM_MISSING: /unsubscribe: no stem brief lists the route; rerun wireframing`. `check fix-f2-stem-missing-at-2-6c: 1 .../implementation/check-fix-f2-stem-missing-at-2-6c-1795054436806-2777781.log`. The exit 1 is the expected halt.
  - Two earlier attempts pointed at old-layout fixture directories (`check fix-f2-stem-missing-at-2-6: 1`, `-2-6b: 1`, both ENOENT on the `wireframes/` subfolder). They are not evidence.
- Proof rerun rule:
  - C1 and C2 inputs (`map-unit-types.ts` and its test) are unchanged since `check c1-c2-mapper: 0` on `3470d7412`, so that proof stands.
  - C3 and C5 inputs changed in `a8cf0aa87` and were rerun green by B on that commit (above).
  - C4 inputs are unchanged.
- `akrogon verify` on `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`: `verify leaf a8cf0aa879f53ae39a8791b62cfa6dd5e9843953: green`, exit 0, wall 23 s.
