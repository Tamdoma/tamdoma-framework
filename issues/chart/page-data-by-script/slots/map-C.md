# Opening Territory Map — Slot C

Baseline: framework `main` at `154753429c` vs Buffalo installed release `33ddfafc5`.

## 1. Release lag (`33ddfafc5..154753429c`)

- `#795`: partly fixed (`73812b9217` fixed `?form=` thank-you timing in `dev-build-astro/subroutines/analytics/gtm.md`; apply arm markdown and `gaawc` templates unchanged)
- `#796`: unchanged (`userprompt-controls.ts` `checkpointDecision` still matches `A/APPROVE`)
- `#797`: unchanged in outcome (`317f65d13f` replaced `geo_area` branch in `wireframe.ts` `resolveStem` with stamped `borrows`, still borrowing parent stem)
- `#804`: unchanged (`post-build-gate.md` still runs variant parity on `/` only; no per-template browser check)
- `#805`: unchanged (`check-extracted-entries.js` waiver and `finished-site-review.md` omission of `_component-notes.md` remain)
- `#806`: unchanged (`10fe585868` touched `shown` rules; `dev-build-astro/kit/contracts.md` still pairs typed props with `blocks[]`)
- `#807`: unchanged (`de7c528b51`/`049b40c24b` changed panels/graphs; `generate-status-pages.mjs` still skips existing files and seeds `STATUS_COPY`)
- `#808`: unchanged (`b9bafdbc2f` added pre-review sha256; `check-review-edit.ts` `recordLane` still scans target folder only and allows empty sections/H1 edits)
- `#809`: unchanged (0 commits on `verify-variant-parity.ts` and `tailwind-setup.md`)
- `#810`: unchanged (`73597517be` added `_headers` region; `build-verify.md` still forbids `--embed` and `write-policy.ts` `collectContributions` trusts caller flags)
- `#811`: unchanged (0 commits on `tailwind-integration.md` and `tailwind-setup.md`)
- `#812`: unchanged (`run-verification-gates.ts` `main` still prints "gates recorded" and exits 0 when `unrecordedGates` is empty)
- `#813`: unchanged (`composition-page-map-resolver.js` regex still misses `import X, { type Y } from '...astro'`)
- `#814`: unchanged (`5381299201`/`acf70bb8fb` updated walker; `markdown-leak-walker/index.js` `LEAK_PATTERNS` still omits blockquotes)
- `#815`: unchanged (`af9884592e` added splits; `data-extractor.ts` `stripHtmlComments`/`stripInlineMarkdown` still leave inline HTML tags)
- `#816`: unchanged (0 commits; `handoff-route.ts` still rejects `handoff.mode !== 'blueprint'`)
- `#817`: unchanged (`parallel.md` selected-page rewrite still skips composition recheck after copy edits)
- `#818`: unchanged (0 commits; `design-create-compositions/kit/contracts.md` still makes `content_source` and `dataSource` mutually exclusive)
- `#819`: unchanged (`write-review-copy/subroutines/lanes/website.md` and `parallel.md` still leave deleted facts in unit specs and business records)
- `#820`: unchanged (`admin-design-mini-blueprint/SKILL.md` emits `<filled-by-orchestrator>`; `mini-blueprint-plan.md` and hooks have no fill/guard)
- `#821`: unchanged (`content-extraction.md` still leaves block keys open while `dev-build-astro/kit/section-content.ts` `toBlock` reads only `{heading?, content, shape?}`)
- `#822`: unchanged (`38d6fe1131` skipped `<synthetic>`; `posttool-taskstop-skill.ts` `effortLevelOf` and `effort-evidence.ts` `hook-effort-mismatch` remain)
- `#823`: partly fixed (`e06ca7df17`/`2c5f008352` supersede edited writer records in `unit-outcomes.ts`; `approved-page-data.js` and `test-verify` still ignore stale `src/data`)
- `#824`: unchanged (`verify-content-specimen.js` still requires `comp-rich-text`, which `design-create-components` never writes)
- `#825`: unchanged (`write-policy.ts` `resolveOutput` still joins relative `--out-headers`/`--out-policy` onto `project`, doubling `setup.md`'s `[output_path]`)
- `#826`: unchanged (`10fe585868` updated `extract-template-family.ts`, but no phase/lane invokes it; `content-extraction.md` still dispatches `dev-extract-batch` and keeps `_approved/`)
- `#827`: unchanged (`594a0c43cb`/`4ec25061ab` ported `#793` reuse to `site-capture.ts`, but `route-verdicts/index.cjs` `sharedOutputsHash` still hashes all non-HTML dist files)
- `#828`: unchanged (`finished-site-review.md` still emits per-route findings and has no store for answered operator decisions)
- `#829`: unchanged (0 commits on `admin-design-mini-blueprint/SKILL.md` and `mini-blueprint-plan.md`; no review round cap or stop rule)
- `#830`: fixed (`053cbb7f3a` added `step-commit.ts` `renderHeldPrint` grouped summary and wired `userprompt-controls.ts` and `hook-state-tracking.ts`; verify on release >= `053cbb7f3a`)
- `#831`: fixed (`bfa99cc5bd` dropped directory walks in `verification-gates.ts` `gateInputs`, rejects directory `artifacts` via `GATE_ARTIFACT_NOT_FILE`, and declares explicit `artifacts` in `dev-build-astro/verification-gates.json`)
- `#832`: unchanged (`carry-wireframe-briefs.ts` still copies H1 into unit specs; `verify-h1-meta-content.js` still checks `META_H1_EMPTY`/`META_H1_DUPLICATE` only)
- `#833`: unchanged (`admin-add-business-records/SKILL.md` remains create-only, halting `BUSINESS_RECORD_EXISTS`)
- `#834`: unchanged (`368ce9cdd4` fixed orphan walk entry; `batch-lane.ts` / `recheck-completion.ts` still drop unrecorded DONE unit outcomes; low confidence on exact lock failure without Buffalo hook-state)

## 2. Systemic problems

1. **Agent work and stored copies where deterministic derivation belongs (`#795`, `#806`, `#807`, `#823`, `#826`, `#832`, `#834`)**: `dev-build-astro/scripts/extract-template-family.ts` (`parseSections`) exists but is unwired (`content-extraction.md` still invokes `dev-extract-batch`); `approved-page-data.js` caches `_approved/`; `generate-status-pages.mjs` freezes `STATUS_COPY`; `carry-wireframe-briefs.ts` duplicates H1s; `arch-create-analytics-config/subroutines/apply/execute-api-sequence.md` drives Google APIs via markdown instead of scripts.
2. **Write-once pipeline breaks on edits and client review (`#807`, `#808`, `#809`, `#817`, `#819`, `#823`, `#828`, `#832`, `#833`)**: `admin-add-business-records/SKILL.md` is create-only, `parallel.md` skips composition rebinding and data refresh on copy edits, `finished-site-review.md` has no operator-decision ledger, and `verify-variant-parity.ts` assumes an unmodified desktop mockup.
3. **Per-route / whole-build work where template-family scope belongs (`#804`, `#805`, `#826`, `#827`, `#828`, `#829`, `#831`)**: `route-verdicts/index.cjs` `sharedOutputsHash` hashes all non-HTML dist bytes (voiding 134 routes per CSS tweak); `finished-site-review.md` files per-route findings; `mini-blueprint-plan.md` loops full-site reviews uncapped; `post-build-gate.md` checks only `/` in browser instead of 1 page per template.
4. **Duplicated prose/code contracts that silently drift (`#795`, `#806`, `#810`, `#811`, `#815`, `#818`, `#821`, `#824`, `#825`)**: `dev-build-astro/kit/section-content.ts` `toBlock` disagrees with open agent block keys (`content-extraction.md`); `build-verify.md` contradicts `setup.md` on `--embed`; `write-policy.ts` `resolveOutput` disagrees with `setup.md` flags; `verify-content-specimen.js` demands `comp-rich-text` that `design-create-components` never writes; `tailwind-integration.md` teaches v3 `@layer utilities` under Tailwind v4; `design-create-compositions/kit/contracts.md` blocks combining `content_source` with `dataSource`.
5. **Silent success and split execution paths (`#810`, `#812`, `#813`, `#814`, `#816`, `#820`)**: `run-verification-gates.ts` exits 0 when zero gates match; `write-policy.ts` `collectContributions` exits 0 on omitted inputs; `handoff-route.ts` refuses non-`"blueprint"` handoffs (`gate-repairs.ts` skips all 347 findings); `admin-design-mini-blueprint/SKILL.md` emits `<filled-by-orchestrator>` with no dispatch guard.
6. **Heavy control-plane hooks and non-systemic past fixes (`#796`, `#822`, `#830`, `#833`, `#834`)**: `userprompt-controls.ts` `checkpointDecision` matches bare approval words; `posttool-taskstop-skill.ts` `effortLevelOf` blames finished forks for caller effort (`effort-evidence.ts` `hook-effort-mismatch`). Three seeds (`#830`, `#833`, `#834`) echo prior closed issues (`#699`, `#445`, `#522`).

## 3. Proposed charts (signpost 7a order)

1. **`page-data-by-script`** — Destination: site page data (template families, status pages, and H1/meta fields) is derived deterministically by script directly from canonical sources using one shared block schema, eliminating agent template extraction and `_approved/`.
   - Owns: `#826`, `#806`, `#821`, `#823`, `#807`.
   - Makes moot: `#823` (stale `src/data` disappears when derived before build/review); template-page scope of `#834` (no `dev-extract-batch` runs for template pages).
   - Dependencies: none (first lever). Porting `#806` walk diff waits on N3; coordinate whether `#806` stays a component helper or is absorbed into the single-authority schema.
   - Overlaps: none with open charts.
2. **`browser-review-template-loop`** — Destination: build verification opens at least one built page per template in a browser, site capture reuses unchanged rendered captures across shared-CSS edits, answered operator decisions persist across rounds, and repair loops auto-stop once only nits/decisions remain.
   - Owns: `#804`, `#827`, `#828`, `#829`.
   - Dependencies: benefits from `page-data-by-script` (fresh data before capture) and `mini-blueprint-unified-path` (`#816` repair routing).
   - Overlaps: **direct overlap with `chart/browser-gate-cost`** (`#793` `capture-review-reuse` in `site-capture.ts`/`route-verdicts` and its `site-review-rerecord` paid leaf). Do not re-chart `#793`; extend/replace its `sharedOutputsHash` reuse boundary here and merge any paid `finished-site-review` re-record.
3. **`templates-and-thin-states`** — Destination: `geo_area` pages have their own template stem instead of borrowing parent templates, thin collections obey one canonical rule across library/extractor/review, sections can pair writer framing with canonical route tiles, Tailwind v4 utilities/prose render as authored, and copy edits recheck composition bindings.
   - Owns: `#797`, `#805`, `#818`, `#811`, `#817`.
   - Dependencies: `page-data-by-script` (thin-state & hybrid binding in deterministic extractor); N3 for `#805` and `#811` walk ports.
   - Overlaps: **`chart/place-pages` & `chart/local-page-plan`** (`geo_area` `borrows` in `arch-create-ia/scripts/stamp-page-plan.ts`, `local-pages.md`, `wireframe.ts` `resolveStem`) and **`chart/writer-follows-spec`** (town pages written as full pages, not thin pointers).
4. **`one-home-facts-and-edits`** — Destination: SEO H1s and business facts each have one canonical home read downstream, operator decisions can update existing business records without leaving stale facts in unit specs, and `write-review-copy` blocks out-of-folder edits, H1 changes, and emptied sections.
   - Owns: `#832`, `#819`, `#833`, `#808`.
   - Dependencies: `page-data-by-script` (H1 pulled from `meta-mapping.md` at data derivation).
   - Overlaps: **`chart/wireframe-brief-control`** (business-backed claims and overrides into briefs) and **`chart/writer-follows-spec`** (`carry-wireframe-briefs.ts` and unit specs).
5. **`contracts-and-gates`** — Destination: every surviving build/verification gate enforces one executable contract with zero silent passes or false failures (CSP auto-discovers inputs and resolves output paths once, variant parity fits composed sites, dead specimen check removed, parser/matcher bugs fixed).
   - Owns: `#809`, `#810`, `#812`, `#813`, `#814`, `#815`, `#824`, `#825`.
   - Dependencies: `page-data-by-script` (confirms which extraction gates are deleted); N3 for `#809` and `#810` embed walk ports.
   - Overlaps: none with open charts.
6. **`mini-blueprint-unified-path`** — Destination: mini-blueprint phases execute through the shared blueprint handoff/repair/input machinery (`handoff-route.ts`, `gate-repairs.ts`) and dispatch refuses unresolved `<filled-by-orchestrator>` placeholders.
   - Owns: `#816`, `#820` (coordinates `#810` font inputs and `#829` stop budget on the unified path).
   - Dependencies: none (pairs cleanly with `browser-review-template-loop` and `contracts-and-gates`).
   - Overlaps: none with open charts.
7. **`hooks-and-batch-state`** — Destination: orchestration hooks keep only hard safety/spend guards—checkpoint word-match ceremony and false TaskStop `hook-effort-mismatch` lockouts are deleted, surviving batch lanes persist completed outcomes cleanly, and `#830`/`#831` are verified closed on `main`.
   - Owns: `#796`, `#822`, `#834` (verify-and-close only: `#830`, `#831`).
   - Dependencies: `page-data-by-script` (determines whether `dev-extract-batch` still exists).
   - Overlaps: none with open charts.
8. **`analytics-api-port`** — Destination: website analytics apply runs deterministic TypeScript scripts (no curl markdown) using `googtag` with live GTM publish and readback verification, ported from Buffalo's reference implementation, retaining JSON import as opt-out.
   - Owns: `#795`.
   - Dependencies: N1 (OAuth keys + live container grant).
   - Overlaps: none with open charts.

## 4. Open forks, practitioner questions, and pitfalls per chart

1. **`page-data-by-script`**:
   - Fork: Deterministic extraction scope — (a) template families + status pages by script, keep `dev-extract-batch` for CUSTOM pages only; (b) derive CUSTOM pages by script too and delete `dev-extract-batch` outright (low confidence whether CUSTOM slice rules in `contracts.md` are 100% deterministic without inspecting CUSTOM fixtures).
   - Fork: `#806` resolution — (a) port Buffalo's component filter verbatim (N3) now, then drop duplicate `blocks[]` on typed entries in the new schema; (b) stop writing duplicate `blocks[]` in `extract-template-family.ts` so both typed props and `blocks[]` cannot carry the same content unit.
   - Practitioner Q: Should `src/data/` be gitignored/ephemeral build output or regenerated deterministically in-place before `astro build` and `test-verify`?
   - Pitfall: Deleting `_approved/` without making `astro build`/preflight regenerate stale `src/data/` leaves `#823` open; tightening `section-content.ts` `toBlock` schema without migrating existing fixtures breaks recorded extraction tests.
2. **`browser-review-template-loop`**:
   - Fork: Capture reuse key (`#827`) — (a) key reuse on rendered `png_sha256` (re-capture cheaply in Playwright, skip LLM review when PNG hash matches prior passed capture); (b) key reuse on per-route CSS/HTML dependency graph.
   - Fork: Template-family review scope (`#804`, `#828`, `#829`) — (a) 1–2 representative routes per template + changed routes every round, full-site optional before launch; (b) full-site capture with PNG-hash reuse and class-grouped findings.
   - Practitioner Q: Where does the persistent operator-decision file live (`.spec/` workspace artifact vs beside `site-review.json`) so mini-blueprint and full-blueprint walks both read it?
   - Pitfall: PNG-hash reuse misses font/animation jitter unless motion-arming (`browser-gate-cost` `#776`) and deterministic screenshot wait are solid; over-aggressive round cap could hide a real regression introduced by a repair round.
3. **`templates-and-thin-states`**:
   - Fork: `geo_area` stem (`#797`) — (a) remove `borrows` stem override for `geo_area` so `wireframe.ts` `resolveStem` hits `BASE_STEMS.local['SERVICE-AREA']` (`service-area`), keeping `borrows` only for `reads`/competition evidence if needed; (b) introduce distinct `geo-area` vs `geo-service` stems (check `place-pages`/`local-page-plan` first).
   - Fork: Hybrid framing + canonical data (`#818`) — (a) allow `content_source` + `dataSource` together with explicit field ownership (heading/intro from writer, items from `dataSource`); (b) extend `propsSource` (`unit-spec-v1`) to carry writer-authored headings.
   - Pitfall: Changing `stamp-page-plan.ts` `borrows` or `wireframe.ts` `resolveStem` can collide with `chart/place-pages` and `ia-spine.test.ts` recorded fixtures; `#817` auto-rebinding after copy edits must not silently split templates back into 49 variants (`#805`).
4. **`one-home-facts-and-edits`**:
   - Fork: Business-record mutation (`#833`, `#819`) — (a) add an operator-decision update mode/skill for `/.spec/shared/business/facts/` (never `from-client/`) plus spec regeneration; (b) keep `admin-add-business-records` create-only and add a separate `admin-update-business-record` skill with explicit diff approval.
   - Practitioner Q: When `meta-mapping.md` H1 changes (`#832`), should writer pages drop `# H1` altogether or treat `# H1` as display-only while build reads `meta-mapping.md`?
   - Pitfall: Letting agents freely overwrite `business/` records invites silent fact drift; `check-review-edit.ts` (`#808`) must guard git-dirty paths outside `deliverable_dir`, not just scan inside it, or out-of-folder edits still slip past.
5. **`contracts-and-gates`**:
   - Fork: CSP input discovery (`#810`, `#825`) — (a) `write-policy.ts` auto-discovers canonical project inputs (`forms.yaml`, `analytics-config.yaml`, `_font-delivery.json`, embed notes) from `--project` and derives default outputs inside `--project`, removing caller flag drift; (b) keep explicit flags and fail when expected workspace files exist unpassed.
   - Fork: Zero-gate route (`#812`) — (a) fail/warn loudly when `--handoff` matches 0 gates unless the route explicitly declares `gates: none`; (b) refuse `--handoff` on non-gated routes.
   - Pitfall: Auto-discovering CSP inputs must still respect optional features (e.g. site with no embeds) without false failures; fixing `#815` HTML-tag stripping in `data-extractor.ts` must not strip intentional code/angle-bracket text.
6. **`mini-blueprint-unified-path`**:
   - Fork: Handoff mode unification (`#816`) — (a) give mini-blueprint phases real phase identities accepted by `handoff-route.ts` and `gate-repairs.ts` (one path); (b) add a `mini-blueprint` branch alongside `blueprint`. (Signpost 4a/7a favors (a).)
   - Fork: Placeholder filling (`#820`) — (a) resolve dynamic inputs structurally from prior phase manifests at dispatch time (delete `<filled-by-orchestrator>` convention); (b) keep placeholders and hard-fail in `PreToolUse`/handoff validator if any `<filled-by-orchestrator` token survives.
   - Pitfall: Unifying mini-blueprint handoffs with full blueprints can trigger full-blueprint prerequisite gates that a targeted mini-walk intentionally skipped—must distinguish declared phase scope from mode.
7. **`hooks-and-batch-state`**:
   - Fork: TaskStop effort check (`#822`) — (a) drop `hookEffortLevel` from `TaskStop` (`posttool-taskstop-skill.ts`) and rely solely on transcript evidence (`collectObserved`); (b) delete `hook-effort-mismatch` blocking entirely (log-only).
   - Fork: Checkpoint state transition (`#796`) — (a) keep checkpoint state file cleared by an explicit agent/script tool call after the agent reads operator approval; (b) remove hook-enforced checkpoint lock and keep checkpointing in orchestrator instructions only.
   - Pitfall: Removing `checkpointDecision` (`#796`) without giving the agent a clean way to clear the open checkpoint state would leave checkpoints permanently wedged; `#834` batch-lane lock diagnosis is low-confidence until Buffalo's hook-state log is inspected.
8. **`analytics-api-port`**:
   - Fork: Legacy `gaawc` fixtures (`#795`) — (a) migrate all `gtm-import` / `offer-import` fixtures and `serialize-gtm-import.js` to `googtag` in one leaf; (b) ship API apply on `googtag` first and migrate the declined JSON-import serializer in a follow-up leaf.
   - Pitfall: Live GTM/GA4 API schemas shift silently (`eventParameters` vs `eventSettingsTable`); readback proof must assert normalized live container state, not raw POST echo.

## 5. Removals

- **Agent template extraction (`dev-extract-batch` for template families)** (`#826`): `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` already implements deterministic Mode A extraction; once wired into `content-extraction.md`, template batch assignments (`compute-content-batch-assignments.md`) and 127 agent runs disappear (full deletion of `dev-extract-batch` depends on the CUSTOM-page fork).
- **`_approved/` snapshot layer (`.claude/skills/dev-build-astro/scripts/approved-page-data.js`)** (`#826`, `#823`): only 6 non-test references on `main`; exists solely because agent extraction was non-reproducible.
- **Checkpoint regex ceremony (`checkpointDecision` in `.claude/hooks/userprompt/userprompt-controls.ts` + A/B/C/D menu in `interaction-checkpoints.md`)** (`#796`): only 1 non-test file references `checkpointDecision`; locked for removal.
- **`verify-content-specimen.js` gate** (`#824`): only 4 non-test references (`post-build-gate.md`, `fidelity-gate.md`, `whole-skill-default.md`, plus `run-internal-gate-function-proof.ts`); `design-create-components` never writes `comp-rich-text`, so the gate fails every build.
- **`hook-effort-mismatch` TaskStop check (`posttool-taskstop-skill.ts` `effortLevelOf` -> `effort-evidence.ts`)** (`#822`): only 1 non-test file defines `hook-effort-mismatch`; reads caller effort instead of fork effort and blocks valid dispatches.
- **Static `STATUS_COPY` / never-refresh branch in `generate-status-pages.mjs`** (`#807`): unnecessary once status data derives directly from reviewed writer status pages.
- **Markdown API curl instructions (`execute-api-sequence.md`) and `gaawc` tag templates (`gtm-desired-state.json.j2`, `goal-to-gtm.md`)** (`#795`): replaced by ported deterministic scripts and `googtag`.
- **Keep (do NOT remove)**: `verify-variant-parity.ts` (`#809` locks porting the walk's 7 fixes as canonical after N3).

## 6. Foreseeable operator-only needs (beyond signposts `## Needs` N1–N3)

- **N4 — Combined paid re-record grant with `chart/browser-gate-cost`**: `browser-review-template-loop` (`#804`, `#827`–`#829`) modifies `finished-site-review.md`, which `browser-gate-cost`'s `site-review-rerecord` already queues for paid capture. Operator approval needed to batch into one paid capture rather than paying twice.
- **N5 — Close/verify confirmation for `#830` and `#831`**: both are fixed on `main` (`053cbb7f3a`, `bfa99cc5bd`) after Buffalo's `33ddfafc5`. Operator sign-off needed to close them as release-lag (or confirm any remaining symptom on `main`).
- **N6 — Spine re-record approval if `#797`/`#818`/`#832` touch model-facing prompts**: edits to `arch-create-ia`, `write-content`, or `design-create-compositions` prompts trigger paid `ia-spine` / `composition-spine` re-records unless changes stay purely in deterministic scripts.
- **N7 — Business-record mutation boundary (`#833`, `#819`)**: operator decision on whether skills may update `/.spec/shared/business/facts/` automatically under an operator decision (never `from-client/`) or require a per-edit human checkpoint.
