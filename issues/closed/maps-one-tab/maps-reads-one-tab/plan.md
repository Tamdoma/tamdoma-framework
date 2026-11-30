# Plan: maps-reads-one-tab

## Decisions

- D1: Resolve the batch tab once before the first read, inside the read-section intro of `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`. `blepsis list_tabs` runs only after the step-5 `blepsis launch --headed` (which stays the first blepsis command of the step, unchanged); the batch tab is the `about:blank` target `list_tabs` shows for the freshly launched browser (the first when several show). When no `about:blank` target resolves or `list_tabs` itself errors, the read cannot start: the existing `PROVIDER_MAPS_READ_FAILED` halt fires with the lookup as the failed operation, naming the page state or blepsis error as the halt already requires. Resolution happens once per batch, not per provider.
- D2: In the "Open the listing" paragraph both `open_tab` invocations become `blepsis navigate <target> <url>` against the batch tab: a surfaced `maps/place/...` or `maps/search/?api=1&query=...&query_place_id=...` URL (or resolved `maps.app.goo.gl` share link) is navigated directly; the fallback navigates `'https://www.google.com/maps/search/?api=1&query=<name, city>'` with the query `encodeURIComponent`-encoded. The rest of the paragraph stays verbatim: select the business so its profile panel shows, read only the selected business's values, confirm the panel's name and city match the provider (the binding stale-panel avoidance), ambiguous identity halts, the two accepted recorded-URL forms.
- D3: The end-of-read sentence "End each provider's read with `blepsis stop <target>`; after the last provider, or on a read failure, run `blepsis quit` only for the browser this invocation launched." becomes "`blepsis stop <target>` runs once, after the last provider's read; after the last provider, or on a read failure, run `blepsis quit` only for the browser this invocation launched." One `stop` per batch replacing one per provider; the `quit` clause is verbatim. On a read failure `quit` alone tears down the launched browser, as before.
- D4: Nothing else in the file or skill changes. Inspected at planning (check surface-grep): inside `arch-discover-providers/` `open_tab` appears only at `search-providers.md:20`; `list_tabs`/`navigate`/`stop` appear nowhere else in the skill; `SKILL.md` (lines 104, 129) and `kit/quickref.md` describe the read generically ("headed-blepsis Maps read per provider") with no tab mechanics. The `open_tab` hits in `.claude/docs/` and other skills are generic operation lists for other consumers, outside this leaf. This matches the design's owned-surface claim (`grep open_tab` at b7b3010176) on the current head.
- D5: Serial-solo. The single unit below owns the single edited file; implement-issue's rule has A implement the plan itself with no workers.
- D6: No briefing/design conflict: the design implements the brief verbatim (taken option 1a). The design names no `Open for the plan:` question; nothing to answer.

## Read-first paths

- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` — the edit surface; read-section intro at line 17, "Open the listing" paragraph at line 20, end-of-read sentence at line 27.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — canonical operation contracts: `list_tabs` (table with targetId prefixes), `navigate <target> <url>` (navigates the tab, waits for load), `stop [target]`, `launch --headed` refusal semantics.
- `issues/chart/framework-small-fixes/forks/maps-one-tab.md` (main checkout, not in the worktree) — charting proof p1: `navigate` reuses the launch tab across several pages, same target id, no new page target; headless only.
- `issues/open/maps-one-tab/maps-reads-one-tab/design.md` — locked decisions and binding avoidance mechanisms.

## Needed interfaces

No new or changed interface. blepsis `list_tabs`, `navigate`, `stop`, `quit` are existing canonical operations; the step is prose consumed by the providers worker. `build-providers.ts` and every schema are untouched.

## Wave checklist

### Wave 1 — U1 (sole unit, serial-solo)

Owns:
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` (the read-section intro, the "Open the listing" paragraph, the end-of-read sentence; D1/D2/D3)

No shared test resource (a prose file; no fixture, account or live site). No dependency on other units.

