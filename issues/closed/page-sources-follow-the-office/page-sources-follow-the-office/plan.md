# Plan: page-sources-follow-the-office

Slot A, plan.synthesis, 2026-11-19. Base `2847ab445`. Source: Tamdoma/tamdoma-framework#710. No credential, grant or paid call: `env_names: []`, `akrogon status` prints no `Missing:` line, and every step runs local scripts.

## Read first

- `docs/reference-index.md` (IA spine line), `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 6 (recording layout, re-record trigger, restart boundary per case).
- `.claude/skills/arch-create-wireframe/kit/contracts.md` §Route Facts (73), §Source Tiers (166), §Local Area (198), §Briefs (206).
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts:61-77` (pages map), `assemble-wireframes.ts:50` (`PageView`), `:135-155` (`pageSection`), `:243-259` (view and `PageBrief` literal), `:101-103` (`staleEvidence`, whose text the halt must not use).
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts:116-147` (`resolve`, `checkSections`), `:187`, `:193` (the two callers).
- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts:84-85` (`hasRouteFacts`, `hasBrief` key on `office`).
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:77-85` (`PageBrief`), `:174-192` (`PAGE_BRIEF` strict shape), `:333-361` (`RouteView`, `joinRoute`).
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts:62-75` (what carry copies), `_shared/scripts/read-wireframes.ts:19` (prints the whole joined view).
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:348-350`, `:478-483` (a geo page's parent is its own office's landing).
- `.claude/hooks/tests/ia-spine.test.ts` stage 6 helpers (`handSet`, `writeCards`, `writeSidecars`, `replayFrom`) and the new `twoOfficeSet`, `pageBriefsOf`, `expectOwnSources`, `[wf-c13]`, `[wf-c14]`.
- `learnings/LESSONS.md:263` (re-measure every field whose computation changed). It applies to D9: regenerate by running the scripts in full, never by patching fields.

## Decisions

- **D1 `officeOf` in plan-units.** It is a closure beside `entryOf` and uses the locked body: `e.office ?? e.offices?.[0]?.office ?? (e.parent === undefined ? undefined : officeOf(entryOf(e.parent.route)))`. The pages map writes `...(office === undefined ? {} : { office })` from it, replacing the `entry.office` spread. National and e-commerce entries hold no `office`, `offices` or office parent, so their route facts stay byte-identical (confirmed at planning: `[wf-c8]` passed on the temporary implementation).
- **D2 `PageView` gains `route: string` and `office?: string`.** Both are copied from the page in the per-page loop (`assemble-wireframes.ts:243`). The halt message needs `route`.
- **D3 `pageSection` source as locked.** `client_fact` gives the sidecar ref with its `locations/<segment>/` prefix replaced by `locations/<page office>/`. `default` gives the sidecar ref. Any other tier gives `required[0]?.source ?? { kind: 'default', ref: section.id }`. The stem brief keeps `{kind: source_tier, ref: source_name}` unchanged.
- **D4 Stale-office halt (the 2026-11-19 correction).** Take a `client_fact` sidecar ref matching `^locations/[^/]+/` on a page whose view has no `office`. It throws `WireframeScriptError('EVIDENCE_STALE', …)` with its own message. The message names the sidecar file, the section id, the ref and the page route, and ends `rerun plan-units.ts`. It never goes through `staleEvidence`, whose "rerun pool-cards.ts and count-topics.ts" text does not fit. Every other `client_fact` ref keeps the sidecar ref. The throw sits inside the stem loop, before the write loop at `:271`, so nothing is written.
- **D5 `PageBrief.office?: string`.** It goes in `wireframe.ts` (type and `office: optional(text)` in `PAGE_BRIEF`, after `stem`). Assembly writes `...(page.office === undefined ? {} : { office: page.office })` after `stem`. The type, the strict shape and the assembly write land together, because the strict reader refuses an unknown key.
- **D6 Gate acceptance edits.** `checkSections` takes `brief: 'stem' | 'page'` from its two callers and passes it to `resolve` along with the section id (`null` for topic sources). Two edits follow:
  - A `default` ref resolves when `patterns.has(ref)`, or when the brief is a page brief and the ref equals its section's id.
  - A stem-brief `client_fact` ref holding `<office>` resolves once per distinct `office` of the stem's route-facts pages. Each check substitutes that office and names it in the detail (`… names no business record for office <office>`). With no office page it reports `SOURCE_UNRESOLVED` (`… names <office>, and no page of the stem has an office`). A page-brief ref holding `<office>` is not expanded and fails the existing record check.
- **D7 Open question 1 (does the joined view expose `office` to prep without a carry change?).** Yes. `joinRoute` returns `page_brief: PageBrief` whole, and `read-wireframes.ts` prints the whole view, so `view.page_brief.office` reaches every prep reader once D5 lands. `carry-wireframe-briefs.ts` copies only `stem`, `blocks`, `prohibited_topics` and `prohibited_sections`, and `sectionBriefs` drops `source`. Carried specs therefore change only for a page that newly gains a page brief. There is no carry change. Reading `office` is the follow-up leaves' work (#711, #719).
- **D8 Open question 2 (lock R3: what changes when existing projects rerun `plan-units.ts`).** The rerun rewrites only `route-facts.yaml`. `units/*.yaml`, `manifest.yaml` and `_batch-assignments.yaml` carry no office, so they stay byte-identical and no read-card unit is voided (confirmed at planning: the temporary `plan-units.ts` over Buffalo `run/` and `first/` gave `units/` byte-identical to the recordings, and the `route-facts.yaml` diffs were 13 and 12 added `office` lines, for the landing and the city pages; `check plan-units-unchanged: 0 …/implementation/check-plan-units-unchanged-1795060627983-2029723.log`). The next assembly prints `CHANGED` for every page brief whose `source` or `office` moved. A write-content unit is voided only where carried inputs change (the `[e2e-c2]` mechanism). By D7 that is only a page newly holding an office with no read, services, locks or disclosures, which then gains a page brief (lock R2, e.g. a read-less landing). The repo holds no live client project. Which outside projects hold such a page is unknown and stays an open limitation.
- **D9 Recorded output regeneration.** Buffalo `run/` and `first/` regenerate by running `plan-units.ts` and `assemble-wireframes.ts` over each recording's own inputs and model outputs (procedure in U5). National and e-commerce run through the same procedure and are expected to come out byte-identical (the temporary implementation passed `[wf-c8]` on the committed recordings). Nothing under `run/` or `first/` is edited by hand. Model outputs (cards, sidecars) are never rewritten.
- **D10 Stage 6 becomes formally stale and is not re-recorded here.** The README trigger applies (plan-units output and `kit/contracts.md` §Local Area are model-facing inputs). The re-record belongs to claims-need-a-record, which is blocked by this leaf (design, forks/recordings-and-split.md 1, C's dissent held).
- **D11 Hand set for criteria 1–3.** `twoOfficeSet()` is the Buffalo hand set for `ants` and `wasps` with these changes:
  - `/wasps/buffalo-ny` is replaced by the IA plan's `/wasps/niagara-falls-ny` (parent `/locations/niagara-falls-ny`), placed on the recorded Buffalo wasp read, because stage 5 evidence holds no Niagara read.
  - The IA plan's `/locations/niagara-falls-ny` landing is added with `reads: []` (facts-only).
  - Result: two offices share both the `service-location` and `location` stems, each city page has its own read, and "own read" means the route-facts read of that page.
- **D12 Criterion 2's "office child page".** Read as the city service page whose office comes from its parent landing (`/ants/buffalo-ny`, `/wasps/niagara-falls-ny`). The plan also holds the landings (via `offices[0]`), a geo page (own `office`), and home and service hubs (no office).

### Brief and design notes for review

- Brief criterion 4 names all three replays as regenerated. By D9 only Buffalo bytes are expected to move. National and e-commerce are rerun through the same procedure, and a zero diff is their evidence.
- Lock R1 (`offices[0]` on a multi-office landing) stays as locked (forks/office-source.md 2). The B and C dissent stands. No recorded or hand plan has a multi-office landing.
- D6's own-id `default` branch adds acceptance only for a page-brief section id outside the pattern library. Contracts §Section List Format (35) makes ids vocabulary ids, so on valid sets this branch accepts nothing new. It is kept because the lock names it.

## Interfaces

- `route-facts.yaml` `pages[].office?: string`, set by D1 on every local page the rule names.
- `PageBrief.office?: string`, equal to route-facts `office`, absent when route facts have none.
- Page brief `SectionEntry.source`, from D3, with the D4 halt.
- `GateResult.details` lines for D6 keep the existing `SOURCE_UNRESOLVED: <subject> <field>: <where>: <kind> <ref> <detail>` form.

## Units and waves

Implement config is `subagents`. There are two waves. The units share no live fixture, account or site. Wave 1 units only read the recorded fixtures.

### Wave 1

- **U1 plan-units office.** Owns `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` (D1). Prerequisites: none.
- **U2 page sources and brief office.** Owns `.claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts` and `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (D2–D5). Prerequisites: none for the code. Its proof `[wf-c14]` runs after wave 1 closes.
- **U3 gate acceptance.** Owns `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` (D6). Prerequisites: none.

### Wave 2

- **U4 contracts.** Owns `.claude/skills/arch-create-wireframe/kit/contracts.md`. Prerequisites: none, but it goes in wave 2 because waves hold at most three units. It covers four sections:
  - §Route Facts: `office` is set on every local page by the D1 rule, and the `# optional` comment is removed for local pages.
  - §Briefs: a new paragraph per the lock (page brief section `source` is derived from the page; consensus/rare/lock take the first required topic's source on that page, else `{kind: default, ref: <section id>}`; client_fact takes the sidecar ref with `locations/<segment>/` replaced by the page's office; default is unchanged). It adds the D4 halt and `office: <office>  # local pages` to the page brief YAML.
  - §Local Area: the sidecar writes `locations/<office>/geo-areas.md` literally, and the stem brief ref resolves once per office of the stem's pages.
  - §Source Tiers `default` row: "a pattern-library section id, or in a page brief the section's own id".
- **U5 regenerate recordings.** Owns `.claude/hooks/tests/fixtures/ia-spine/wireframes/{buffalo,national,ecommerce}/run/deliverables/architecture/evidence/<case>/route-facts.yaml`, `…/run/deliverables/architecture/wireframes/<case>/wireframes/`, and the same two paths under `wireframes/buffalo/first/`. Prerequisites: U1, U2, U3. The procedure runs once for each target, from the worktree root, in a fresh `mktemp -d` directory `T`:
  1. Copy the business folder to `T/business`: Buffalo uses `fixtures/ia-spine/buffalo/business` with `wireframes/buffalo/inputs/gbp-profiles.yaml` copied over `facts/gbp-profiles.yaml`; national and e-commerce use `fixtures/ia-spine/<case>/business`.
  2. Copy the target's `deliverables/` to `T/deliverables`.
  3. Run `bun .claude/skills/arch-create-wireframe/scripts/plan-units.ts --plan <scope> --ia fixtures/ia-spine/ia/<case>/run/ia.md --competition fixtures/ia-spine/reads/<case>/run --business T/business --deliverables T/deliverables --project <case> --specs T/specs`. The scope is `wireframes/buffalo/inputs/scope.yaml` for Buffalo `run/`, `inputs/scope-first.yaml` for Buffalo `first/`, and `fixtures/ia-spine/evidence/<case>/scope.yaml` for the others.
  4. Run `bun .claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts --evidence T/deliverables/architecture/evidence/<case> --wireframes T/deliverables/architecture/wireframes/<case> --business T/business`.
  5. Copy `route-facts.yaml` back, and replace the target's `wireframes/` directory with T's.

  Each target runs under `akrogon run-check --name regen-<case>-<round> -- sh -c '<steps>'`. Units, cards, counts, topic-map and sidecars are not copied back. `git --no-pager diff --stat` must then show only `route-facts.yaml` and `wireframes/**` paths, and the report lists the diff. The commit carries one `Test-Change:` trailer per changed path, or one per directory with its file count, citing brief criterion 4 and the regen logs. The steps go inline in the `sh -c` command, and any helper file is deleted after.

### Docs

`kit/contracts.md` is the only affected doc (U4). There is no other agent or human doc: the `pool-stems.md:63` and `section-skeleton.md:23` tier wording points at contracts, and write-content Step 5b is excluded (lock R4).

## Criteria, proofs and conditions

Every proof runs from the worktree root through `akrogon run-check`. Each size below is the time for a single run.

### C1: own read and own office

Lock: "each page's `local-area` source is its own office's `locations/<office>/geo-areas.md`, and pooled consensus/rare sources do not name another office's read".

- **Boundary:** the `assemble-wireframes.ts` CLI and its page brief files on the D11 hand set.
- **Before:** `/wasps` and `/wasps/niagara-falls-ny` name the ants read, and the Niagara city page names `locations/buffalo-ny/`.
- **After:** every brief names only its own read and office, both with the recorded `locations/buffalo-ny/` sidecar and with the `locations/<office>/` literal sidecar.
- **Failure it catches:** the #710 wrong-office sources.
- **Test:** `[wf-c14]` (`expectOwnSources` for the two sidecar forms, plus gate PASS).
- **Command:** `akrogon run-check --name c1-wf-c14 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-c14'`.
- **Size:** seconds.
- **Rerun trigger:** `plan-units.ts`, `assemble-wireframes.ts`, `wireframe.ts`, `verify-section-traceability.ts`, or the stage 6 helpers in the test change.
- **Red on base:** `check plan-red-wf-c14-final: 1 …/implementation/check-plan-red-wf-c14-final-1795060490152-1993776.log`, output: `error: /wasps service-intro: consensus buffalo-new-york-united-states--ant-exterminator#treatment cost (own read buffalo-new-york-united-states--wasp-exterminator)`.
- **Temporary implementation green:** `check plan-temp-green-final: 0 …-1795060491062-1994016.log`.

Conditions checked:

- **C1a. Each page's source comes from that page, not a stem member (D2/D3).** The view is rebuilt per loop iteration from `page`, and a violation would read the stem's first member.
  - Case: `expectOwnSources` on `/wasps/niagara-falls-ny`.
  - Red with temporary edit V1 (`office: members[0].office`): `check plan-red-v1-first-member-office-final: 1 …-1795060491473-1994544.log`, `error: /wasps/niagara-falls-ny local-area: client_fact locations/buffalo-ny/geo-areas.md (own office niagara-falls-ny)`.
- **C1b. Consensus is computed from the page's required topics, not copied (D3).**
  - Red with V2 (copy `section.source_name`): `check plan-red-v2-sidecar-consensus-final: 1 …-1795060491922-1994807.log`, the same `/wasps service-intro` error as on base.
- **C1c. Topic sources use the page's own read.** Traced reason it cannot break: `required` sources are built from `view.read` (`assemble-wireframes.ts:143`), which is unchanged by this leaf.

### C2: office join

- **Boundary:** the `plan-units.ts` CLI output `route-facts.yaml` and the assembled page briefs on the D11 hand plan.
- **Before:** landings and city pages have no `office`.
- **After:** `/`, `/ants` and `/wasps` have none. Both landings, Amherst and both city pages have their office. Every brief's `office` equals its route-facts `office`, and every office page has a brief.
- **Test:** `[wf-c13]`.
- **Command:** `akrogon run-check --name c2-wf-c13 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t 'wf-c13'`.
- **Size:** seconds.
- **Rerun trigger:** the same as C1.
- **Red on base:** `check plan-red-wf-c13-final: 1 …-1795060489718-1993612.log`. The output is a `toEqual` diff with `/ants/buffalo-ny`, `/locations/buffalo-ny`, `/locations/niagara-falls-ny` and `/wasps/niagara-falls-ny` received as `null`.

Conditions checked:

- **C2a. The parent fallback.** Red with V7a (parent fallback dropped): `check plan-red-v7a-no-parent-office: 1 …-1795060414019-1964170.log` (`- Expected - 2 + Received + 2`).
- **C2b. The landing `offices[0]` fallback.** Red with V7b: `check plan-red-v7b-no-landing-office: 1 …-1795060414386-1964411.log` (`-4 +4`).
- **C2c. Own office before parent.** Traced reason it cannot break: `ia-plan.ts:478-483` requires a geo page's parent to be its own office's landing, so on any accepted plan the precedence order cannot change the value.
- **C2d. The brief copies the office.** Red with V8 (brief omits `office`): `check plan-red-v8-brief-no-office: 1 …-1795060414850-1964730.log`, `error: /ants/buffalo-ny Expected: "buffalo-ny" Received: null`.

### C3: deliberate breaks

- **Boundary:** the assembly CLI exit and message, and the gate CLI `--json` details.
- **Test:** `[wf-c14]`, with the same command and size as C1.
- **Red on base:** the same failure as C1. On base it stops at the first expectation, so each break is shown on its own through the temporary implementation below.

Conditions checked:

- **C3a. Removing the office stops assembly, and the message names plan-units.ts (D4).**
  - Red with V10 (the locked fallback copies the sidecar ref): `check plan-red-v10-copy-fallback: 1 …-1795060416424-1965853.log`, `Expected: 1 Received: 0`.
- **C3b. The halt has its own message, not the helper text.**
  - Red with V9 (routed through `staleEvidence`): `check plan-red-v9-helper-text: 1 …-1795060415647-1965278.log`, "Expected to contain: plan-units.ts", received `… rerun pool-cards.ts and count-topics.ts`.
- **C3c. Other client_fact refs on office-less pages keep the sidecar ref.**
  - Red with V3 (halt on every office-less client_fact): `check plan-red-v3-halt-any-client-fact: 1 …-1795060398548-1957076.log`, `assemble other client_fact Expected: 0 Received: 1`.
- **C3d. No write before the halt.** Traced reason it cannot break: the throw is inside the stem loop, and all writes run after the loop (`assemble-wireframes.ts:269-274`).
- **C3e. An `<office>` stem ref on a stem with no office page fails the gate (D6).**
  - Red with V5 (empty office list passes): `check plan-red-v5-no-office-passes: 1 …-1795060399793-1958054.log`, gate `PASS`, `Expected: 1 Received: 0`.
- **C3f. `<office>` resolves for every office, not only the first.**
  - Red with V4 (`.slice(0, 1)`): `check plan-red-v4-first-office-only: 1 …-1795060399159-1957727.log`, no `SOURCE_UNRESOLVED: service-location source: … niagara-falls-ny` detail.
- **C3g. A page-brief default resolves only to a library id or its own section id.**
  - Red with V6 (any page default accepted): `check plan-red-v6-any-default: 1 …-1795060400472-1958437.log`, gate `PASS`, `Expected: 1 Received: 0`.

### C4: recorded replays and suite

- **Boundary:** the ia-spine suite.
  - `replayFrom` reruns `plan-units.ts`, pool and assembly on each recording's inputs and model outputs, and compares `route-facts.yaml`, `units/` and `wireframes/` by value with `run/` (`[wf-c1]`, `[wf-c3-recorded]`, `[wf-c5a]`, `[wf-c5b]`, `[wf-c6a]`, `[wf-c8]`).
  - `[wf-c4a-recorded]` reassembles over `first/`.
  - `[e2e-c2]` and `[e2e-c3]` seed from `first/` and `run/`. `[e2e-c2]`'s `CHANGED == carried-diff` assertion fails on any byte-stale `first/` brief.
- **Before (temporary implementation, committed recordings):** those 8 tests fail at the recorded `route-facts.yaml` comparison (`ia-spine.test.ts:4062`) or its `[e2e]` seeds (`check plan-temp-stage6: 1 …-1795060432992-1972205.log`). `[wf-c8]`, `[e2e-c4]` and every hand test pass.
- **After U5:** all pass.
- **Failure it catches:** a stale or hand-edited recording.
- **Command:** `akrogon run-check --name c4-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`.
- **Size:** minutes.
- **Rerun trigger:**
  - any U1–U5 path;
  - a recording input under `fixtures/ia-spine/{buffalo,national,ecommerce,evidence,ia,reads,wireframes}`;
  - a rebase onto #713 or #714, which also edit `pageSection`.
- **Model-facing inputs:** U1 output and contracts §Local Area. Recording: the stage 6 sessions under `wireframes/<case>/session/`, formally stale per D10. Consumers that replay it: the tests above.
- **"Regenerated, never hand-edited" evidence:** the U5 `regen-*` logs and the replay's by-value equality, which reruns the same scripts.

Restart boundary: one regeneration target, and the suite.

## Out of scope

O2, O3, R4 follow-ups, `area` (#709), child links (#711), write-content Step 5b and the allocator (#719), and the one-office sidecar `resolution_brief` (#713, CHART.md Off route).

## Planning record

- Tests written: `[wf-c13]` and `[wf-c14]`, plus helpers `twoOfficeSet`, `pageBriefsOf`, `expectOwnSources` and `WfPageBrief.office`, added to `.claude/hooks/tests/ia-spine.test.ts`. No existing expectation changed.
- `bun run hooks:typecheck`: `check plan-typecheck-2: 0 …-1795060481340-1989595.log`.
- The temporary implementation used for the condition reds was discarded before the test commit (`git checkout -- .claude/skills`). The branch holds the test commit only: `3b630caaf test(wireframe): page sources and briefs follow the page's own office`.

## Implementation notes (2026-11-19)

- Refresh onto `origin/main` moved the base `2847ab445` → `682e96b9e` (page-plan-carries-identity landed). `plan-units.ts` now reads the stamped page plan (`readStampedPlan`, `entry.type`) and takes no `--ia`. This refines D1 (the `officeOf` closure uses `StampedEntry`, same body) and U5 step 3: the regeneration command drops `--ia …/ia.md`. No locked decision changes. Planned tests stay red on the rebased head with the same failures (`check rebased-red-wf-c13-14: 1`).
- 2026-11-19 check.repair F1. The stale-office halt covers any `client_fact` ref starting with `locations/`, as required by brief criterion 3 and the #710 design correction. Replacing the office segment follows D3.
