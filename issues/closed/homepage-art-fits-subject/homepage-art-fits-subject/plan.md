# Plan: homepage-art-fits-subject

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-art-fits-subject`, base `2ad6ddbc5e`.

## Read first

- `docs/reference-index.md` (grounding index) and `.claude/skills/AREA.md`.
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` (rules 3 and 4, lines 36-37).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (`## Session reading`, line 32).
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` (`validateHomepageDirections` denylist, lines 255-295; `ConfigSite` and `DirectionsConfigLike`, lines 34-43).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (verbatim pins and `FORBIDDEN_TOKENS` the edited instruction files must keep passing).
- `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` (new `subject-word exemption` describe at the end).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:121-168` (`SatelliteNetworkConfig`: `sites[].persona_angle?: string`, `sites[].target_keywords?: string[]`, `per_site_overrides[].overrides.target_keywords?: string[]`).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:507-518` (second caller: passes the whole network config cast to `DirectionsConfigLike`, so the new fields reach the validator with no caller change).
- `learnings/LESSONS.md:68` (a doc rewrite can break a selftest that pins old wording verbatim; checked below, no pin on the changed text) and `learnings/LESSONS.md:235` (`Test-Change:` trailers one per line).

Gap: none. The configured `grounding.index` (`docs/reference-index.md`) exists.

## Decisions

- D1. Rule 3 of `network-plan.md` is rewritten to carry the subject-fit rule: every motif, illustration, icon or decorative image a direction or kind idea names depicts something from the site's subject, read from the client `industry` and that site's `persona_angle` and `target_keywords` in `network_config_path` (a `per_site_overrides` entry's `target_keywords` included); abstract geometric structure that depicts nothing is allowed. The existing name ban stays in rule 3 word for word: neither may name the client's `name`, `brand`, `business_name_override`, or `domain`, nor a site's real business name or domain.
- D2. Rule 4 keeps the no-shared-direction and no-shared-idea rule and states that sites differ through composition, typography, nav treatment, lockup, pinning and arrangements, never through a theme borrowed from another domain.
- D3. `site-design.md` gains one sentence after the steering-inputs sentence in `## Session reading`: "Package artwork (hero art, inline SVG, icons, dividers, marks) relates to the site's subject and pages, and the subject wins over an off-subject motif a direction or kind idea names; a variety reason is met through composition, typography, nav, lockup and arrangement, never through off-subject art." `site-design-repair.md` is unchanged (design X10).
- D4. `validateHomepageDirections` renames `industryTokens` to a subject-token set built from `client.industry`, every `sites[].persona_angle`, every `sites[].target_keywords[]` and every `per_site_overrides[].overrides.target_keywords[]`, tokenized exactly like the industry today (split on `[^A-Za-z0-9]+`, length >= 2, lowercased). The set is network-wide: a word in any site's sources is exempt for every site, as the criterion says "any site's". The denylist sources (client name, primary-site hostname, `business_name_override`, `domain.preferred_name`) are unchanged.
- D5. `ConfigSite` gains `persona_angle?: string` and `target_keywords?: string[]`; `DirectionsConfigLike` gains `per_site_overrides?: { site_id: string; overrides: { target_keywords?: string[] } }[]`. Optional fields match `SatelliteNetworkConfig` and the existing test fixtures, which carry neither. The denylist comment at lines 255-260 is updated to name the subject sources, since its "industry only" claim becomes false.
- D6. Open question answered: `design-instructions.test.ts` pins no text the edit changes. Its pins are `SITE_DESIGN_CONSTRAINT_RULE`/`_OVERRIDE`, the two spread notes, `check-homepage-directions.ts`, `check-site-design.ts`, `client_link_placement`, `{{page.title}}`/`{{{display.lines}}}`, the contact-profile silence paragraph, the nav one-line rule and the repair clause. `check-design-instructions.ts` refuses `FORBIDDEN_TOKENS` (`style_hints:`, `section_list:`, `layout_catalog:`, `layout:`); D1-D3 text uses none. A repo-wide grep for the rule 3/4 and steering-sentence text found no other reader. `record-homepage-chain.ts` and its test only append to copies of `site-design.md`; `package-log.test.ts` reads only its log section.
- D7. No shared rule constant, no script check of motif fit, no keyword list, no change to the rendered review (design exclusions). No paid re-record: `homepage-chain-spine.test.ts` asserts the `s2-network-design-plan` recording is deleted and runs the plan and site-design stages in fixture mode.

