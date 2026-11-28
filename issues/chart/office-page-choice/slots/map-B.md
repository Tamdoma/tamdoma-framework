# Territory Map (Slot B): office-page-choice (#882)

## Surfaces

### 1. Business records & services config
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts`: `ServicesFacts` (`:18`), `SERVICES_KEYS` (`:64`), `parseServicesFacts` (`:134-150`), `readServicesFacts` (`:306-308`). Defines `{ always_page: string[], never_page: string[], aliases: Record<string, string[]> }`. `always_page` has **zero readers** anywhere in the repository. `never_page` is read only by `wireframe-evidence.ts:offeredMatcher`.
- `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts`: `CHECKS` (`:40`). Validates `facts/services.yaml` shape via `parseServicesFacts`, without checking service names against `services/*.md`.
- `.claude/skills/admin-add-business-records/SKILL.md` (`Step 2: Create Missing Records`) and `.claude/skills/admin-amend-business-records/SKILL.md` (`Purpose`, `Constraints`): create-only and amend-only business record skills; neither is dispatchable under a checkpoint stop.

### 2. Keyword research (earliest producer of the per-office page set)
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`:
  - `offerings` (`:269-288`): reads `services/*.md` and `facts/services.yaml` (`services.aliases` only; never reads `always_page` or `never_page`).
  - `localPlan` (`:381-426`): reads the full `gbp-profiles.yaml` (`:383`) before narrowing to `--office` (`chosen`, `:384`), and generates `city_phrases` for every offering in every chosen office (`:394-397`).
  - `OVERRIDES_SHAPE` (`:449`), `readOverrides` (`:452`), `planPins` (`:478-493`), `planMainKeywordPins` (`:496-505`): parses `<deliverable_dir>/overrides.yaml` (`pins` mandatory today, `main_keyword` optional) and validates every service slug against `plan.offerings` (`OVERRIDE_STALE`).
  - `cutIdeas` (`:593-628`): emits `volumeTasks` for omitted `record_phrase`s and `office.city_phrases` (`:616-617`).
  - `buildPhrases` (`:738-846`): computes `offices[].services` for all `plan.offerings` sorted descending by `grouped_volume` (`:784`), deduplicates `ranked` by office city into `cityOffices` (`:803-805`), computes `main_keywords` for all offerings (`:821-832`), and builds `pages[]` (`:833-844`):
    - emits `city/<city>/<service>` unconditionally for every service in every `cityOffices` entry (`:839`);
    - emits `service/<service>` hubs only when `cityOffices.length > 1` (`:841`). On a single-city walk (`cityOffices.length === 1`), `city/<city>/<service>` is the only service page.
  - `mergeOffice` (`:889-948`): in replace mode (no `--head-terms`), splices `entries.pages.filter(owned)` (`city/<city>` and `city/<city>/*`) into `base.pages` (`:908, 923`). In `--head-terms` mode, updates existing matching `city/<city>/<service>` entries in `base.pages` (`:936-939`).
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts` (`:35-80`): enforces `--overrides` is local-only (`:39`), loads `overrides.yaml`, writes `plan.yaml` (omitting absent optional fields like `main_keyword_pins`, `:64`).
- `.claude/skills/arch-research-keywords/scripts/build-phrases.ts` (`:13-22`): deterministic builder of `phrases.yaml` from `plan.yaml`, `candidates.yaml`, `groups.yaml`, and `answers/` ($0, no LLM call).
- `.claude/skills/arch-research-keywords/data/settings.yaml`: holds `read_services_per_office: 10` (framework-global).
- `.claude/skills/arch-research-keywords/SKILL.md` (`Run Rules`), `subroutines/prep/local-offerings.md` (`Procedure`), `subroutines/targeted/select-office.md` (`Procedure`), `subroutines/targeted/apply-change.md` (`Procedure`): document `<deliverable_dir>/overrides.yaml` as the operator-editable control file passed on every local full and targeted run.

### 3. Competition read planning & reporting
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts`:
  - `planReads` (`:193-254`):
    - `placed` (`:203-209`) checks that every `phrases.pages` key is a known `home`, `city/<c>`, `city/<c>/<s>`, or `service/<s>` (subset of `city/<c>/<s>` already passes).
    - `readNeeds` (`:214`) and `limitNeeds` (`:216`) slice `office.services.slice(0, cap)` / `slice(cap)` **before** checking whether `city/<city>/<service>` exists in `phrases.pages`. If `phrases.pages` drops unchosen office pages while `office.services` retains all offerings, unchosen high-volume services consume `cap` slots and chosen lower-volume services fall into `service_limit`.
    - `hubNeeds` (`:217-228`): `service/<slug>` hubs never launch their own Google search; they join a planned read at `main` if `(main.read_place, query)` matches `plannedIds`, otherwise go to `unread` with reason `hub_term`.
  - `buildRead` (`:375-395`): bakes `pages: read.pages` into `reads/<id>.yaml` at save time (`:391`).
  - `savedReads` (`:405-406`): opens only saved files whose `id` is in the current `plan.reads` (superseded reads stay in `reads/` unopened).
  - `buildReport` (`:408-434`): emits `reads[].pages` from the saved file `read.pages` (`:431`) rather than the current `plan.reads` entry's `pages`. If a saved read remains planned for another page (shared query at the same place) after one office page is dropped, the dropped page key leaks into `report.yaml`.
- `.claude/skills/arch-extract-competition-data/scripts/plan-reads.ts` (`:16-30`) & `report-reads.ts` (`:11-23`): deterministic CLI wrappers over `planReads` / `buildReport`.

### 4. Information architecture
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`:
  - `readInputs` (`:177-191`): reads `phrases.yaml`, `report.yaml`, `reads-plan.yaml`, `reads/*.yaml` (`:179`, carrying each saved read's frozen `pages`), `competitors.yaml` (`readMarks`), `facts/local.md`, and `settings.yaml`. Does not read `facts/services.yaml`.
  - `cityBand` (`:243-257`) & `pairOf` (`:259-266`): checks `readHolding(inputs, city/<city>/<service>)`. Missing read yields `band: 'unread'` -> `decision: 'keep'`.
  - `suggestionsDue` (`:298-307`): iterates `phrases.offices[].services` and checks `readHolding(inputs, city/<city>/<service>)`; skips any service without a current ok read for that page key.
  - `selectPages` (`:309-320`): computes `pairs` over all unique `offices[].services` (`:310-312`), `unread` over `phrases.pages` (`:313-315`).
  - `placeCells` (`:333-355`): iterates `inputs.phrases.pages` (`:349`) to emit one keyword cell per page key; counts `city/<c>` landings (`:338`). Automatically omits unchosen `city/<c>/<s>` keys if absent from `phrases.pages`.
  - `pageProblems` (`:435-461`): treats `inputs.phrases.pages` as exact mandatory set (`PAGE_KEY_UNKNOWN` `:450`, `PAGE_UNCOVERED` `:454`, `PAGE_TWICE` `:455`).
  - `entryProblems` (`:463-513`): checks `services` against `ownServices` (`:482-483`), `reads` against `readsOf(entry.pages)` (`:468-469, 502`). For `page_role: 'geo_service'`, requires `services[0]` to be held by one of that office's `city_service` routes (`:465, 473-501`). (Active open leaf `issues/open/geo-reads-leave-ia-plan` removes `reads` from geo entries but explicitly keeps `geo_service.services` validated against `city_service` routes.)
  - `mergeProblems` (`:541-558`): already filters candidate merge levels by `keys.has(page)` (`:554`).
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` (`:25-48`): stamps `name`, `type`, `page_type`, `keyword`, `tree_parent` from `ia.md`; does not inspect per-office page keys (its `--phrases` CLI flag at `:42` is unused).
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` (`Office Landing Pages`, `Service Pages and Merges`) and `subroutines/targeted/apply-change.md` (`Accepted Title Suggestion`): prose currently says multi-town runs create one `city/<city>/<service>` per service unconditionally.

### 5. Downstream consumers (wireframe, SEO planning, writer, compositions, build, live-site audit)
- `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts`:
  - `buildParseList` (`:141-172`): reads `page-plan.yaml` `reads` as scope; validates `competitors.yaml` against all `report.reads` (`:148`). Does not enumerate `offices × services`.
  - `offeredMatcher` (`:276-285`): sole reader of `facts/services.yaml` `never_page` (`:281`). Uses `offerings()` + `never_page` so services offered without a dedicated page are not flagged `not_offered: true`. Hub-only services still have `services/<slug>.md`, so `offerings()` includes them.
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` (`:20-122`): iterates only `readStampedPlan(args.plan)`. `evidenceOf` (`:44-54`) assigns `{ kind: 'facts_only', reason: 'unread' }` to hub-only services listed in `report.unread_pages` (`hub_term`, `:52`); `wireframe-scripts.ts:hasBrief` (`:85`) gives them page briefs and `borrowCandidates` (`:96-113`) lets them borrow punished topics from own-read `service` stem pages.
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`: `runGate` (`:181-182`) requires `local-area` only on stems containing a `city_service` or `area` page; hub-only `SERVICE` pages land on stem `service` (`_shared/libraries/wireframe/wireframe.ts:resolveStem`, `:382-407`) and are unaffected.
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts`: iterates `route-facts.yaml` and sidecars only.
- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts`: `check` (`:178-200`) iterates `readStampedPlan` only; `subroutines/planning/meta-tag-generation.md` and `schema-recommendation.md` iterate `page-plan.yaml` routes only.
- `.claude/skills/write-content/scripts/map-unit-types.ts`: `mapEntries` (`:60-89`) iterates `readStampedPlan` only; maps `SERVICE`, `SERVICE-LOCATION`, `SERVICE-AREA-COMBO` to `service-page` (`unit-type-rules.ts:26`).
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`: `siblingParent` (`:51-60`) links each `city_service` (without `service/<slug>`) and `geo_service` to the entry holding `service/<services[0]>`. Because all services keep their `service/<slug>` hub on multi-city walks, every kept `city_service` still resolves its parent; hub-only `service` entries return `null`.
- `.claude/skills/design-create-compositions/` and `.claude/skills/dev-build-astro/`: consume stamped `page-plan.yaml` / unit specs only; no script reads `phrases.yaml` or `facts/services.yaml` or assumes a full `offices × services` matrix.
- `.claude/skills/test-audit-live-site/scripts/plan-audit.ts`: `planAudit` (`:353-365`) reads `phrases.offices[].services` (not `phrases.pages`) to build `service_rows` and local-pack `pack_tasks`; `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` (`officeServiceRows` `:94-103`, `routeRows` `:105-121`) links office routes to `office-service/<office>/<service>`. **Unmentioned in intake**: this consumer relies on `phrases.offices[].services` staying complete.

### 6. Blueprint checkpoint cadence
- `.claude/workspaces/website/blueprints/local-business-website.md` (`Phase Index`, `Phase 1k: Keyword Research`, `Phase 1c: Competition Research`, `Phase 2: Information Architecture`, `User Checkpoints`): `keyword-research` and `competition-research` both have `checkpoint: false`. The **first** operator checkpoint after `info-gathering` is `information-architecture`.

---

## Forks

### Fork 1: Where does the choice live (and which layer owns filtering)?
- **Option 1A — `<deliverable_dir>/overrides.yaml` (consumed by `plan-keywords.ts` -> `plan.yaml` -> `buildPhrases` -> `phrases.yaml` `pages[]`)**
  - *Breaks/invites*: Cannot live inside `/.spec/shared/business/` during `info-gathering` unless `overrides.yaml` is created ahead of `keyword-research`; today `OVERRIDES_SHAPE` requires `pins` as a mandatory key (`keyword-research.ts:449`), which adds boilerplate (`pins: {}`) unless `pins` is made optional.
  - *Strengths*: Already the documented operator-editable local-only control file (`arch-research-keywords/SKILL.md` `Run Rules`, `plan-keywords.ts:39`), editable directly at the IA checkpoint without triggering `admin-add-business-records` / `admin-amend-business-records` (which cannot dispatch under a checkpoint stop and carry business-fact search chores). Scope matches reality: an 80-page SOW cap is a project/walk decision, not a permanent business fact shared across walks. Already validated against `plan.offerings` (`OVERRIDE_STALE`) and passed on both `default` and `targeted` local routes.
- **Option 1B — `facts/services.yaml` (`business-facts.ts:ServicesFacts`, read by `localPlan`)**
  - *Breaks/invites*: Mixes a per-project SOW page cap into shared client business records (`/.spec/shared/business/`); a later walk or site expansion inherits the old cap until amended. Changing it at the IA checkpoint (the actual decision point in #882) requires create-vs-amend business-record skill dispatch (barred during checkpoint stops). `check-business-facts.ts:40` does not validate slugs against `services/*.md`, so typos slip until `plan-keywords.ts` unless `check-business-facts.ts` duplicates offering discovery. Matches the precedent in `issues/chart/local-page-plan/forks/geo-service-pages.md` ("Rejected: an opt-in `facts/services.yaml` field ... no owning skill").
  - *Strengths*: Exists from Phase 1 (`info-gathering`); sits beside `never_page` and `aliases`.
- **Option 1C — `.claude/skills/arch-research-keywords/data/settings.yaml`**
  - *Breaks/invites*: Framework-global file shared by every client project; cannot hold per-client service lists or per-SOW page caps without breaking other projects (including Buffalo's 12 services).
- **Option 1D — IA-phase-only input / exemption in `ia-plan.ts`**
  - *Breaks/invites*: Violates Signpost 3a and 1a. `phrases.yaml` still lists 116 office pages; `competition-reads.ts` wastes Chrome reads on unchosen services and misses chosen services ranked past `read_services_per_office`; requires exemptions across `pageProblems`, `selectPages`, `suggestionsDue`, `placeCells`, and `mergeProblems`; leaves `report.yaml` referencing dropped pages.

- **Pick: Option 1A (`<deliverable_dir>/overrides.yaml`, making `pins` optional defaulting to `{}`), resolved at `plan-keywords.ts` / `buildPhrases` so `phrases.yaml` `pages[]` is the one contract every downstream phase reads.**
  - *Reason*: Fixes the earliest point that creates the page list (`buildPhrases`), matches the real scope of the decision (per-walk SOW cap, not permanent business fact), uses the existing local-only operator override file and `OVERRIDE_STALE` validation, and avoids adding any new file or business-record amend friction at the IA checkpoint.

### Fork 2: Form of the choice (explicit list vs cap by grouped volume vs per-office map)
- **Option 2A — Explicit list of service slugs only (e.g. `office_pages: [botox, fillers, ...]`; absent = all offerings; `[]` = none, hub-only)**
  - *Breaks/invites*: Operator cannot set a blind numeric cap before Phase 1k volumes are known without waiting for volumes (though no checkpoint exists before IA anyway, and an operator who knows their flagship services upfront can list them).
  - *Strengths*: Zero ambiguity (no tie-breaking or site-wide-vs-per-office aggregation rules), supports business-priority/high-margin picks over raw volume, supports `[]` (hub-only), and works identically on targeted single-office runs (`plan-keywords.ts --office` + `merge-office.ts`) where other offices' volumes aren't loaded.
- **Option 2B — Integer cap by grouped volume only (e.g. `office_pages_cap: 7`)**
  - *Breaks/invites*: Cannot express "these 6 top services plus coolsculpting, minus waxing" (high-volume low-margin vs flagship). Must define site-wide summed volume vs per-office ranking and tie-breaking. Per-office ranking breaks IA symmetry and `pairOf` merging; site-wide ranking cannot be recomputed during a single-office targeted run (`--office`) without reading the base `phrases.yaml`.
- **Option 2C — Union shape: `office_pages: string[] | number` (explicit list OR site-wide top-N cap by summed `grouped_volume`)**
  - *Breaks/invites*: Adds two code paths, tie-breaking rules (summed `grouped_volume` desc, record order on ties), and a single-office targeted-run hazard (a targeted `--office` run cannot recompute site-wide top-N across all offices, so `merge-office.ts` would have to intersect with `base.pages` or refuse replace mode).
  - *Strengths*: Lets an operator set `office_pages: 7` upfront before Phase 1k to skip wasted Chrome reads in Phase 1c when volumes aren't known yet, AND switch to an explicit slug list at the IA checkpoint.
- **Option 2D — Per-office service map (`{ <office>: [slug, ...] }`)**
  - *Breaks/invites*: Over-engineered for the ask (nobody asked for asymmetric office service matrices), breaks `pairOf` merges whenever offices disagree, and complicates navigation and `geo_service` rules.

- **Pick: Option 2A (explicit list `office_pages: string[]`, optional, absent = all offerings).**
  - *Reason*: Simplest unambiguous contract ("Only if new functionality is absolutely needed, add on to it"). In the real blueprint flow, the first checkpoint is IA, where `phrases.yaml` already lists every service's `grouped_volume` — picking 7 slugs from that list is trivial and handles flagship overrides, ties, `[]`, and targeted `--office` reruns cleanly. (If slot A specifically wants an upfront blind cap before Phase 1k to cut Phase 1c Chrome time, Option 2C is the narrowest extension, with the `mergeOffice` constraint handled explicitly.)

### Fork 3: What gets filtered in `phrases.yaml` (`pages[]` only vs `offices[].services` too)
- **Option 3A — Filter `phrases.pages` only; keep all offerings in `phrases.offices[].services` and `phrases.main_keywords`**
  - *Breaks/invites*: Requires `competition-reads.ts:planReads` (`:214, 216`) to filter `office.services` against `phrases.pages` before `.slice(0, cap)` (a 2-line fix). `ia-plan.ts:selectPages` still emits `keep (unread)` pairs for hub-only services (same as services past `read_services_per_office` today).
  - *Strengths*: Preserves all search volumes in `phrases.yaml` so the operator can inspect or change the choice at $0 without rerunning DataForSEO or LLM grouping; keeps `officeTotal` office ranking stable; keeps `test-audit-live-site` `service_rows` intact; keeps `candidates.yaml` and `groups.yaml` byte-equal on rerun.
- **Option 3B — Also drop unchosen services from `phrases.offices[].services`**
  - *Breaks/invites*: Destroys per-office volume data for unchosen services, distorts `officeTotal` ranking, breaks changing the choice at the IA checkpoint, and silently drops unchosen services from `test-audit-live-site/scripts/plan-audit.ts:353-365`.

- **Pick: Option 3A (filter `phrases.pages` only, fix `planReads` to slice only services present in `phrases.pages`).**
  - *Reason*: Separates **research facts** (`offices[].services`, `main_keywords`) from **planned pages** (`pages[]`), making `phrases.pages` the single source of truth for competition reads and IA while keeping all research data lossless.

### Fork 4: Timing & upstream artifact consistency (upfront vs IA checkpoint rerun)
- **Option 4A — Support both upfront and IA-checkpoint changes via existing deterministic rerun path (no new checkpoint)**
  - Upfront: set `office_pages` in `overrides.yaml` before `keyword-research` -> first pass of keywords, competition reads, and IA already honors it.
  - At IA checkpoint (the #882 med-spa case): operator sets/edits `office_pages` in `overrides.yaml` -> rerun `plan-keywords.ts` + `build-phrases.ts` ($0, reuses `candidates.yaml`, `groups.yaml`, `answers/` with 0 LLM/DataForSEO calls) -> rerun `plan-reads.ts` + `report-reads.ts` (reuses saved `reads/*.yaml`; 0 Chrome searches if all chosen services were already read, or runs `arch-extract-competition-data` `targeted` route only if `to-read > 0`) -> run `arch-create-ia` `targeted` route (drop marks in `competitors.yaml` for reads no longer in `report.yaml`, rerun `plan-pages.ts`, update IA/nav/plan, stamp + check).
  - Requires fixing stale `read.pages` in `competition-reads.ts:buildReport` (`:431`) and `ia-plan.ts:readInputs` (`:179`) so a retained saved read reports the current `reads-plan.yaml` `pages` rather than its frozen save-time `pages`.
- **Option 4B — Add a new operator checkpoint after `keyword-research` (before `competition-research`)**
  - *Breaks/invites*: Violates `local-business-website.md` `User Checkpoints` cadence ("only the top-level IA boundary..."), adds a manual stop to every single-office and small-service local walk that never hits a page cap, and still does not solve an operator changing their mind at the IA checkpoint.

- **Pick: Option 4A (no new checkpoint; deterministic $0 script replay at the IA checkpoint, plus upfront support before Phase 1k).**
  - *Reason*: Reuses the exact rerun machinery already built for `Accepted Title Suggestion` (`arch-create-ia/subroutines/targeted/apply-change.md`), adds no stop to routine walks, and keeps `phrases.yaml`, `reads-plan.yaml`, `report.yaml`, `competitors.yaml`, and `page-plan.yaml` strictly consistent.

### Fork 5: One-city (single-office or multi-office-same-city) walk behavior
- **Option 5A — Refuse `office_pages` in `plan-keywords.ts` when `gbp-profiles.yaml` has ≤ 1 distinct office city**
  - *Breaks/invites*: None — prevents a misconfiguration that has no valid meaning on a 1-city walk (where `city/<city>/<service>` is the only service page and no `service/<slug>` hubs exist).
- **Option 5B — Silently ignore `office_pages` on a 1-city walk**
  - *Breaks/invites*: Silently violates operator intent (e.g. a 2-office-in-one-city client sets `office_pages` expecting fewer pages and silently gets all 29).

- **Pick: Option 5A (refuse in `plan-keywords.ts` when distinct office cities across `gbp-profiles.yaml` ≤ 1, e.g. `OVERRIDE_STALE` or `OFFICE_PAGES_SINGLE_CITY`).**
  - *Reason*: Signpost 3a — fail fast at the earliest point before writing `plan.yaml`. Must count distinct cities from full `gbp-profiles.yaml`, not `plan.offices`, so targeted `--office` runs on multi-city businesses still apply `office_pages`.

---

## Pitfalls

1. **`planReads` slicing `office.services` before filtering to `phrases.pages` (`competition-reads.ts:214, 216`)**
   - *Failure*: Chosen office-page services ranked #11+ by volume get pushed into `service_limit` while unchosen top-10 services waste `cap` slots.
   - *Removal*: Filter `office.services` to those with `servicePage(office, service)` present in `phrases.pages` *before* `.slice(0, cap)` and `.slice(cap)`.
2. **Stale `pages` on retained saved reads after narrowing (`competition-reads.ts:391, 431`; `ia-plan.ts:179`)**
   - *Failure*: If a saved read `id` stays in `plan.reads` (e.g. two services shared a head term at the same office, one kept and one dropped), `reads/<id>.yaml` still holds the dropped `city/<c>/<s>` key. `buildReport` copies `read.pages` verbatim, and `ia-plan.ts` reads `read.pages` from disk, causing `suggestionsDue` (`:298-307`) and `cityBand` (`:243-257`) to act as if the dropped office page still exists.
   - *Removal*: In `buildReport`, emit `pages: planned.pages` from `reads-plan.yaml` (keeping `reads/<id>.yaml` immutable history); in `ia-plan.ts:readInputs`, set each loaded read's `pages` from `report.reads`'s `entry.pages`.
3. **Targeted single-office rerun (`--office`) resurrecting dropped office pages (`keyword-research.ts:841, 923`)**
   - *Failure*: Inside a `--office` targeted run, `plan.offices.length === 1` (`cityOffices.length === 1`). If `buildPhrases` only applied `office_pages` when `cityOffices.length > 1`, `merge-office.ts` replace mode (`:923`) would splice all 29 `city/<city>/*` pages back into `phrases.yaml`.
   - *Removal*: Evaluate multi-city eligibility in `localPlan` against full `gbp-profiles.yaml` distinct cities (`:383`), store `office_pages` on `plan.yaml` (optional, present only when configured), and have `buildPhrases` apply `plan.office_pages` whenever present regardless of `plan.offices.length`.
4. **Two offices in the same city treated as multi-city (`keyword-research.ts:803-805, 841`)**
   - *Failure*: A business with 2 offices both in Buffalo has `gbp.offices.length === 2` but `cityOffices.length === 1`, so it produces NO `service/<slug>` hubs. Allowing `office_pages` there would drop services entirely with no hub fallback.
   - *Removal*: Check distinct cities (`unique(gbp.map(o => slugify(cityOf(o.read_place)))).length > 1`), not `gbp.offices.length > 1`.
5. **Duplicate or unknown slugs in `office_pages`**
   - *Failure*: Duplicate slugs emit duplicate `city/<c>/<s>` entries in `phrases.pages`, tripping downstream checks; misspelled or `never_page` slugs silently produce fewer pages than expected.
   - *Removal*: Validate every `office_pages` slug in `plan-keywords.ts` against `plan.offerings` (`OVERRIDE_STALE`, matching `planPins` and `planMainKeywordPins`) and refuse duplicates.
6. **Recorded `ia-spine` fixture drift (`ia-spine.test.ts:613`)**
   - *Failure*: Adding a mandatory key (e.g. `office_pages: []`) to `PLAN_SHAPE` breaks byte-equality against committed `plan.yaml` fixtures and forces unnecessary re-recordings.
   - *Removal*: Keep `office_pages` optional in `PLAN_SHAPE` (`optional(list(text))`) and omit it from `plan.yaml` when unset (exact pattern of `main_keyword_pins` at `keyword-research.ts:166` and `plan-keywords.ts:64`).
7. **`geo_service` (#703) for a hub-only service (`ia-plan.ts:465, 473-501`)**
   - *Failure*: `entryProblems` requires a `geo_service` entry's `services[0]` to be held by one of that office's `city_service` routes (`SERVICES_MISMATCH`). A hub-only service has no `city_service` route, so `check-page-plan.ts` refuses a `geo_service` page for it.
   - *Removal*: Either keep this invariant intentionally and state it in `local-pages.md` ("a service gets a `geo_service` page only if it has a `city_service` page at that office"), or relax `servicesHold` for `geo_service` to accept any service present on `service/<slug>` or `city/<c>/<slug>`. (Confirm in Questions below.)
8. **IA mapping prose drift (`arch-create-ia/subroutines/mapping/local-pages.md`)**
   - *Failure*: `local-pages.md` (`Office Landing Pages`) instructs the IA model to create one `city/<city>/<service>` per service unconditionally; the model could invent routes for unchosen services and hit `PAGE_KEY_UNKNOWN`.
   - *Removal*: Update `local-pages.md` (`Office Landing Pages`, `Service Pages and Merges`) to state that multi-town runs create one `city/<city>/<service>` per `city/<city>/<service>` key in `phrases.yaml` and one `/<service>` hub per `service/<service>` key.

---

## Reuse or removal

- **Reuse (no new mechanism)**:
  - `<deliverable_dir>/overrides.yaml` (`keyword-research.ts:449-505`, `plan-keywords.ts:50-65`): already local-only, operator-editable, validated against `plan.offerings` (`OVERRIDE_STALE`), and wired into both `default` and `targeted` routes. Make `pins` optional (`optional(mapOf(mapOf(text)))`) so an overrides file holding only `office_pages` (or `main_keyword`) needs no dummy `pins: {}`.
  - `phrases.yaml` `pages[]` (`keyword-research.ts:833-844`): already the single page-key contract read by `ia-plan.ts` (`pageProblems`, `placeCells`, `selectPages`, `mergeProblems`). Filtering here requires **zero** new exemptions in `pageProblems` (`PAGE_UNCOVERED`), `placeCells`, `wireframe`, `check-seo-plan.ts`, `map-unit-types.ts`, or `carry-wireframe-briefs.ts`.
  - `arch-extract-competition-data` `savedReads` (`competition-reads.ts:405-406`) and `arch-create-ia/subroutines/targeted/apply-change.md` (`Accepted Title Suggestion`): already handle re-planning over saved reads and dropping superseded marks from `competitors.yaml`.
- **Remove**:
  - `always_page` in `business-facts.ts` (`:18, 64, 135, 142`), `admin-add-business-records/SKILL.md` (`Step 2: Create Missing Records`), and `business-facts-check.test.ts` (`:173-200`): **completely dead code** with zero readers in the repo. Removing it eliminates a misleading knob that invites operators to think `facts/services.yaml` controls per-service page inclusion. (Keep `never_page`, which `wireframe-evidence.ts:281` actively reads and `ia-spine.test.ts:3992, 4185` tests.)
  - (Optional adjacent cleanup noted during read: `stamp-page-plan.ts:42` still requires `--phrases` on the CLI even though `stampPlan` no longer uses it — separate from #882, do not bundle unless wanted.)

---

## Proofs

All deterministic over existing `fixtures/ia-spine/` Buffalo recordings and hand-built temp fixtures (zero live DataForSEO calls, zero browser/Chrome runs, zero LLM calls; Signpost 6a):

1. **Default / backward compatibility (Buffalo fixture replay)**: Running `plan-keywords.ts` -> `build-phrases.ts` -> `plan-reads.ts` -> `report-reads.ts` -> `plan-pages.ts` -> `check-page-plan.ts` with no `office_pages` produces byte-identical `plan.yaml`, `phrases.yaml`, `reads-plan.yaml`, and passing IA check.
2. **Subset selection end-to-end (Buffalo 3-city fixture, e.g. `office_pages: [bed-bugs, ticks]` — deliberately picking #1 and #12 by volume, where `ticks` is ranked past `read_services_per_office: 10`)**:
   - `plan-keywords.ts` writes `office_pages: [bed-bugs, ticks]` into `plan.yaml`.
   - `build-phrases.ts` keeps all 12 services in `offices[].services` and `main_keywords`, keeps all 12 `service/<slug>` hubs in `pages[]`, and emits ONLY `city/<city>/bed-bugs` and `city/<city>/ticks` (6 city-service pages instead of 36).
   - `plan-reads.ts` plans reads for BOTH `bed-bugs` and `ticks` in all 3 offices (proving `ticks` is not pushed into `service_limit` by unchosen higher-volume services!), plans 0 reads for the 10 unchosen services, and lists the 10 hub-only `service/<slug>` pages under `unread` (`hub_term`) with 0 `service_limit` entries.
   - `report-reads.ts` drops previously saved reads for unchosen services and updates `reads[].pages` from the current `reads-plan.yaml` even when a retained read originally shared a query with a dropped office page (explicit shared-query regression test!).
   - `plan-pages.ts` prints `cells` for only the 6 city-service pages + 12 hubs + 3 cities + home, and does not demand `suggestions_due` for dropped services.
   - `check-page-plan.ts` exits 0 on a narrowed IA + `page-plan.yaml` (all 12 hubs + 6 city-service pages, no `PAGE_UNCOVERED`), and still exits 1 with `PAGE_UNCOVERED` if a *chosen* `city/<city>/bed-bugs` is missing or `PAGE_KEY_UNKNOWN` if a *dropped* `city/<city>/ants` is left in `page-plan.yaml`.
   - Downstream boundary smoke: `build-parse-list.ts` + `plan-units.ts` on the narrowed stamped plan produce `{ kind: 'facts_only', reason: 'unread' }` with briefs for hub-only `SERVICE` routes and normal reads for chosen `SERVICE-LOCATION` routes; `map-unit-types.ts` and `carry-wireframe-briefs.ts` exit 0.
3. **Empty list (`office_pages: []`)**: Produces 0 `city/<city>/<service>` pages, keeps all 12 `service/<slug>` hubs, `plan-reads.ts` plans only home + city reads, and hub-only IA passes `check-page-plan.ts`.
4. **Targeted `--office` merge (`plan-keywords.ts --office sanborn-ny` + `merge-office.ts`)**: Replace mode preserves the narrowed `city/sanborn/*` subset and does not re-inject dropped services.
5. **Refusals**:
   - Unknown or duplicate service slug in `office_pages` -> `plan-keywords.ts` exits 1 (`OVERRIDE_STALE` / duplicate refusal), writing nothing.
   - Single-city business (1 office, and 2 offices in the same city) with `office_pages` set -> `plan-keywords.ts` exits 1 before writing `plan.yaml`.
   - `always_page` removed from `facts/services.yaml` -> `check-business-facts.ts` refuses `always_page` as `UNKNOWN_KEY`; `never_page` still passes and `wireframe-evidence.ts:offeredMatcher` test still passes.

---

## Questions the intake does not ask

1. **Upfront numeric cap (`office_pages: 7`) vs explicit slug list only?** Is an operator expected to set a blind top-N cap *before* Phase 1k to save ~12 minutes of Chrome reads in Phase 1c, or is setting explicit slugs (at the IA checkpoint after volumes are visible, or upfront for known flagship services) sufficient?
2. **Hub-only services and competition reads**: When a service has no office pages, should its `service/<slug>` hub stay `unread` (`hub_term` -> `facts_only` in wireframing, matching today's hub rule), or should hub-only services be eligible for a single competition read at the main office up to `read_services_per_office`?
3. **`geo_service` (#703) for a hub-only service**: Should a business be allowed to request a `geo_service` (service-in-suburb) page for a service that has a `/<service>` hub but no `city_service` page, or should `ia-plan.ts:entryProblems` keep requiring a `city_service` page at that office?
4. **Deleting dead `always_page` from `facts/services.yaml`**: Confirm whether deleting `always_page` (zero readers anywhere) is in scope here under Signpost 3a & 8a, or if any consumer repo outside this tree writes `always_page` in `facts/services.yaml` and would hit `UNKNOWN_KEY`.
5. **Does `test-audit-live-site` want local-pack SERP tasks for all offered services (`phrases.offices[].services`) or only planned office pages (`phrases.pages`)?** Keeping `phrases.offices[].services` intact preserves current live-site-audit behavior (measuring local-pack rankings for all offered services at every office), which is right unless the operator wants audit spend capped to `office_pages` too.
