# Territory Map: area-facts-in-context (Slot C)

Inspected on framework `main` (`9a0712d9a`, 2026-11-19). Lock (`forks/seed-decision-724.md`, Ivan Juras 2026-11-19): *"area facts have to be tied into the content so they're not sticking out on their own. They have to be in the context of the main topic of the page."* Steered by `forks/signposts.md` (1a, 3a, 4a, 5a, 6a).

Evidence tiers used below: **[repo-verified, 2026-11-19]** (read directly on framework `main`), **[chart-draft, 2026-11-19]** (read in unlanded sibling chart drafts), **[intake-report, 2026-11-19]** (unverified consumer-repo claim from `INTAKE.md`, not directly inspected).

---

## 1. Material Forks

### Fork 1: Single rule home vs per-unit copies (`writer-brief.md` § 5 vs 4 unit files)
On `main`, `writer-brief.md` § 5 (`:27-29`) has no `area_facts` rule; four unit files (`location-page.md:184`, `service-page.md:254`, `core-homepage.md:136`, `core-contact.md:139`) carry identical copies **[repo-verified, 2026-11-19]**. Waiting `writer-follows-spec` drafts (`writers-write-the-spec-sections` D2, `writers-write-full-unique-pages` T2/T4/T6) move the rule into `writer-brief.md` § 5 and remove the four copies **[chart-draft, 2026-11-19]**.
- **1a. Put the tie-in-or-omit rule once in `writer-brief.md` § 5, sequenced after `writers-write-full-unique-pages` (or, if dispatched before it, collapse the four per-unit rules into pointers to § 5 while keeping `location-page.md:118` for `research-route.test.ts:77-78`).**
  - *Breaks/invites:* Sequencing waits on `writer-follows-spec`'s pending paid grant (N2); collapsing early creates merge churn with `#721` D2/D4.
- **1b. Add the tie-in rule to `writer-brief.md` § 5 AND update all four unit files in place on current `main`.**
  - *Breaks/invites:* Maintains five copies of one rule that immediately conflict with `#721` D2 and `#722` T6.
- **1c. Fold #724's § 5 wording and proof case into `writers-write-full-unique-pages` (#722) instead of a separate leaf.**
  - *Breaks/invites:* Saves one paid `write-batch` capture, but reopens a settled sibling leaf draft and couples #724 to #722's larger scope (against signpost 5a).
- **Pick: 1a (sequenced after `writers-write-full-unique-pages`, matching signpost 1a).** One rule in `writer-brief.md` § 5 automatically reaches every unit, batch worker, targeted repair, and `write-review-copy` via `context_loading.always` (`write-content/SKILL.md:74`) and `writer_brief_path` (`write-review-copy/SKILL.md:107`).

### Fork 2: Upstream `local-area` topic producer (`assemble-wireframes.ts:281`) and review alignment
`place-pages` #709 already landed on `main` (`fd7453163`): `assemble-wireframes.ts:281` appends `{ topic: "Local facts about ${page.area}, this page's own area", source: entry.source }` to every page brief with `area` **[repo-verified, 2026-11-19]**. Like Buffalo's hand-written `overrides.yaml` topic **[intake-report, 2026-11-19]**, this framework topic asks for bare town facts with no subject tie-in — while `lanes/website.md:33` treats any uncovered `required_topics` entry as a brief miss **[repo-verified, 2026-11-19]**.
- **2a. Update both the upstream topic producer AND writer/review rules (split into two leaves per signpost 4a/5a):**
  - *Deterministic leaf ($0):* Change `assemble-wireframes.ts:281` (and `arch-create-wireframe/kit/contracts.md:202`, `libraries/section-patterns.md:36`) so the `local-area` topic explicitly asks for local facts tied to the page's subject (e.g., `Local facts about <area> in the context of this page's subject`), update `ia-spine.test.ts:4451-4452`, and regenerate deterministic Buffalo briefs.
  - *Writer/review leaf:* Add the tie-in-or-omit rule in `writer-brief.md` § 5 (covering operator topics and non-`local-area` sections too) and align `lanes/website.md:29,33`.
  - *Breaks/invites:* Editing `arch-create-wireframe/kit/contracts.md` and `section-patterns.md` formally touches `pool-stems` kit inputs (same deferred-rerecord posture `place-pages/forks/recordings-and-split.md` already uses for stage 6).
- **2b. Update `writer-brief.md` § 5 and `lanes/website.md` only; leave `assemble-wireframes.ts:281` untouched.**
  - *Breaks/invites:* Every geo/town spec continues carrying an upstream required topic asking for bare local facts without subject context, forcing writers and reviewers to override the section brief on every page.
- **2c. Update `writer-brief.md` § 5 only; leave both `assemble-wireframes.ts:281` and `lanes/website.md` untouched.**
  - *Breaks/invites:* `lanes/website.md:29` checks only factual accuracy (passing standalone trivia) while `:33` flags an omitted trivia row's uncovered topic as a brief miss (re-inserting trivia).
- **Pick: 2a.** Fixes the wrong prompt at the producer (signpost 3a), isolates zero-cost deterministic work from paid proof work (signpost 4a), and eliminates the writer-vs-review contradiction.

### Fork 3: `facts/local.md` research producer (`write-research-voc/libraries/local-facts.md`)
Framework `local-facts.md:38,99` asks for "a few solid entries per place" and leads with `history (founding, past events)` with zero guidance to prefer facts relevant to the business's work **[repo-verified, 2026-11-19]**. Framework's own committed `local/recording` specs (`sports-injury.yaml`, `post-surgical-rehab.yaml`, `summit.yaml`) prove this produces the exact same founding/name-origin trivia seen on Buffalo (`Summit incorporated March 23, 1869`, `New Providence first called Turkey Town`, `Chatham renamed from John Day's Bridge in 1773`) **[repo-verified, 2026-11-19]**.
- **3a. Keep `local-facts.md` untouched in this chart; track business-relevant fact gathering as a separate follow-on seed (or optional third leaf).**
  - *Breaks/invites:* Until research improves, many town pages whose allocated rows are all founding/name-origin trivia will drop every row and run thin in `local-area`.