Consequence carried from the design: a city word that appears in `target_keywords` becomes allowed in a direction.

Brief/design conflict: none found.

## Waves

Serial-solo: one unit in one wave. All three owned files form one small change with one test file, so A implements it itself.

### Wave 1

- U1. Owns `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`. Shared test resource: none (tests write temp dirs only). Prerequisite: the criterion-2 test commit (already on the branch before product code).
  - [ ] D1 rule 3 text (criterion 1).
  - [ ] D2 rule 4 text (criterion 1).
  - [ ] D3 site-design sentence (criterion 1).
  - [ ] D4 and D5 subject-token exemption and types (criterion 2).

Docs: no agent or human doc is affected. `SKILL.md:60` and the `network-plan.md` frontmatter say "industry-derived direction", which stays true; no AREA or README describes the denylist.

## Criteria and proof

### Criterion 1: rule and sentence text

- Observation: the reviewing seat reads `git diff "$AKROGON_BASE"...HEAD -- .claude/skills/design-satellite-homepage/subroutines/units/` and confirms rule 3 names the subject sources (client `industry`, site `persona_angle`, `target_keywords`), the abstract-geometry allowance and the name/domain ban, rule 4 names the differing axes and the borrowed-theme ban, and `site-design.md` carries the artwork sentence with the variety-reason clause. No test pins this text (design rejected 1c, a shared pinned constant).
- Function check the edit must keep green: the instruction files still pass their existing checks. Command: `akrogon run-check --name c1-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`. Boundary: `check-design-instructions.ts --check-subroutines` over the real subroutine files. Before: green at base. After: green. Catches: a rewrite that drops a verbatim pin or adds a forbidden steering token. Size: seconds. Rerun trigger: any edit to `network-plan.md`, `site-design.md` or `site-design-repair.md`.
- Model-choice reading: what each motif depicts and whether it fits the subject is the planner's and designer's choice. No test, case or deliberate break holds an expected motif. Record the reviewing seat reads in a real run: `<network_root>/00-network/homepage-directions.json` (directions and kind ideas) and `<site_root>/05-design-system/site-design/` (saved package artwork). Unproven and stated: the motifs a real network run picks, since this leaf makes no run and the `s2-network-design-plan` recording is deleted (no recorded output to replay). Fresh paid run: none, the brief excludes it and no grant covers one.

### Criterion 2: subject words exempt from the name denylist