Docs: `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` is itself the edited agent doc. No other agent or human doc is affected — `SKILL.md` and `kit/quickref.md` carry no tab mechanics, and the `open_tab` mentions in `.claude/docs/browser-default.md`, `.claude/docs/browser-pack-authoring.md`, `.claude/docs/browser-pack-candidates.md`, the design skills and the seo blueprint are generic canonical-operation lists for other consumers (check surface-grep).

## Done-criterion verification

### Criterion 1 — every provider read in the launch tab, one `navigate` per provider, no `open_tab`, one `stop` after the last read; confirmation, halts and `quit` unchanged

The criterion locks its own proof: the reviewing seat reads the step against charting proof p1; no wording test is added. The step is model-run prose with no mechanical boundary and no recording reads it (design, signposts 7a); a wording test proves nothing and a live headed Google run during implementation is excluded by the design interpretation (operator's screen, paid-adjacent Google calls, signposts 5a). No test is written in this pass and no proof command runs: the observation the criterion names is the review read itself.

What the reviewing seat reads:
- the diff of `search-providers.md` on the leaf branch (the record),
- charting proof p1 at `issues/chart/framework-small-fixes/forks/maps-one-tab.md` in the main checkout (navigate reuses the launch tab, headless).

Size: seconds. Rerun trigger: any later edit to the read section of `search-providers.md` or a change to the blepsis control-operation contract in `connectors/browser-automation.md`; the real consumer that replays the step is the providers worker executing `discovery/search-providers` in a live research run, which reads the step text directly — there is no recording to re-record.

What stays unproven, recorded for review: headed window behavior under Hyprland (p1 was headless by hard limit) and any end-to-end live batch run — both deliberate exclusions of the design, not gaps this leaf closes.

Criterion conditions and their cases — before writing criterion tests each condition was checked against the plan decisions; because the criterion forbids the only mechanical form these conditions could take (a wording test) and the review read covers every condition in the same observation, no case exists and the traced reason is recorded per condition:

- "one `blepsis navigate` per provider" — prose property of the edited paragraph, verified directly by the review read of the diff; a red demonstration would require the forbidden wording test. D2 states it.
- "no `open_tab`" — same; D2 removes both invocations and D4's grep shows no other `open_tab` in the skill, so after the edit the skill carries none.
- "one `blepsis stop` after the last read" — same; D3 states it verbatim in the replacement sentence.
- "name-and-city confirmation, halts and `blepsis quit` unchanged" — same; D2/D3 keep those sentences verbatim, and the review read diffs them.
- "`list_tabs` never runs before launch" (step 5's "no blepsis command runs before this step") — D1 places the lookup inside the read section, which is unreachable before the step-5 launch because the launch paragraph precedes it and its failures halt.

No existing test or `checks` command proves any part of this criterion, and none is added. No `merge_checks` or whole-suite requirement is added; the configured `cheap` check runs at merge on the merge gate's own account, unchanged by this leaf.

## Proof run summary

| Proof | Command | Size |
|---|---|---|
| Criterion 1 | none — the review read of the leaf diff against charting proof p1 is the locked proof | seconds |

No paid calls, no live resources, no env inputs (`akrogon status maps-reads-one-tab` shows `env_names: []` and no `Missing:` lines; the design names no credential). Not a slow-run leaf; no restart boundaries needed. No new proof machinery required: the criterion's proof needs no command at all.

Kept log from planning inspection (check surface-grep: 0 `implementation/check-surface-grep-1795913833841-480634.log`): `open_tab` only at `search-providers.md:20` inside the skill; `blepsis navigate`/`blepsis stop` only at line 27; the other `open_tab` hits are generic operation lists in `.claude/docs/`, the connector, the design skills and the seo blueprint.

## Implementation notes

- 2026-11-29: Before reporting a tab lookup failure, run the owned-browser `blepsis quit` required by the design’s binding failure-cleanup rule and brief criterion 1.