- **3b. Add relevance guidance to `local-facts.md` Method step 3 (prefer facts that connect to the business's services/customers — housing stock, terrain, climate, transit, local activity — over bare founding dates or name origins; keep schema and `check-local-facts.ts` unchanged).**
  - *Breaks/invites:* Changes a model-facing input to `write-research-voc` route `local`, invalidating `local/recording` S1–S3 and `sab-recording` S1 (live web/browser recapture) and risking `capture-local.ts:470` `yearPlant` if no 4-digit year row is gathered.
- **3c. Drop `history` from `local-facts.md`'s `type` enum and `check-local-facts.ts`.**
  - *Breaks/invites:* Breaks existing `facts/local.md` files and bans legitimate subject-tied history (e.g., 1920s housing stock for plumbing/roofing/pests).
- **Pick: 3a for this chart's required leaves, with 3b flagged as an explicit optional leaf best coordinated before `place-pages` `area-facts-follow-the-place` runs its already-planned S1 recapture.** Keeps #724 scoped to its locked writer/content decision without forcing a live web-research capture (signposts 4a, 5a).

### Fork 4: Scope across row origins (`research` vs `folder`) and unflattering facts in prep
`INTAKE.md:36,50` notes that Buffalo prep dropped unflattering facts (including on-topic rats in Lafayette Square) due to operator-handoff point 15, not framework text **[intake-report, 2026-11-19]**. Framework `extract-unit-specs.md:764-780` and `allocate-area-facts.ts` have no sentiment filter **[repo-verified, 2026-11-19]**, and `place-pages/forks/area-facts.md` Taken 4 already keeps negative facts **[chart-draft, 2026-11-19]**.
- **4a. Apply the tie-in-or-omit rule uniformly to all `inputs.area_facts` rows (`origin: research` and `origin: folder`) in `writer-brief.md` § 5, state that subject tie-in (not flattery) decides whether a row is used, and do NOT edit `extract-unit-specs.md` Step 5b.**
  - *Breaks/invites:* Leaves Step 5b silent on sentiment (acceptable since no sentiment filter exists in framework text and `#719` owns Step 5b).
- **4b. Also add a "never filter by sentiment" line to `extract-unit-specs.md` Step 5b.**
  - *Breaks/invites:* Edits a prep model-facing file owned by `#719`, adding file overlap and making prep recordings formally stale just to negate a rule that never existed in framework text.
- **Pick: 4a.** Zero prep churn; directly implements the operator's test (subject relevance, including unflattering on-topic facts) in § 5.

### Fork 5: Review lane (`lanes/website.md`) enforcement of tie-in vs brief-miss
- **5a. Update `lanes/website.md:29` (point 8: check both factual accuracy against `inputs.area_facts` AND subject tie-in — weave in honestly or remove standalone trivia) and `:33` (point 12: omitting untieable `area_facts` rows documented in `Handoff Notes` is not a brief miss).**
  - *Breaks/invites:* Modifies a `write-review-copy` model-facing file (needs review coverage in the paid proof run; shares file with `#722` T9).
- **5b. Rely on `write-review-copy/SKILL.md:107` ("The writer brief is the rule") with no `lanes/website.md` edit.**
  - *Breaks/invites:* Point 8 stays scoped to date/number accuracy and point 12 still flags uncovered `local-area` topics as brief misses.
- **Pick: 5a.** Prevents review from undoing writer omissions or approving bolted-on trivia.

### Fork 6: Recording omitted rows in `## Handoff Notes` (no script gate)
Whether an `area_facts` row ties to a page's main topic is a model's choice (`standing-design.md:11`).
- **6a. Require the writer to record omitted `area_facts` row ids and brief reason in `## Handoff Notes` (`Decisions`, plus `Open` when a `local-area` section had no usable local facts); add NO new script gate on page prose or Handoff Notes wording.**
  - *Breaks/invites:* Relies on reviewing seat / `write-review-copy` reading rather than automated prose checking (by design under signpost 3a and `standing-design.md:11`).
- **6b. Silent omission (no Handoff Notes entry).**
  - *Breaks/invites:* Neither `write-review-copy` nor the reviewing seat can distinguish intentional #724 drops from missed `inputs.area_facts` or neglected `local-area` briefs; hides empty-pool town pages from operators.
- **6c. Add a script gate checking subject keywords near `area_facts` sentences.**
  - *Breaks/invites:* Violates `standing-design.md:11` (proxy for a model's choice) and signpost 3a.
- **Pick: 6a.** Satisfies `standing-design.md:11` ("records the choice, its reason and the evidence it weighed in an artifact the work already writes") and gives `write-review-copy` the signal it needs for Fork 5a.

---

## 2. Practitioner Questions

1. **Fake appositive bridges:** How do we word § 5 so models do not comply by writing *"Serving Sanborn, which was renamed in 1866 after Ebenezer Sanborn, with bed bug treatment"*? The rule must distinguish a real topical connection (housing age, terrain, climate, local traffic/activity affecting the problem or service) from a decorative clause bolting the service name onto trivia.
2. **Multi-service location/geo pages:** What is "the main topic of the page" on a `location-page` (`/locations/buffalo-ny/alden`, `/locations/summit/`) that covers the whole business rather than one service? Place-character facts tied to the business's work in that town (e.g., wooded lots for pests, running trails/colleges for sports PT) qualify; bare founding dates and name origins still do not.
3. **All-trivia fallback in `local-area`:** When every assigned `area_facts` row is dropped on a page whose wireframe requires `local-area` (the exact Sanborn/Alden repro **[intake-report, 2026-11-19]**), what keeps `<!-- section: local-area -->` valid for `check-writing-pages.ts` without inventing unrecorded local facts? (Confirmed served area, office/coverage logistics from records, conditional general trade context per `#722` T4, internal links — kept short and unpadded.)
4. **`origin: folder` wording:** `location-page.md:184` says a `folder` row's `text` is "used as written". Can a writer weave a `folder` row's factual wording into a subject-tied sentence without altering its meaning, and drop a non-substantive/untieable `folder` row (e.g. `"FIXTURE invented place"` in `local/recording` `summit.md:65`)?
5. **Non-`local-area` sections:** `local/recording` uses section ids `areas-served` and `local-context` (not `local-area`), and `core-homepage`/`core-contact` can carry `area_facts` **[repo-verified, 2026-11-19]**. The § 5 rule must bind `inputs.area_facts` across every section id and unit type, not only `local-area`.
6. **Exact `capture-local.ts` S6 interaction:** `capture-local.ts:470` (`yearPlant`) picks a 4-digit-year row from `spec.inputs.area_facts` (not from the written page) and appends a shifted-year standalone sentence to the written page before S6 review; `local-area-facts.test.ts:79-86` passes if review either corrects the year OR removes the sentence **[repo-verified, 2026-11-19]**. So S6 remains compatible with #724 as long as `facts/local.md` still has at least one 4-digit-year row (a guard if Fork 3b is ever taken).

---

## 3. Lifetime Pitfalls

| # | Pitfall | Removed by |
|---|---|---|
| P1 | **Throat-clearing fake tie-ins** ("Serving X, founded in 1823, for Y") satisfy "tied in" superficially without removing trivia. | Explicit anti-pattern wording in `writer-brief.md` § 5 + proof run with mixed (tieable + trivia) spec read by the reviewing seat. |
| P2 | **Writer-vs-review tug-of-war:** writer drops trivia; `write-review-copy` sees `local-area` topic uncovered and re-inserts it as a brief miss (or passes standalone trivia under accuracy-only point 8). | Options 2a + 5a + 6a (subject-tied wireframe topic, updated `lanes/website.md` points 8 & 12, Handoff Notes omission record) + review pass in proof run. |
| P3 | **Empty `local-area` section or hallucinated local filler** when every `area_facts` row on a spec is trivia (Sanborn/Alden case). | Explicit empty-usable-facts fallback in § 5 + trivia-only spec in proof run checked by `check-writing-pages.ts` and read by reviewing seat. |
| P4 | **Upstream trivia starvation:** `local-facts.md:38,99` keeps producing founding dates/name origins, leaving town pages with zero usable facts after #724 drops them. | Handoff Notes `Open` trail surfaces zero-usable-fact pages; follow-on leaf (Option 3b) before or alongside `#719`'s S1 recapture. |
| P5 | **Rule drift / merge collision with `writer-follows-spec` (`#721`, `#722`) and breaking `research-route.test.ts:78`.** | Option 1a: sequence writer/review leaf after `writers-write-full-unique-pages`; keep `location-page.md:118` (`inputs.area_facts`) intact; run `research-route.test.ts` and `website-writer-context.test.ts`. |
| P6 | **Uninvestigated recording staleness:** `write-content/SKILL.md:74` injects `writer-brief.md` into all routes (`always`), touching 30+ committed recordings; blindly re-recording explodes budget, silently ignoring violates `standing-design.md:16`. | Explicit per-recording effect audit (Section 5 below), deterministic/paid leaf split (signpost 4a), and scoped paid grant covering only `area_facts`-bearing writer/review stages. |
| P7 | **Script-proxy gate on prose** (asserting every `area_facts` row appears, or scanning for service keywords beside area facts). | Standing-design line (`standing-design.md:11`) and signpost 3a: keep keep-vs-drop and tie-in quality strictly model-choice, verified by reviewing-seat read. |
| P8 | **Stale `ia-spine.test.ts` and Buffalo briefs** when `assemble-wireframes.ts:281` topic text changes. | Leaf 1 updates `ia-spine.test.ts:4451-4452`, regenerates deterministic Buffalo assembled briefs, and passes `bun test ./.claude/hooks/tests/ia-spine.test.ts` with one deliberate break. |

---

## 4. Live Surfaces (All **[repo-verified, 2026-11-19]**)

### Writer brief, units, batch & targeted repairs
- `.claude/skills/write-content/libraries/writer-brief.md:23-29` — § 4 (`Page job`) and § 5 (`Facts only from records`); injected into every `write-content` route and `write-batch` worker (`write-content/SKILL.md:69,74,259`, `write-batch/SKILL.md:67,71`, `targeted/apply-change.md:28`, `targeted/violations.md:55`). Currently omits `area_facts`.
- `.claude/skills/write-content/subroutines/units/location-page.md:86,118,175,184,241` — declares `inputs.area_facts` (`:118`, pinned by `research-route.test.ts:78`), placeholder `[Area context from inputs.area_facts]` (`:175`), `**Area rows:**` rule (`:184`, no subject tie-in), checklist (`:241`).
- `.claude/skills/write-content/subroutines/units/service-page.md:254` — duplicate `inputs.area_facts` rule (no subject tie-in).
- `.claude/skills/write-content/subroutines/units/core-homepage.md:136` — duplicate `inputs.area_facts` rule (no subject tie-in).
- `.claude/skills/write-content/subroutines/units/core-contact.md:139` — duplicate `inputs.area_facts` rule (no subject tie-in).
- `.claude/skills/write-content/kit/contracts.md:141-146` — `inputs.area_facts` spec schema (`origin: research | folder`).

### Prep & allocation
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:252,423-436,764-780,884-891` — Step 2.6b allowlist (`area_facts[]`), local spec template, Step 5b allocation instructions (no sentiment filter), Step 7 `AREA FACTS`.
- `.claude/skills/write-content/scripts/allocate-area-facts.ts:37-79,116-121,123-157` — `allocateAreaFacts()`, `heldIds()`, CLI; round-robin allocator with no sentiment or relevance filter.

### Copy review
- `.claude/skills/write-review-copy/SKILL.md:107,123-126` — loads `writer_brief_path` whole as the rule; Step 4 four questions (sense, record, voice, brief).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md:10,12,29,33` — loads `writer-brief.md` and `inputs.area_facts[]`; point 8 (`:29`) checks local numbers/dates/names for accuracy only (no tie-in check); point 12 (`:33`) treats uncovered `required_topics` as brief misses.
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — structural invariant check only (no `area_facts` check).

### Wireframing (upstream `local-area` topic)
- `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts:55,127-128,166,277-282` — `LOCAL_AREA`; appends `Local facts about ${page.area}, this page's own area` to `local-area` `required_topics` (no subject tie-in); appends `overrides.yaml` operator topics verbatim.
- `.claude/skills/arch-create-wireframe/kit/contracts.md:198-203,286-298` — § Local Area (exact topic string) and § Overrides.
- `.claude/skills/arch-create-wireframe/libraries/section-patterns.md:36` — `local-area` pattern description.
- `.claude/skills/arch-create-wireframe/subroutines/finalize/pool-stems.md:62`, `definition/section-skeleton.md:24,43`, `scripts/verify-section-traceability.ts:181-182` — require `local-area` on stems holding `city_service` or `area` (`AREA_SECTION_MISSING`).

### Local facts producer & tests
- `.claude/skills/write-research-voc/libraries/local-facts.md:3,31-40,84-103`, `subroutines/discovery/gather-local-facts.md:1-19`, `subroutines/finalize/save-local-facts.md:1-19`, `scripts/check-local-facts.ts` — produces/checks `facts/local.md` (no business-relevance guidance).
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — structural page verifier (checks section markers and H1; does not check `area_facts` usage).
- Tests & capture drivers: `.claude/hooks/tests/website-writer-context.test.ts:108-119,279-322`; `research-route.test.ts:74-80`; `local-area-facts.test.ts:58-104`; `client-voice-spine.test.ts:864-1060`; `area-facts-allocation.test.ts:1-320`; `ia-spine.test.ts:4451-4457,5355-5371,6176-6190`; `fixtures/client-voice-spine/scripts/capture-local.ts:468-547` (`yearPlant`, `pricePlant`, `review`).

---

## 5. Proof Plan & Recording Impact (`standing-design.md`)

Split into two leaves (signposts 4a, 5a) so a refused paid grant never blocks the deterministic wireframe fix:

### Leaf A (deterministic, $0 — no paid call)
- **Scope:** `assemble-wireframes.ts:281`, `arch-create-wireframe/kit/contracts.md:202`, `libraries/section-patterns.md:36`, `ia-spine.test.ts:4451-4452`, and deterministic regeneration of committed `ia-spine/wireframes/buffalo` assembled briefs (`run/` and `first/`).
- **Proof:** Mechanical (one right answer). `bun test ./.claude/hooks/tests/ia-spine.test.ts` (`[wf-a1]`, `[wcp-a1]`) fails red before / passes after, plus one deliberate break turning it red.
- **Recording effect:** `kit/contracts.md` and `section-patterns.md` are kit inputs to `pool-stems` (`ia-spine/wireframes/{buffalo,ecommerce,national}/session/04-finalize`, `06-finalize-rerun`), which only writes sidecars (`local-area` section id + `locations/<office>/geo-areas.md`), never the assembly-appended topic. Per `place-pages/forks/recordings-and-split.md` precedent, recorded sidecars remain valid and stage 6 re-record stays deferred.

### Leaf B (writer + review rule, requires paid grant under N1)
- **Scope:** `writer-brief.md` § 5 tie-in-or-omit rule (including anti-fake-bridge wording, trivia-only fallback, unflattering-but-on-topic retention, and `## Handoff Notes` omission record), `write-review-copy/subroutines/lanes/website.md:29,33`, and removing/updating any remaining per-unit copies if `#721`/`#722` have not landed yet.
- **Mechanical checks ($0):** `bun test ./.claude/hooks/tests/website-writer-context.test.ts` and `research-route.test.ts`; reviewing seat reads rendered `write-batch` context and `lanes/website.md` (no grep gate).
- **Model-choice proof (paid, 1 bounded `write-batch` + 1 `write-review-copy` run under operator grant):** Synthetic local fixture (no client text) with:
  1. A town service spec holding one tieable row (e.g., housing/terrain/activity), one untieable founding/name-origin trivia row, and one unflattering-but-on-topic row -> reviewing seat verifies tieable + on-topic unflattering rows are woven into the subject, trivia row is omitted and logged in `## Handoff Notes`.
  2. A trivia-only town/location spec -> reviewing seat verifies trivia is omitted and logged, `local-area` stays non-empty without invented local claims, and `check-writing-pages.ts` exits 0.
  3. `write-review-copy` route `website` on those pages plus one planted standalone trivia sentence -> reviewing seat verifies review removes or genuinely ties in the planted trivia, does NOT re-insert the omitted trivia as a brief miss, and `check-review-edit.ts check` exits 0.
- **Committed recordings audit (`standing-design.md:16`):**
  - **Directly invalidated (exercise `area_facts` with changed instructions):** `client-voice-spine/local/recording/05-s5-write-1` (`meta-batch-slot-6`) and `06-s6-review` (`write-review-copy`, replayed by `local-area-facts.test.ts`). On `main`, S5's recorded `summit.md` and `sports-injury.md` literally emit standalone founding/name-origin trivia **[repo-verified, 2026-11-19]**. Needs recapture under grant (or sequenced right before `#719`'s full `local/recording` S1–S7 recapture so S5–S6 are only paid for once).
  - **Formally touched via `context_loading.always` (`writer-brief.md`) or `lanes/website.md`, investigated as unaffected (no `area_facts` in specs, or prep-only with no copy written):** `client-voice-spine/website/{happy,stop,neutral,no-voc,no-voc-approved,refine,repair,rewrite}/*`; `client-voice-spine/ecommerce/*`; `client-voice-spine/review/website/01-review`; `client-voice-spine/local/recording/{04-s4-prep,07-s7-prep-rewrite}` and `sab-recording/02-s2-prep`; `writer-proof/recordings/writer`. No re-record required for these under `standing-design.md:16` once this investigation is recorded.
  - **Unaffected unless Fork 3b is chosen:** `client-voice-spine/local/recording/01..03` and `sab-recording/01` (`write-research-voc`).

---

## 6. Overlap with Open Charts

| Open chart / leaf | Status on `main` | Overlap type | Detail & sequencing |
|---|---|---|---|
| `writer-follows-spec` / `writers-write-the-spec-sections` (#721) | Draft, waiting on grant N2 **[chart-draft, 2026-11-19]** | **File overlap + soft structural dependency** | D2 moves the 4 per-unit area-facts rules into `writer-brief.md` § 5 and deletes the 4 unit copies (`location-page.md:184`, `service-page.md:254`, `core-homepage.md:136`, `core-contact.md:139`). Leaf B either runs after it (editing § 5 once) or must handle all 4 unit files too. |
| `writer-follows-spec` / `writers-write-full-unique-pages` (#722) | Draft, blocked by #721, waiting on grant N2 **[chart-draft, 2026-11-19]** | **Heavy file overlap + operational dependency** | Rewrites the exact same lines in `writer-brief.md` § 5 (T2/T4 "The place itself") and `lanes/website.md` (T9), and runs a paid `write-batch` capture on sibling town specs with `area_facts`. Operationally, #724's trivia-only fallback relies on #722's T2/decision-4 loosened truth rule so `local-area` can still state confirmed-area and general trade context without a local fact row. **Sequencing Leaf B after `writers-write-full-unique-pages` (signpost 1a) avoids both merge conflicts and double paid captures.** |
| `place-pages` / `page-sources-follow-the-office` (#710) & `page-briefs-name-their-area` (#709) | **Already landed on `main`** (`cd1689517`, `fd7453163`) **[repo-verified, 2026-11-19]** | **No open-chart conflict** | `#709` created `assemble-wireframes.ts:281` on `main`; Leaf A updates that live line directly with zero open-chart conflict. |
| `place-pages` / `area-facts-follow-the-place` (#719) | Draft, waiting on grant N2 **[chart-draft, 2026-11-19]** | **No code dependency; shared recording overlap (`local/recording`)** | Owns Step 5b and `allocate-area-facts.ts` (already keeps negative facts per `forks/area-facts.md` Taken 4) and keeps the `inputs.area_facts` row schema unchanged, so Leaf B consumes nothing from `#719`. However, `#719` recaptures `client-voice-spine/local/recording` S1–S7 (including S5 write & S6 review). Coordinating order (landing Leaf B — and optional Fork 3b if taken — before `#719`'s S1–S7 recapture, or letting `#719` re-record S5–S6 last) avoids paying to recapture `local/recording` twice. |
