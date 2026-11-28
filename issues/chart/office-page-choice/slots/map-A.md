# Map A: office-page-choice (#882)

Read at main bc8ea67550, 2026-11-25.

## Surfaces

- `arch-research-keywords/scripts/keyword-research.ts` `buildPhrases`: the only writer of the page set. Local route writes `city/<city>` plus `city/<city>/<service>` for every plan offering in every office city, and `service/<slug>` hubs for every offering only when there is more than one office city (`cityOffices.length > 1`). `offices[].services` keeps every service per office with volumes and order.
- `keyword-research.ts` `localPlan` / `planPins` / `readOverrides`: `<deliverable_dir>/overrides.yaml` is the existing operator-edited file for after-volume keyword decisions (`pins`, `main_keyword`), read at the plan step on every full run, checked against plan offerings (`OVERRIDE_STALE`). `SKILL.md` Run Rules: "A rerun reuses saved answers at $0".
- `keyword-research.ts` `mergeOffice` (targeted route): replaces an office's `city/<city>` and `city/<city>/*` pages from a one-office run, keeps base hubs.
- `arch-extract-competition-data/scripts/competition-reads.ts` `planReads`: reads come from `phrases.pages` via `needsAt`; a service with no page in `phrases.pages` yields no need. The cap is `office.services.slice(0, cap)`, so it counts services, page or not. `PAGE_UNPLACED` refuses only pages with no place, never missing pages. `targeted/resume-reads.md`: a replan in the same run folder keeps saved reads; read id is `readId(place, query)`, so a page whose head term is unchanged keeps its saved read.
- `arch-create-ia/scripts/ia-plan.ts` `pageProblems`: every `phrases.pages` key must sit on one route (`PAGE_UNCOVERED`); unknown keys refuse (`PAGE_KEY_UNKNOWN`). `selectPages` pairs every service in `offices[].services`; `cityBand` gives `unread` when a city page has no read, so `pairOf` keeps such a pair (`keep`, reason `unread`).
- `admin-add-business-records/scripts/business-facts.ts` `ServicesFacts`: `always_page` is parsed but read by no script or skill text (grep over `.claude/`: only `business-facts.ts`, its test and the records docs). `never_page` is read only by `arch-create-wireframe/scripts/wireframe-evidence.ts` (offered-service matching).
- Downstream of the IA (`arch-create-wireframe`, `write-content`, `test-audit-technical-seo`) reads `page-plan.yaml` entries (`page_role: city_service`), not the phrases page set, so fewer city pages need no change there.
- `test-audit-live-site/scripts/plan-audit.ts` reads `phrases.offices[].services` (rows and pack tasks per service and office), not `pages`; unchanged if `offices[].services` stays whole.

## Forks

F1. Where the choice lives and its form.
- (a, pick) A list of services that get office pages, in `<deliverable_dir>/overrides.yaml` (say `office_pages: [<service>...]`), absent meaning every service (today's behavior). `buildPhrases` writes `city/<city>/<service>` only for listed services; hubs stay for all. One home, one reader (keyword research); every later step already reads `phrases.pages`. Matches the timing: overrides.yaml is the file the operator edits after seeing volumes. Cost: one optional key and its stale-entry check.
- (b) A new key in `facts/services.yaml`. Business records hold facts about the business; page scope is a site decision taken after volumes. Same one-reader property, wrong home and timing.
- (c) A cap by grouped volume (top N). Needs a ranking rule (which volume: summed office volume, hub volume?), cannot express a non-top pick, and a list already expresses "the 7 most-searched" once the operator reads them. Adds a rule the list does not need.
- (d) The IA drops pages after the fact (relax `PAGE_UNCOVERED`). Fixes the symptom at the last step; competition reads would still be planned for dropped pages; the pages stay in phrases.yaml as a second, contradicting page set. Against 3a.
- Per-office lists: YAGNI; the report and the operator's choice name one set for all offices.

F2. How a choice made at the IA checkpoint reaches already-written artifacts.
- (a, pick) Rebuild, never hand-edit: rerun keyword research (saved answers, $0), replan competition reads in the same run folder (saved reads kept, unchanged ids), rerun the IA. The open part is the keyword rerun: the default route reruns the session grouping step, which can change head terms and so read ids (new Google reads). Either the rebuild keeps the existing checked `groups.yaml` or the choice is read by `build-phrases.ts` so only that step reruns. Open for the leaf: which of the two.
- (b) A new merge script that drops page keys from phrases.yaml and report.yaml. A second writer of both files. Against 1a.

F3. One-office-city walks. With one office city there are no hubs, so an unlisted service would lose its only page.
- (a, pick) Refuse a non-empty list when the business has fewer than two office cities, judged from all GBP offices (not the chosen ones, since the targeted route plans one office of many).
- (b) Ignore the list then. Silent; hides an operator mistake.

## Pitfalls

- Stale competition reads (the report's reason for rejecting hand edits): removed by F2a (replan keeps saved reads, the report rebuilds from current pages).
- Read cap spent on services that have no office page (`planReads` slices `office.services`): remove by slicing only services whose page is in `phrases.pages`. Otherwise a non-top pick reads fewer than `read_services_per_office` pages per office.
- Merge evidence: unlisted services have no city reads, so their pairs are always `keep` (`unread`). Hubs of unlisted services never merge by evidence. Acceptable, conservative; record in the design.
- A listed name that is not a plan offering: stale check like `OVERRIDE_STALE`, loud at the plan step.
- Targeted office route (`mergeOffice`): the one-office run reads the same overrides, so its spliced `city/<city>/*` pages match. Covered by F3a reading all GBP offices.
- #703 (operator-added pages fail the check) is the opposite direction and stays out of scope.
- `always_page` is dead (no reader). Not made redundant by this fix; recorded only, not in scope.

## Reuse or removal

No new phase, no new check: the existing `phrases.pages` contract already carries the page set to every step. The fix is one filter at its writer plus the read-cap slice. Nothing downstream needs a new reader.

## Proofs

- Keyword research: a deterministic test over synthetic plan/groups/answers (the ia-spine fixtures in `.claude/hooks/tests/ia-spine.test.ts`) with two office cities and a list: listed services have `city/<city>/<service>` pages in every city, every service keeps its `service/<slug>` hub, absent list keeps today's pages; stale entry and one-city cases refuse.
- Competition reads: `planReads` over the resulting phrases plans reads for listed services only, filling the cap from listed services.
- IA: `checkPagePlan` accepts a plan without the dropped keys (no `PAGE_UNCOVERED`), proven in the same spine.

## Questions the intake does not ask

- Should the hub page of a service with no office pages get its own read (today a hub joins a city read or stays `hub_term` unread)? Pick: no, out of scope unless the IA or wireframe needs it; check the wireframe evidence path for hub pages.