- Test: `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts`, describe `subject-word exemption`, four cases.
- Command: `akrogon run-check --name c2-subject-exemption -- bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "subject-word exemption"`.
- Boundary: the real CLI `check-homepage-directions.ts <directions.json> <config.json> <network_root>` spawned as a process over temp files, its exit status and stderr lines.
- Before: a direction naming "family" (in site-1's `business_name_override` and domain) exits 1 with `denied token "family"` even when site-2's `persona_angle` carries it. After: exit 0; a client or site name token in no subject source still exits 1 naming it.
- Catches: the #870 checker failure, where the planner's on-subject word ("foot") is refused because a site name carries it, which pushes the planner toward off-subject motifs; and the opposite failure where the exemption over-reaches and lets brand names through.
- Size: seconds. Rerun trigger: any edit to `check-homepage-directions.ts` or the test file.
- Whole-file regression (existing cases keep the name ban, F7 primary-site domain, industry exemption): `akrogon run-check --name c2-directions-file -- bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts`.

Conditions the criterion states, each traced against D4:

| Condition | Decision | Case or traced reason |
| --- | --- | --- |
| C2a accept a word from any site's `persona_angle`, including another site's | D4 network-wide set | "accepts a word from another site's persona_angle that site-1's business name and domain carry" (site-2 `persona_angle` "Family-first ...", site-1 direction "family album warmth"; also proves the hyphen split and lowercasing) |
| C2b accept a word from `target_keywords` | D4 | "accepts an idea naming a target_keywords word that the site's business name carries" (site-1 keyword "Sunset hours dentist", site-1 home idea "sunset horizon hero band"; also proves the idea path) |
| C2c accept a word from `per_site_overrides[].overrides.target_keywords` | D4 | "accepts a word from per_site_overrides target_keywords that the site's domain carries" (override "peer support dentist", site-2 direction "peer circle portraits", domain `peer-2.example`) |
| C2d still refuse a client or site name token in no subject source or `client.industry` | D4 keeps denylist sources, exempts only subject tokens | "still refuses client and site name tokens no subject source carries" (subject sources present on both sites and an override; "sunset", "bright", "smile" refused, "family" not refused) |
| C2e `client.industry` stays exempt | D4 keeps industry in the set | existing case "accepts a direction naming only industry vocabulary the client name shares" |

Kept state: the exemption set is built once inside one `validateHomepageDirections` call from the config argument and read only by the `deny` closure in the same call. No loop iteration, batch or later call reuses it, so no freshness or between-call condition exists. Each case runs one CLI process, the same invocation that holds the state.

Red evidence, all through `akrogon run-check`, logs under `implementation/`:

- Current code (missing behavior): `check c2-red-current: 1 .../implementation/check-c2-red-current-1795572129431-1777353.log`. 0 pass, 4 fail. C2a refused `denied token "family"`, C2b refused `idea for home carries denied token "sunset"`, C2c refused `denied token "peer"`, C2d printed `denied token "family"` beside the expected sunset, bright and smile lines.
- Temporary edits to `check-homepage-directions.ts` (a scratch script rewrote the `industryTokens` block per mode; the file was restored with `git checkout --` before the test commit and the script deleted):
  - full D4 implementation: `check c2-variant-full: 0 .../check-c2-variant-full-1795572149421-2426017.log`, 4 pass. The cases go green on the planned behavior.
  - over-exemption (every token exempt), violates C2d: `check c2-variant-overExempt: 1 .../check-c2-variant-overExempt-1795572149587-2426291.log`, C2d fails.
  - `persona_angle` dropped, violates C2a: `check c2-variant-noPersona: 1 .../check-c2-variant-noPersona-1795572149746-2426594.log`, C2a and C2d fail.
  - `sites[].target_keywords` dropped, violates C2b: `check c2-variant-noKeywords: 1 .../check-c2-variant-noKeywords-1795572149913-2426845.log`, C2b fails.
  - override `target_keywords` dropped, violates C2c: `check c2-variant-noOverrides: 1 .../check-c2-variant-noOverrides-1795572150086-2427138.log`, C2c fails.
  - first site's sources only (not network-wide), violates C2a: `check c2-variant-sameSiteOnly: 1 .../check-c2-variant-sameSiteOnly-1795572150260-2427496.log`, C2a and C2d fail.
- Base green before the test edit: `check baseline-design-tests: 0 .../check-baseline-design-tests-1795571719372-1640723.log` (`homepage-directions`, `design-instructions`, `homepage-chain-spine`: 60 pass, 0 fail).
- Test file typecheck `check test-typecheck: 0` and lint `check test-lint: 0` (one pre-existing unused-import note at line 4).

Test commit: `174d09cf3e` on the leaf branch, before any product code, with a single-line `Test-Change:` trailer.

Paid runs: none planned or run. No grant, no `Missing:` env names (`akrogon status` prints none, design names no credential).

## Implementation notes

- 2026-11-25: model-choice reading, criterion 1. Which motif a direction, kind idea or package names, and whether it depicts the subject, is the planner's and designer's choice. No test or check holds an expected motif. The reviewing seat reads the rule and sentence text in the diff.
- 2026-11-25: the refresh onto `41a7a83323` deleted `package-log.test.ts` and added `log-outputs.test.ts` upstream (D6 named the old file). `log-outputs.test.ts` pins only the `## Log` section of `site-design.md`, which this leaf does not touch, and passes on the head.

