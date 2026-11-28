# Territory Map (Slot B): satellite-content-lane (#876–#880)

Checked against current `main` (`bc8ea67550`). All five intake reports were verified directly against framework source rather than consumer copies.

---

## Surfaces

### #876 — `editorial-direction.json` `required_facts` vs page `proper_noun_allowlist`

**Cause on `main`: CONFIRMED.**

| Surface (`file:function` / `file:line`) | What it does on `main` |
|---|---|
| `.claude/skills/write-satellite-content/scripts/editorial-direction.ts:DIRECTION_SCHEMA` (`:16-35`), `parseDirection` (`:40-42`) | Validates `required_facts` only as `type: 'array', items: { type: 'string' }`. No proper-noun check. |
| `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts:loadSiteDirection` (`:39-60`), `main` (`:62-105`) | Checks schema, sitemap `page_kind` coverage in `section_intents`, and cross-site normalized `section_intents` collisions. Never reads `required_facts`, `providers.json`, `persona.json`, or `unknownProperNoun`. |
| `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:siteInputs` (`:232-284`, esp. `:256-260`) | For `geography === null` (non-review sites), builds `allowlist` from `[dossier.client.name, targetCity, authorName?]` only; for review sites, calls `buildReviewProperNounAllowlist(geography, persona, suppliedFacts)`. |
| `.claude/skills/write-satellite-content/scripts/page-brief.ts:pageBrief` (`:58-140`, esp. `:96-102, :118-124`) | Computes `proper_noun_allowlist` via `buildPageProperNounAllowlist(inputs.allowlist, fields.title, sitemapPage ?? {}, topicPublishers, { dilutors, citations, regions })` and copies `inputs.direction.required_facts` verbatim into every non-`dilutor_choice` brief. |
| `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:buildReviewProperNounAllowlist` (`:1378-1402`), `extractPageSubjectEntities` (`:1404-1416`), `buildPageProperNounAllowlist` (`:1423-1450`), `unknownProperNoun` (`:1457-1473`) | Shared allowlist builder and noun scan. `PROPER_NOUN_RUN` (`:1336`) flags any 2+ consecutive capitalized tokens not erased by the allowlist. Explains why site-2's `"North Fulton"` / `"North Atlanta"` passed only on 2 of 49 pages (`home`, `editorial-policy`): those two pages carried the names in their sitemap titles or dilutors, whereas the other 47 did not. |
| `.claude/skills/write-satellite-content/scripts/assemble-page.ts:assemble` (`:325-331, :378-384`) | Rebuilds `properNounAllowlist` with `buildPageProperNounAllowlist` and emits `ASSEMBLY_FINDING paragraphs <slug> paragraph-N unknown_proper_noun: <noun>`. Does not read `editorial-direction.json`. |
| `.claude/skills/write-satellite-content/scripts/verify-network.ts:loadSite` (`:406-408`), `checkPage` (`:635, :743-748`), `repairBrief` (`:2451-2458`) | Rebuilds the exact same `site.allowlist` and `pageAllowlist` and emits `unknown_proper_noun`. |
| `.claude/skills/write-satellite-content/scripts/home-display.ts:loadDisplayCheckCtx` (`:46-85`, esp. `:60-62, :78-82`) | Third copy of the exact `geography === null ? [client, city, author] : buildReviewProperNounAllowlist(...)` site-allowlist ternary. |
| `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts:siteRegionNames` (`:119-123`) | Returns `[siteRegion(site, config.geography.region), ...(config.geography.service_area ?? [])]` — the network/site region names allowlisted on every page of a site. |
| `.claude/skills/write-satellite-content/subroutines/phases/prep.md` (`### Editorial direction`) | Instructs prep to write `required_facts` without noting that proper nouns inside them must belong to the site's grounded allowlist. |

**Related closed fixes checked:**
- **#559** (`issues/closed/claim-gate-scope/page-noun-builder/brief.md`): Unified allowlist construction into `buildPageProperNounAllowlist` and added page dilutor title runs, citation publishers for page dilutors, and `siteRegionNames`. Deliberately grounded the allowlist in verified upstream records only; did not add `required_facts` or check `editorial-direction.json` at prep.
- **#319** (`issues/chart/satellite-name-checks/CHART.md`): Added `sourcedProperNouns(geography)` (`content-weaver-contract.ts:1363-1376`) for provider fact claims and `ranking.label`. Same grounded-source principle; does not cover LLM-authored `editorial-direction.json`.

---

### #877 — `content-verify` agent rewrote script's `DONE` log to `PARTIAL` with residue -> `GATE_LOG_HALTED`

**Cause on `main`: CONFIRMED.**

| Surface (`file:function` / `file:line`) | What it does on `main` |
|---|---|
| `.claude/skills/write-satellite-content/scripts/verify-network.ts:main` (`:2695-2701, :2932-2988`) | When floor findings exist (`buckets.size > 0`) and `copy-verdict.json` is absent (`copyVerdict === null`), intentionally does NOT halt (`:2695` gates `COPY_VERDICT_MISSING` on `buckets.size === 0`); writes `findings.json`, emits `repairs.json` via `gateRepairsMain(['emit', ...])`, and hand-writes YAML frontmatter (`result: DONE`, `coverage: complete`) directly to `handoff.outputs.log_path` (`:2946-2975`, bypassing `writeLogFacts`). On `verdict === 'halt'`, deletes `findings.json` and `repairs.json` (`:2977-2980`) and writes `result: FAILED` (`:2955`) with no `halt:` key. |
| `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (`### 1. Collect`, `### 4. Rerun`) | Never tells the session agent that `verify-network.ts` owns the execution log (unlike `rendered-review-verify.md` which explicitly states "so the worker writes no second log") and never states that an exit-0 floor-repair run without `copy-verdict.json` is `DONE` / `complete`. Meanwhile `context-build.ts:420` injects `## Log facts` (`renderLogFactsContract()`), inviting the agent to record unexecuted steps as `coverage: { residue: [...] }`. |
| `.claude/hooks/pretool/pretool-skill.ts` (`:497-511`) & `.claude/hooks/validation/validate-orchestrator-work.ts:decideSkillOutputPath` (`:258-273`), `validateWritePath` (`:371-403`) | Grants the forked `write-satellite-content` worker Write/Edit access to `handoff.outputs.log_path` (canonical log path + live declared-output window). Nothing prevents the agent from overwriting the script's outcome frontmatter. |
| `.claude/hooks/infrastructure/log-facts.ts:parseCoverageFact` (`:117-133`), `parseLogFacts` (`:383-427`), `readLogFacts` (`:429-431`), `writeLogFacts` (`:502-508`) | Single shared parser/writer for log frontmatter. Unquoted `: ` in a YAML residue list item turns it into a mapping, throwing `UnresolvedLogFacts('coverage', 'coverage residue must name each obligation as a non-empty list of strings')`. All other script-backed gates (`verify-rendered-review.ts:847,1366`, `prepare-rendered-review.ts:451,943`, deploy/domain scripts) call `writeLogFacts`; `verify-network.ts` still hand-rolls YAML. |
| `.claude/hooks/posttool/skill-completion.ts:completeDispatchResult` (`:367-416, :505`) | Reads `handoff.outputs.log_path` via `readLogFacts`. Blocks with `LOG_FACTS_UNRESOLVED` on malformed YAML or `LOG_RESIDUE` on `coverage.kind === 'residue'`, recording `failure_evidence` on the dispatch record in `.hook-state.json` (which then also blocks `advance-phase.ts:checkGateRule`, `:836-842`). |
| `.claude/skills/_shared/scripts/batch-lane.ts:repair` (`:458-468`) | Reads raw bytes of `gateHandoff.outputs.log_path`, runs `matchHaltSignal(gateLog)` (`:464`) and `parseLogFacts(gateLog, null)` (`:465`), and fails `GATE_LOG_HALTED:<logField>` whenever `outcome === 'FAILED'` or `coverage.kind === 'residue'`. |
| `.claude/skills/_shared/scripts/gate-repairs.ts:emitRepairs` (`:382-515`) & `.claude/skills/_shared/scripts/repairs-envelope.ts:parseRepairsEnvelope` (`:58-114`) | Owns the bound `repairs.json` receipt (`gate_handoff_id`, `repairs[]`). `advance-phase.ts:boundGateRepairs` (`:382-409`) and `batch-lane.ts:repair` (`:444-457`) already verify `gate_handoff_id` and receipt-dir binding. |

**Related closed fixes & open-leaf overlaps checked:**
- **#392** (`issues/closed/review-halt-repairs/gate-repair-verdict/brief.md`, `ee878f3e77`): Removed prompt-mandated `HALT: VALIDATION_FAIL` on failing review gates in `test-audit-design-impeccable`. Did not stop an agent from rewriting a script-written `DONE` log in `content-verify`.
- **#680** (`e3d37254ca`, `skill-completion.ts:399-406`): Excuses operator-accepted-and-current `LOG_RESIDUE` at `skill-completion.ts` recheck. Does not alter `batch-lane.ts:466`, and a healthy repair-routing verify run should never become a residue requiring operator acceptance.
- **Open leaves touching `batch-lane.ts`**: `issues/open/one-home-copies/h1-from-seo-plan/` adds one entry to `SITE_ANNOTATION_INPUT_KEYS` (`:492-499`); `issues/open/one-home-copies/specs-hold-no-copies/` touches `reconcile --add` (`:673+`). Both are disjoint from `repair` lines `:458-468`.

---

### #878 — Cross-site sentence-repeat floor counts bare client business name in table cell / bullet lead-in

**Cause on `main`: CONFIRMED — with two deeper mechanisms found in the shared `network-text` library.**

| Surface (`file:function` / `file:line`) | What it does on `main` |
|---|---|
| `.claude/skills/_shared/libraries/network-text/index.ts:bodyTextUnits` (`:364-439`, esp. `:407-415, :427-436`) | Tokenizes Markdown via `markdown-it` + `sentence-splitter`. Every `<td>`/`<th>` cell emits `{ text: cell.trim(), olOrd: -1, liOrd: -1, kind: 'cell' }` into `complete`. Every bullet item paragraph runs `sentenceTexts(completeProse(token))` so `- **SafiraMD Medical Aesthetics and Wellness Center.** ...` splits into a standalone sentence `{ text: 'SafiraMD Medical Aesthetics and Wellness Center.', kind: 'sentence' }`. |
| `.claude/skills/_shared/libraries/network-text/index.ts:collectSite` (`:704-943`, esp. `:753-761, :830-840, :933-940`) | **Three compounding bugs**: (1) For `kind === 'cell'`, line `:837` forces `exempt: unit.kind !== 'cell' && (...)` -> always `false`; `role` is `'prose'`, so any business name with >= `WORD_FLOOR` (`4`, `:626`) words (`"SafiraMD Medical Aesthetics and Wellness Center"` = 6 words) passes the floor (`:1098-1099`). (2) `isDossierRow` (`:511-517`) only runs when `row.kind === 'topn_list'` and inside the single ranked `<ol>`; comparison tables, bullet lead-ins, and non-`topn_list` pages get `dataRows = null` (`:830`). (3) Plan-owned `sitemap.json` `providers`/`provider_name` (`:755-760`) and `link-plan.json` `client_link.anchor_text` (`:936-940`) are pushed as `role: 'label', owner: 'plan', exempt: false`; `repeatGroups` (`:1097-1136`) pairs writer entries with plan labels (`pairQualifies` returns `true`), so **even a single site** placing the client's bare name in a cell or bullet lead-in collides with another site's plan-owned branded anchor! |
| `.claude/skills/_shared/libraries/network-text/index.ts:dossierRowForms` (`:472-479`), `rankedDataRows` (`:485-506`), `isDossierRow` (`:511-517`) | Exempts bare provider name, `name + city`, and `name + "based in" + city` strictly inside a `topn_list`'s ranked `<ol>`. |
| `.claude/skills/_shared/libraries/network-text/gate.ts:gateNetworkText` (`:105-190`) | Calls the exact same `collectNetworkText` + `repeatGroups` for `renderSites`, `prepareRenderedReview`, `check-site-design.ts --network`, and `design-prep` — so the bug also affects the build/render/design text gates, not just `content-verify`. |
| `.claude/skills/write-satellite-content/scripts/verify-network.ts:networkTextFindings` (`:1503-1549`) | Consumes `repeatGroups(compared)` and emits `cross_site_sentence_repeat` for any non-heading/non-meta/non-chrome/non-display content carrier (`:1544-1547`). |
| `.claude/skills/write-satellite-content/scripts/verify-network.ts:collectPageCopy` (`:1350-1408`) | Computes `dataRows = rankedDataRows(...)` (`:1394`) and `sentences` filtered by `isDossierRow` (`:1404-1406`) into `CollectedPage.sentences` — **dead code**: nothing in `verify-network.ts` ever reads `.sentences` (`collectCopyEvidence` `:1474-1487` never serializes it). |
| `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` (`## Exempt matches`) | Lists supplied facts, quotations, bound passages, headings/section roots, and states `"A sentence is never exempt only because it names a topic term or provider."` Has no rule distinguishing a bare business name standing alone (cell/label) from an authored sentence naming a provider. |

**Related closed fixes checked:**
- **#561** (`issues/chart/dossier-row-repeat/CHART.md`): Added `rankedDataRows` / `isDossierRow` for ranked `<ol>` items on `topn_list` pages; explicitly deferred `"Comparison tables (C P2, no report)"` to Off route. #878 is that exact recurrence on table cells and bullet lead-ins (and on non-review / non-`topn_list` pages).
- **#428** (`issues/closed/local-verify-parsers/prose-sentence-split/brief.md`): Moved sentence splitting to `markdown-it` + `sentence-splitter`, fixing list markers, decimals, and bare domains while pinning that short real sentences (`"Write the answers down."`) and post-emphasis sentences (`"**Bring the list.** Write the answers down."`) remain checked. Did not exempt bare entity names.

---

### #879 — `write-satellite-batch` injected context omits `anchor_judgments` entry fields

**Cause on `main`: CONFIRMED — and drift already exists in sibling evidence-draft fields.**

| Surface (`file:function` / `file:line`) | What it does on `main` |
|---|---|
| `.claude/skills/write-satellite-content/data/page-evidence.schema.json` (`:7-190`) | Single executable contract compiled by `assemble-page.ts:validateEvidenceSchema` (`:83-85, :695-697`). Defines `$defs.anchor_judgment` (`anchor_text`, `target_url`, `verdict: "YES"|"NO"`, `rationale`), `$defs.claim_binding`, `$defs.topic_binding`, `$defs.applied_idea`, `$defs.refusal` (all with `additionalProperties: false`). |
| `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:AnchorJudgment` (`:1482-1489`), `validateAnchorJudgments` (`:1555-1584`) | TypeScript contract matching the schema. |
| `.claude/skills/write-satellite-batch/SKILL.md` (`## Work`, lines `:68-102`) | Line `:68` forbids reading any file outside `work.items`. Line `:74` hand-lists `claim_bindings` fields in full but writes only `"one anchor judgment for every link the final body will carry"` with no entry shape, names `applied_ideas` with no entry shape (`{cycle_id, idea_id}`), and mentions `refusals` with no fields. Lines `:76-85` require two 562-char inline `bun -e` hashing commands per unit (provoking workers to write ad-hoc `hash.sh`/`finish.sh` helpers). |
| `.claude/skills/write-satellite-content/kit/quickref.md` (`## Batch lane and zero-API loop`, `## Writing brief`, `## Anchor judgments`) | Names `anchor_judgments` and `anchor_judgments_body_sha256` without entry fields; hand-copies `topic_bindings` (`{fact_id, passage}`). |
| `.claude/skills/write-satellite-content/subroutines/shared/repair-page-procedure.md` (`## Evidence, judgments, assembly`, `## Refusals`) | Injected only for page-repair batches (`context-build.ts:361-364`). Mentions `verdict` (`YES`/`NO`) and `rationale` without `anchor_text`/`target_url`; its `## Refusals` field list **already drifted** (lists 7 of 8 required fields, omitting `page_slug`, which fails `EVIDENCE_SCHEMA_INVALID`). |
| `.claude/skills/write-satellite-content/scripts/finding-records.ts:FINDING_RECORDS.generation_missing` (`:35`) | Stale text still mentions `session_id, tool_use_id` after `#519` made them optional. |
| `.claude/skills/_shared/scripts/context-build.ts:buildContext` (`:237-431`) | Already injects contract-derived sections from executable sources (`SITE_PACKAGE_RULES` at `:392`, `renderLogFactsContract()` at `:420`) and batch-conditional shared docs (`repair-page-procedure` at `:361-364`, `citation-rule` at `:379-390`). Does not inject the evidence-draft contract for `write-satellite-batch`. |

**Related closed fixes checked:**
- **#519** (`issues/closed/satellite-walk-unblock/evidence-provenance/optional-evidence-ids/brief.md`): Made `session_id`/`tool_use_id` optional in `page-evidence.schema.json` and removed prompts asking for them. Did not supply `anchor_judgments` fields.
- **#634** (`6408376809`, `finalize-network.ts`, `write-satellite-batch/SKILL.md:92`) & **#800** (`unit-outcomes.ts` `domainCheck` + `page-evidence.ts`): Catch post-assembly unstamped evidence rewrites (like b24's helper stripping `generation`) at unit completion and finalize preflight. Do not fix the missing `anchor_judgments` shape or the `bun -e` helper chore.

---

### #880 — Parallel `write-satellite-batch` forks share parent session scratchpad

**Cause on `main`: PARTIALLY REFUTED / SHARPENED.**
The reporter grepped only skill markdown and assumed no scratchpad isolation exists. In fact, **Write/Edit fork scratch isolation ALREADY exists on `main`**, and Claude Code passes `scratchpad_dir` + `agent_id` in hook stdin JSON — **the live gap is `Bash` + zero upfront announcement of `<scratchpad_dir>/<agent_id>/` + the `write-satellite-batch` inline `bun -e` chore.**

| Surface (`file:function` / `file:line`) | What it does on `main` |
|---|---|
| Claude Code `context: fork` + hook stdin payload (verified in `.claude/hooks/tests/fixtures/window-caller-identity/main-interactive.json:5`, `worker-interactive.json:5,8`, `worker-edit.json:5,8`) | Every parallel forked subagent receives the **same** parent `scratchpad_dir` (`/tmp/claude-1000/<project>/<session_id>/scratchpad`) plus its own unique `agent_id`. Claude Code does not create per-fork scratchpad roots. |
| `.claude/hooks/validation/validate-fork-scratch.ts:validateForkScratch` (`:50-73`) & `.claude/hooks/index.ts:preWriteValidation` (`:143-150, :322-327`) | Landed for `#51` (`30eb2e894c`). Blocks any fork `Write`/`Edit` inside `scratchpad_dir` outside `<scratchpad_dir>/<agent_id>/`, returning `ownDir=<scratchpad_dir>/<agent_id>`. **Explicitly does not cover `Bash`** (`validate-fork-scratch.ts:4-5`, `fork-scratch.test.ts:14-16`). |
| `.claude/hooks/pretool/pretool-bash-lease.ts:main` (`:13-42`) & `.claude/settings.json` (`:139-147`) | The ONLY PreToolUse hook on `Bash`. Refreshes session lease and blocks only `(select-mockup\|approve-checkpoint).ts`. **Allows any fork Bash write or `rm -rf` anywhere in `scratchpad_dir` (and parent's `scratchpad/batch.ts`).** |
| `.claude/hooks/posttool/subagentstart-lifecycle.ts:handleSubagentStart` (`:17-30`), `main` (`:32-43`) & `.claude/settings.json` (`:233-243`) | Fires on every `SubagentStart` across all forked skills (including all 11 batch skills and all `meta-batch-slot-1..11` slots). Currently observational only; does not emit `hookSpecificOutput.additionalContext` telling the subagent its private `<scratchpad_dir>/<agent_id>/` directory. |
| `.claude/hooks/pretool/pretool-read.ts:scopeAllows` (`:156-182`, esp. `:165-174`) | Allows forked workers to `Read`/`Grep`/`Glob` inside `repoRoot`, `rootSpecDir`, `<dirname(transcript_path)>/<session_id>/`, and `sessionFolder` (parent of `scratchpad_dir`), and **refuses** any other `/tmp/...` directory. This constrains where per-fork scratch space can live: it MUST stay under `<scratchpad_dir>/<agent_id>/` (not an arbitrary `/tmp/batch-*` dir) for `Read` to work. |
| `.claude/skills/meta-batch-slot-1/SKILL.md`, `.claude/skills/_shared/scripts/make-batch-slots.sh`, `inject-context.ts`, `context-build.ts`, `batch-lane.ts`, `batch-size-fit.ts` | None of the shared batch dispatch layers know `agent_id` or `scratchpad_dir` (because `!` expansion runs before subagent spawn). None mention scratchpad hygiene. |
| `.claude/skills/write-satellite-batch/SKILL.md` (`## Work`, `:76-85, :102`) | Line `:102` says `"Bash is only for assemble-page.ts and hashing"`, but lines `:76-85` require two 562-char `bun -e` inline commands per unit, driving workers to author `hash.sh`/`finish.sh` via Bash in the scratchpad root. Also note contributing event b19 (`sed` over `site-5/04-content/bodies/*`): another unguarded Bash mutation outside owned unit paths. |

**Related closed fixes checked:**
- **#51** (`30eb2e894c`, `issues/closed/batch-and-bash-lane/chart/CHART.md`): Landed `validate-fork-scratch.ts` for `Write`/`Edit` only; explicitly deferred Bash writes (`fork-scratch.test.ts:14-16`).
- **#434** (`issues/chart/satellite-design-lane/CHART.md:23`, `issues/chart/satellite-content-output/INTAKE.md:344`): Exact same failure on parallel `design-satellite-homepage` forks (orchestrator's scratchpad vanished). Parked as "recorded only" because no deleting command was captured and Bash was the stated gap. #880 provides the second live multi-skill recurrence, justifying fixing the Bash gap once for every fork (Signposts 1a "re-decide an earlier rejection on new evidence" + 4a).
- **#800** (`issues/closed/satellite-state-truth/unit-complete/unit-complete-by-own-content/brief.md`): Hardened `unit-outcomes.ts` `domainCheck` + `page-evidence.ts` so corrupted sibling evidence stays `pending` instead of recording `complete`. Mitigates b19-style corruption detection on evidence, does not isolate scratchpad or guard Bash.

---

## Split

**Five independent outcomes (five small leaves), zero hard cross-leaf dependencies.**

| Leaf | Reports covered | Owning layer | Why independent / shared |
|---|---|---|---|
| **1. `prep-required-facts-allowlist`** | **#876** | `write-satellite-content` prep gate + shared site allowlist helper | Self-contained in `write-satellite-content/scripts/` (`content-weaver-contract.ts`, `check-editorial-direction.ts`, `prepare-briefs.ts`, `verify-network.ts:loadSite`, `home-display.ts`) + `prep.md`. |
| **2. `script-owned-log-outcomes`** | **#877** | Shared log-facts / completion / batch-lane repair layer + `verify-network.ts` | Shared invariant (Signposts 4a + 5a) in `.claude/hooks/infrastructure/log-facts.ts`, `.claude/hooks/index.ts` (or `validate-orchestrator-work.ts`), `batch-lane.ts:repair`, `verify-network.ts:main` log write, `verify.md`. Independent of #876/#878/#879/#880. |
| **3. `bare-business-name-not-repeat`** | **#878** | Shared `_shared/libraries/network-text/index.ts` + `cross-site-copy-rule.md` | Fixes `content-verify` AND `network-text/gate.ts` (build/render/design text gates) once at the shared library (Signpost 4a). Also deletes dead `CollectedPage.sentences` in `verify-network.ts:1394,1404-1406`. |
| **4. `satellite-batch-evidence-contract`** | **#879** (and removes the #880 `hash.sh` trigger chore in `write-satellite-batch`) | `context-build.ts` + `write-satellite-content/scripts/assemble-page.ts` + `write-satellite-batch/SKILL.md` / `kit/quickref.md` / `repair-page-procedure.md` | Injects writer-facing evidence contract directly from `page-evidence.schema.json` (Signpost 1a), deletes duplicated/drifted prose copies, and replaces the 562-char `bun -e` hash command in `write-satellite-batch/SKILL.md` with an `assemble-page.ts` CLI submode (Signpost 3a). |
| **5. `fork-scratch-bash-isolation`** | **#880** (also resolves deferred **#434**) | Shared hook layer (`validate-fork-scratch.ts`, `pretool-bash-lease.ts`, `subagentstart-lifecycle.ts`) | Protects **every** forked skill (`write-satellite-batch`, `design-satellite-homepage`, all 11 batch skills, all `meta-batch-slot-*`) at one shared layer (Signpost 4a) with zero per-skill duplication. |

**Coordination notes (not dependencies):**
- Leaves 1, 2, and 3 touch completely disjoint regions of `verify-network.ts` (`:406-408`, `:2946-2975`, `:1394-1406`).
- Leaf 2 touches `batch-lane.ts:458-468`, disjoint from active open leaves `issues/open/one-home-copies/h1-from-seo-plan/` (`:492-499`) and `specs-hold-no-copies/` (`reconcile`, `:673+`).
- No ordering dependency exists among the five leaves; all five can execute in parallel.

---

## Forks

### Fork 1 (#876): How should `required_facts` reconcile with `proper_noun_allowlist`?

- **Option 1A — Refuse unlandable proper nouns in `required_facts` at prep (`check-editorial-direction.ts` and `prepare-briefs.ts`) against the site-wide floor allowlist (`buildSiteProperNounAllowlist` ∪ `siteRegionNames`), plus one-line guidance in `prep.md`.**
  - *What it breaks/invites later:* Requires `check-editorial-direction.ts` to read `00-network/providers.json` and `<site>/01-persona/persona.json` (both already live on disk before `content-prep`, at paths derived from `<network_root>` — no CLI arg change needed). Existing `direction-gate.test.ts` cases that omit `providers.json`/`persona.json` need realistic minimal fixtures (or graceful handling only when `required_facts` is empty). A site that genuinely wants `"North Fulton"` on every page must declare it in `config.geography.service_area`, which is where network geography already lives.
- **Option 1B — Widen `proper_noun_allowlist` by extracting `runEntries(fact)` from `direction.required_facts`.**
  - *What it breaks/invites later:* **Turns LLM-authored `editorial-direction.json` into a self-certifying proper-noun bypass.** Any hallucinated place, landmark, county, doctor, or brand the prep agent invents in `required_facts` silently becomes allowlisted on every page of the site, defeating `unknown_proper_noun`'s upstream-grounding invariant (#319, #559). Also forces `assemble-page.ts` and `home-display.ts` (which currently do not load `editorial-direction.json`) to add a new file dependency to stay in sync.
- **Option 1C — Delete `required_facts` from `editorial-direction.json`, `page-brief.ts`, `page-brief.schema.json`, `prep.md`, and `quickref.md`.**
  - *What it breaks/invites later:* Cleanly deletes an unchecked free-text LLM-to-LLM channel (all grounded facts already live in `supplied_facts`, `provider_context`, `topic_facts`, `editorial_identity`). However, it is a breaking schema change for `editorial-direction.json` v1.0.0 (`DIRECTION_SCHEMA` requires `required_facts`), drops the slot for legitimate grounded site-wide scope directives (`prep.md`: `"An operator-required scope fact stays a required fact"`), and conflicts with existing consumer `editorial-direction.json` files read as read-only context on update cycles.

**Pick: Option 1A.** Directly upholds Signpost 1a (one executable `unknownProperNoun` + one shared `buildSiteProperNounAllowlist` replacing 3 duplicated ternaries) and Signpost 3a (fails at the earliest point — prep — before briefs or batches are written, without loosening the proper-noun ground-truth boundary). Option 1C is worth confirming only if the operator decides `required_facts` itself is unwanted.

---

### Fork 2 (#877): How should script-computed gate outcomes be protected from agent edits?

- **Option 2A — Separate script-owned outcome file + shared reader/writer in `log-facts.ts`, unwritable by agent Write/Edit (Signposts 4a + 5a).**
  - `log-facts.ts` gains a script-owned sibling outcome file (e.g. `<log_base>.facts.json`, written only by a shared `writeScriptLogFacts` helper — or `writeLogFacts` when invoked by scripts — and blocked against agent `Write`/`Edit` in `.claude/hooks/index.ts` / `validate-orchestrator-work.ts`).
  - `verify-network.ts:2946-2975` migrates off hand-rolled YAML onto this shared writer (also passing `halt: <code >` on halts like `verify-rendered-review.ts:847`).
  - `readLogFacts(logPath, ctx)` checks the script-owned outcome file first (verifying freshness/handoff binding) and ignores any frontmatter/prose the agent wrote in `outputs.log_path`; the markdown log stays freely writable for agent session notes (e.g. r1's session notes F3).
  - `batch-lane.ts:repair` (`:463-468`) reads through `readLogFacts(gateLogAbs, null)` and runs `matchHaltSignal(gateLog)` ONLY when no script-owned outcome file exists (so quoting `"HALT:"` in agent session notes never false-fires `GATE_LOG_HALTED`).
  - `verify.md` clarifies that `verify-network.ts` owns the gate outcome and that an exit-0 floor-repair run with no verdict is `DONE` / `complete`.
  - *What it breaks/invites later:* One extra sibling file (`<log>.facts.json`) beside script-written logs; `skill-completion.ts` freshness (`isStaleLog`) and `pretool-skill.ts` re-dispatch guard must check the outcome file's mtime / `handoff_id` consistently so a stale `.facts.json` from an earlier attempt cannot satisfy a new attempt. Does not stop a fork using `Bash` to deliberately overwrite `.facts.json` (acceptable — agents edited `outputs.log_path` because the log contract told them to maintain its frontmatter, not adversarially).
- **Option 2B — Keep script fields in `outputs.log_path` and make `batch-lane.ts repair` ignore `PARTIAL`/`residue` (or trust `repairs.json` alone).**
  - *What it breaks/invites later:* Leaves `skill-completion.ts:394-396, 505` blocking with `LOG_RESIDUE` / `LOG_FACTS_UNRESOLVED` and stamping `failure_evidence` (which still blocks `advance-phase.ts:836-842`). Also removes the incomplete-run guard for *agent-authored* gates (`test-verify`, `test-audit-design-impeccable`) where `coverage: residue` genuinely means pages were skipped. Explicitly rejected by Signpost 5a (`5b`).
- **Option 2C — Keep script fields in `outputs.log_path` and add a hook blocking agent Write/Edit to script-written logs (or prompt-only edit in `verify.md`).**
  - *What it breaks/invites later:* Blocking the whole `.md` log prevents agents from appending legitimate session notes (like r1 F3); blocking only frontmatter changes mixes script-owned facts and agent prose in one YAML file where a broken delimiter still triggers `LOG_FACTS_UNRESOLVED`. Prompt-only in `verify.md` is brittle against the injected `## Log facts` contract (`context-build.ts:420`). Explicitly rejected by Signpost 5a (`5c`).

**Pick: Option 2A.** Literal implementation of Signposts 5a and 4a: script-computed facts live in JSON where only scripts write them (zero YAML colon-quoting hazards), both `skill-completion.ts` and `batch-lane.ts repair` read the one `readLogFacts` contract, agent prose stays free in `outputs.log_path`, and `verify-network.ts`'s hand-rolled YAML writer is deleted.

---

### Fork 3 (#878): How should bare business names avoid triggering `cross_site_sentence_repeat`?

- **Option 3A — Exempt exact normalized matches of recorded business/provider names (`dossier.client.name` and recorded `dossier.geographies[].providers[].name`) in `_shared/libraries/network-text/index.ts:collectSite` (including `kind === 'cell'`), and state the rule in `cross-site-copy-rule.md`.**
  - *What it breaks/invites later:* Exact-norm matching only (`norm === normalizeSentence(name)`) — a sentence *containing* the name plus any other word (`"SafiraMD Medical Aesthetics and Wellness Center offers laser hair removal."`) has a different `norm` and still flags, preserving `cross-site-copy-rule.md` (`"A sentence is never exempt only because it names a topic term or provider"`). Works on both review and non-review sites (`dossier.client.name` is always on `ProvidersDossier`), in table cells (`kind === 'cell'`), in bullet lead-ins (`- **Client Name.** ...`), and across `verify-network.ts` AND `network-text/gate.ts`. Also prevents false collisions against plan-owned `link-plan.json` `client_link.anchor_text` and `sitemap.json` `providers`/`provider_name`.
  - *Sub-question:* Should a bare `name + city` cell in a comparison table (e.g. `| SafiraMD Medical Aesthetics and Wellness Center, Alpharetta |`) also exempt? Reusing `dossierRowForms(name, city)` without the `"based in"` prose form — or keeping exact bare names only (`client.name` + `provider.name`) — is a small scope choice; bare names alone solve 100% of #878 with zero risk of exempting prose.
- **Option 3B — Exempt all table cells (`unit.kind === 'cell'`) from cross-site comparison.**
  - *What it breaks/invites later:* Hides real verbatim cross-site prose inside comparison table description/verdict cells (`| Ideal for patients wanting minimal downtime after RF microneedling |`), AND fails to fix the bullet lead-in half of #878 (`- **SafiraMD Medical Aesthetics and Wellness Center.** ...`).
- **Option 3C — Change the sentence splitter (`sentence-splitter` / `WORD_FLOOR` / bold-lead-in merging).**
  - *What it breaks/invites later:* Raising `WORD_FLOOR` above 6 hides real short repeated prose cells (and doesn't touch `role: 'body-sentence'`); merging bold lead-ins breaks `#428`'s pinned criterion 3 (`**Bring the list.** Write the answers down.` must stay two sentences); table cells never pass through `sentence-splitter` anyway (`network-text/index.ts:413`).
- **Option 3D — Structurally restrict bare-name exemption to table cells + bullet lead-ins only.**
  - *What it breaks/invites later:* Adds markdown-it token state (tracking bold lead-ins inside `<li>`) for zero gain: a standalone unit whose *entire* text is the recorded business name is never an authored sentence anywhere on a page.

**Pick: Option 3A.** Minimal, exact, one-home fix at the shared `network-text` library (Signpost 4a), zero false-negative risk on authored sentences, fixes both `content-verify` and build/render/design text gates in one stroke.

---

### Fork 4 (#879): How should `write-satellite-batch` workers receive the evidence-draft entry shapes?

- **Option 4A — Render the writer-facing evidence-draft contract directly from `data/page-evidence.schema.json` in `context-build.ts` (for `write-satellite-batch` batches holding page/page-repair units), delete hand-copied field lists in `write-satellite-batch/SKILL.md`, `kit/quickref.md`, and `repair-page-procedure.md`, AND replace the 562-char inline `bun -e` hash commands with an `assemble-page.ts` CLI flag.**
  - Renderer walks `page-evidence.schema.json` properties & `$defs`, emitting writer-authored fields (`meta_description`, `anchor_judgments`, `anchor_judgments_body_sha256`, `claim_bindings`, `topic_bindings`, `applied_ideas`, `client_anchor_text`, `refusals`, `disclaimer_sentences`, `disclaimer_body_sha256`, `quotations`) and omitting script-stamped/retired fields (`_schema_version`, `slug`, `generation`, `session_id`, `tool_use_id`). Semantic constraints not expressible in JSON Schema (e.g., `dossier_ref.key` mapping) stay once beside the renderer or in `SKILL.md`.
  - *What it breaks/invites later:* Adds ~1.2 KB to `write-satellite-batch` rendered page context (must be checked against `batch-size-fit.ts` 10-page limit — offsetting this, deleting the two 562-char `bun -e` blocks + duplicated prose saves ~1.5 KB, making it **net smaller**!). Prevents future drift like `repair-page-procedure.md` (`## Refusals`) dropping `page_slug`.
- **Option 4B — Inject raw `page-evidence.schema.json` verbatim.**
  - *What it breaks/invites later:* ~4.7 KB context cost (tightens batch fit), and exposes `_schema_version`, `slug`, `generation`, `session_id`, and `tool_use_id`, inviting workers to regress `#519` (inventing ids) or hand-write `generation`.
- **Option 4C — Hand-write `{anchor_text, target_url, verdict, rationale}` into `write-satellite-batch/SKILL.md` (or `kit/quickref.md`).**
  - *What it breaks/invites later:* Adds a fourth hand-maintained copy of `page-evidence.schema.json` alongside `SKILL.md` (`claim_bindings`), `quickref.md` (`topic_bindings`), and the already-broken `repair-page-procedure.md` (`refusals` missing `page_slug`). Violates Signpost 1a.

**Pick: Option 4A.** Follows the exact precedent of `renderLogFactsContract()` (`log-facts.ts:510`, injected by `context-build.ts:420`) and `SITE_PACKAGE_RULES` (`context-build.ts:392`), fixes #879 and the drifted `refusals` list together, stays net-neutral/smaller on context budget, and eliminates the `bun -e` hashing chore that triggered custom `hash.sh`/`finish.sh` scripts.

---

### Fork 5 (#880, also #434): Where does per-fork scratch isolation live for every forked batch skill?

- **Option 5A — Shared hook layer: extend `pretool-bash-lease.ts` (reusing `validate-fork-scratch.ts`) to guard `scratchpad_dir` for forked Bash calls + emit `<scratchpad_dir>/<agent_id>` via `SubagentStart` (`subagentstart-lifecycle.ts` `additionalContext`).**
  - `validate-fork-scratch.ts` exports shared scratch-path ownership logic (`ownDir = path.join(canonicalize(scratchpadDir), agentId)`).
  - `pretool-bash-lease.ts` (PreToolUse `Bash`, `.claude/settings.json:139-147`) checks forked callers (`agentId` + `scratchpadDir` present): if `command` references `scratchpadDir` (raw or canonicalized) outside `ownDir` — or targets `scratchpadDir` itself (`rm -rf <scratchpad>/*`, `cd <scratchpad> && ...`, `> <scratchpad>/hash.sh`, `..` escape from `ownDir`) — block with the exact `ownDir=<ownDir>` message matching `validate-fork-scratch.ts:71`.
  - `subagentstart-lifecycle.ts` (already wired on `SubagentStart` in `.claude/settings.json:233-243`) creates/announces `ownDir = <scratchpad_dir>/<agent_id>` via `hookSpecificOutput.additionalContext` so every forked subagent knows its private directory from Turn 1 instead of discovering it via a block.
  - *What it breaks/invites later:* Relies on Claude Code passing `scratchpad_dir` in `PreToolUse:Bash` and `SubagentStart` stdin JSON (verified for `PreToolUse:Write/Edit/Read` and documented as a common hook field; see Questions below to confirm on `SubagentStart`/`Bash` before coding). A shell command that computes `scratchpad_dir` dynamically via string concatenation or reads it from an indirect env var without naming the path can evade literal path matching — acceptable under `#51`'s no-full-shell-parser lock, because workers write literal paths from their prompt/context (`rm -rf /tmp/claude-.../scratchpad/*`). Does not stop b19-style `sed` over sibling *repo* files (separate concern; see Questions).
- **Option 5B — Assign a per-batch scratch path in `batch-lane.ts` / `batch-size-fit.ts` (e.g. `handoff.scratch_dir` under `/tmp/batch-<id>` or `.spec/...`) or inject a scratch rule in `context-build.ts` / `meta-batch-slot-*`.**
  - *What it breaks/invites later:*
    - Putting scratch under `/tmp/batch-<id>` outside `scratchpad_dir` is **blocked by `pretool-read.ts:165-174`** (forked workers cannot `Read` outside `repoRoot`, `rootSpecDir`, `sessionFolder`, or transcript dir).
    - Putting scratch under `.spec/` pollutes git status and triggers `validate-spec-path.ts` / `step-commit.ts`.
    - Telling workers in `context-build.ts` to use `<scratchpad_dir>/<handoff.id>/` **collides with `validate-fork-scratch.ts:59-62`**, which hard-requires `<scratchpad_dir>/<agent_id>/` and would block Write/Edit! (And `inject-context.ts` runs at `!` expansion before `agent_id` exists.)
    - Covers only batch skills, leaving non-batch parallel forks (like `design-satellite-homepage` #434!) unprotected.
- **Option 5C — Skill-local guidance only in `write-satellite-batch/SKILL.md` (and/or remove `hash.sh` chore only).**
  - *What it breaks/invites later:* Leaves `design-satellite-homepage` (#434) and the other 10 batch skills (`write-batch`, `dev-assemble-batch`, etc.) completely exposed. Violates Signpost 4a.

**Pick: Option 5A** (paired with the `bun -e` chore removal in Leaf 4). Fixes #880 AND #434 once at the shared hook layer for every forked skill, aligns cleanly with existing `validate-fork-scratch.ts` and `pretool-read.ts` (`<scratchpad_dir>/<agent_id>/`), and requires zero changes to `make-batch-slots.sh`, `meta-batch-slot-1..11`, or any individual batch skill's `SKILL.md`.

---

## Pitfalls

| Pitfall | Where it arises | What removes it |
|---|---|---|
| **LLM-authored allowlist bypass** | #876 Option 1B (deriving allowlist from `required_facts`) | Pick Option 1A: refuse unlandable proper nouns in `required_facts` at prep instead of widening the allowlist. |
| **Allowlist builder drift across 4 callers** | `prepare-briefs.ts:258-260`, `verify-network.ts:406-408`, `home-display.ts:60-62`, plus new `check-editorial-direction.ts` | Extract one `buildSiteProperNounAllowlist(dossier, targetCity, persona, suppliedFacts)` helper in `content-weaver-contract.ts` and call it from all four sites. |
| **Agent prose in `.md` log still tripping `matchHaltSignal`** | #877 `batch-lane.ts:464` checks `matchHaltSignal(gateLog)` before `parseLogFacts` | When the script-owned `.facts.json` exists, `batch-lane.ts:repair` trusts `readLogFacts` only and skips scanning the agent's prose `.md` log for `HALT:`. |
| **Stale `.facts.json` surviving a retry** | #877 if attempt 1 wrote `.facts.json` (`DONE`) and attempt 2 crashed before running the script | Record `opened_at` / check `isStaleLog` (mtime >= dispatch `opened_at`) AND bind `handoff_id` on `.facts.json` inside `readLogFacts` / `skill-completion.ts`. |
| **Over-broad repeat exemption hiding real copy repeats** | #878 Option 3B (exempting all table cells) or substring-matching client name | Pick Option 3A: exact normalized equality (`norm === normalizeSentence(name)`) against recorded `dossier.client.name` and `dossier` provider names only. |
| **Plan-label cross-match on single-site client cell** | #878 `network-text/index.ts:755-760, 936-940` pushes `providers` / `client_link.anchor_text` as non-exempt labels | Marking bare dossier names exempt on writer units in `collectSite` prevents any writer cell/bullet holding the bare name from joining `repeatGroups`, even when another site's `link-plan.json` carries that anchor. |
| **Re-introducing `#519` ids or overflowing 10-page batch fit** | #879 if raw `page-evidence.schema.json` is injected verbatim | Filter out `_schema_version`, `slug`, `generation`, `session_id`, `tool_use_id` in the schema renderer, delete the two 562-char `bun -e` blocks (net context reduction), and verify with `batch-size-fit.ts`. |
| **Subagent scratch dir mismatching `validate-fork-scratch.ts`** | #880 if `context-build.ts` tells workers `<scratchpad>/<handoff.id>/` while `validate-fork-scratch.ts:59` demands `<scratchpad>/<agent_id>/` | Use `<scratchpad_dir>/<agent_id>/` everywhere — announced by `SubagentStart` and enforced identically by `validate-fork-scratch.ts` (Write/Edit) and `pretool-bash-lease.ts` (Bash). |
| **Other forked batch skills keeping the scratchpad bug** | #880 if fixed only in `write-satellite-batch` | Fix at the shared hook layer (`pretool-bash-lease.ts` + `subagentstart-lifecycle.ts`), covering all 11 batch skills and `design-satellite-homepage` (#434). |

---

## Reuse or Removal

### Reuse
- **`content-weaver-contract.ts:unknownProperNoun`, `buildReviewProperNounAllowlist`, `pool-paths.ts:siteRegionNames`** (#876): reuse directly in `check-editorial-direction.ts` and `prepare-briefs.ts` via one extracted `buildSiteProperNounAllowlist` helper.
- **`log-facts.ts:writeLogFacts` / `readLogFacts`** (#877): extend the single existing log-facts contract module (already used by `skill-completion.ts`, `verify-rendered-review.ts`, `prepare-rendered-review.ts`, deploy/domain scripts) rather than inventing a verify-only sidecar format.
- **`_shared/libraries/network-text/index.ts:collectSite`, `normalizeSentence`** (#878): already receives `dossier: ProvidersDossier` and feeds both `verify-network.ts` and `network-text/gate.ts`.
- **`data/page-evidence.schema.json` + `context-build.ts` programmatic section injection** (#879): reuse the exact pattern of `renderLogFactsContract()` (`log-facts.ts:510` -> `context-build.ts:420`) and `SITE_PACKAGE_RULES` (`context-build.ts:392`).
- **`validate-fork-scratch.ts` + `pretool-bash-lease.ts` + `subagentstart-lifecycle.ts`** (#880): all three hooks are already registered in `.claude/settings.json`; extend them instead of adding new hook entries.

### Removal (Signpost 3a + operator words)
1. **3 duplicated site-allowlist ternaries** (`prepare-briefs.ts:258-260`, `verify-network.ts:406-408`, `home-display.ts:60-62`): replace all three with one `buildSiteProperNounAllowlist` call.
2. **Hand-rolled YAML log writer in `verify-network.ts:2946-2975`**: delete and replace with the shared `log-facts.ts` script writer.
3. **Dead `CollectedPage.sentences` computation in `verify-network.ts:1394, 1404-1407`** (plus unused `isDossierRow`/`rankedDataRows` imports in `verify-network.ts:49, 55` once removed): nothing in `verify-network.ts` reads `.sentences`.
4. **Duplicated/drifted evidence-draft field prose**:
   - `write-satellite-batch/SKILL.md:74` inline `claim_bindings` shape copy (keep only the semantic `dossier_ref.key` note if not encoded in schema descriptions).
   - `write-satellite-batch/SKILL.md:76-85` two 562-character inline `bun -e` commands -> replace with one short `assemble-page.ts` flag invocation.
   - `kit/quickref.md:39` inline `{fact_id, passage}` shape copy.
   - `repair-page-procedure.md:21` broken 7-of-8 `refusals` field list (missing `page_slug`).
   - `finding-records.ts:35` stale `session_id, tool_use_id` text on `generation_missing`.
5. **`fork-scratch.test.ts:14-16` "Known gap by design (AC6)" comment**: replaced by real Bash isolation assertions once Leaf 5 lands.

---

## Proofs

Every proof runs deterministically over local fixtures and recorded hook payloads — no live outside hosts, no live model calls (Signpost 6a).

1. **Leaf 1 (#876) — Prep gate & brief-prep boundary (`write-satellite-content/test/direction-gate.test.ts`, `prepare-briefs.test.ts`):**
   - Fixture network with a non-review site (`geography: null`) and a review site.
   - `required_facts` naming an unallowlisted place (`"North Fulton"`, `"Cobb County"`): `check-editorial-direction.ts` exits 1 printing `DIRECTION_INVALID` naming the site, `required_facts[<i>]`, and the offending noun; `prepare-briefs.ts` refuses before writing briefs.
   - Same place added to `config.geography.service_area` (or a provider fact claim on a review site): `check-editorial-direction.ts` exits 0, `prepare-briefs.ts` writes briefs, and assembling a page carrying that exact `required_facts` sentence passes `assemble-page.ts` (`ASSEMBLY_OK`) and `verify-network.ts` with zero `unknown_proper_noun`.
   - Regression: an unallowlisted noun introduced only on one page's title still fails `check-editorial-direction.ts` if placed in site-wide `required_facts`.

2. **Leaf 2 (#877) — Script outcome + completion hook + `batch-lane.ts repair` boundary (`.claude/hooks/tests/`, `write-satellite-content/test/verify-network.test.ts`):**
   - Run `verify-network.ts` on a fixture network with a floor finding and no `copy-verdict.json` -> writes `repairs.json` and script-owned `.facts.json` (`DONE`, `complete`).
   - Simulate the agent editing `outputs.log_path` to `result: PARTIAL` + `coverage: { residue: [copy judgment (verdict not written: ...)] }` (both unquoted colon AND quoted) and even mentioning `HALT:` in prose notes:
     - `skill-completion.ts:completeDispatchResult` passes (no `LOG_FACTS_UNRESOLVED`, no `LOG_RESIDUE`).
     - `batch-lane.ts repair` exits 0 and emits repair handoffs (no `GATE_LOG_HALTED`).
   - PreToolUse `index.ts` hook invoked with a recorded fork Write/Edit payload targeting `<log>.facts.json` -> exits 2 (blocked).
   - Negative controls: (a) `verify-network.ts` halt (e.g. `VERIFY_COPY_VERDICT_MISSING` on clean floor) writes `FAILED` + `halt:` to `.facts.json`, and even if an agent overwrites `outputs.log_path` to `DONE`, both `skill-completion.ts` and `batch-lane.ts repair` refuse; (b) an agent-authored gate log (no `.facts.json`) with `coverage: residue` STILL blocks `skill-completion.ts` and fails `batch-lane.ts repair` with `GATE_LOG_HALTED`; (c) a stale `.facts.json` predating `opened_at` is rejected.

3. **Leaf 3 (#878) — Shared `network-text` + `verify-network.ts` + `gateNetworkText` boundary (`_shared/libraries/network-text/network-text.test.ts`, `write-satellite-content/test/verify-network.test.ts`):**
   - Two sites (review and non-review) carrying a comparison table cell `| SafiraMD Medical Aesthetics and Wellness Center |` and a bullet lead-in `- **SafiraMD Medical Aesthetics and Wellness Center.** ...`, plus a third site whose `link-plan.json` carries that exact string as `client_link.anchor_text`:
     - `repeatGroups(collectNetworkText(...))` and `verify-network.ts` emit **zero** `cross_site_sentence_repeat` for the bare client/provider name (and `gateNetworkText` passes).
   - Negative controls: (a) two sites repeating a prose sentence that *contains* the client name (`"SafiraMD Medical Aesthetics and Wellness Center offers laser hair removal."`) STILL emit `cross_site_sentence_repeat`; (b) two sites repeating a non-name comparison table cell (`| Fast recovery with minimal downtime after treatment |`) STILL emit `cross_site_sentence_repeat`; (c) `#428` short-sentence and bold-lead-in-prose cases stay green.

4. **Leaf 4 (#879) — Context build + schema sync + `assemble-page.ts` hash CLI (`write-satellite-content/test/writer-contract-context.test.ts`, `assemble-page.test.ts`):**
   - `buildContext({ skillName: 'write-satellite-batch', handoffPath })` on a create batch AND a page-repair batch contains every required property of `page-evidence.schema.json` `$defs.anchor_judgment` (`anchor_text`, `target_url`, `verdict`, `rationale`), `claim_bindings`, `topic_bindings`, `applied_ideas`, and `refusals` (including `page_slug`), and omits `session_id`, `tool_use_id`, and `generation`; a `dilutor_choice`-only or `chrome`-only batch omits the page-evidence section.
   - Drift test: asserting the rendered section covers every writer-authored required key in `page-evidence.schema.json` directly (so adding a required field to the schema automatically updates the context or fails the test).
   - `batch-size-fit.ts:fitSlot` passes on realistic 8-unit create and repair batches within the 10-page cap.
   - `assemble-page.ts --final-body` (draft mode with `client_link` + `client_anchor_text`, and swap-repair mode) matches `finalBodyFor` + `sha256` byte-for-byte.

5. **Leaf 5 (#880) — Hook boundary tests over recorded payloads (`.claude/hooks/tests/fork-scratch.test.ts` + new Bash/SubagentStart cases):**
   - Recorded fork `PreToolUse:Bash` payload (`agent_id` + `scratchpad_dir`): blocks `cat > <scratchpad>/hash.sh`, `rm -rf <scratchpad>/*`, `cd <scratchpad> && rm -f batch.ts`, `cp a <scratchpad>/<sibling>/hash.sh`, `../escape` from `<ownDir>`, naming `ownDir=<scratchpad>/<agent_id>`; allows `mkdir -p <ownDir> && cat > <ownDir>/hash.sh`, `rm -rf <ownDir>/*`, and commands not touching `scratchpad_dir`; allows main-session (`agent_id` absent) Bash writes/deletes in `scratchpad_dir`.
   - Recorded `SubagentStart` payload (`agent_id` + `scratchpad_dir`): emits `hookSpecificOutput.additionalContext` containing `<scratchpad_dir>/<agent_id>`.

**What cannot be proven in a fixture test:**
- Whether Claude Code's live runtime actually delivers `scratchpad_dir` on `SubagentStart` and `PreToolUse:Bash` events (only `Write`/`Edit` are captured in existing `window-caller-identity` fixtures — requires checking one live hook capture or existing session capture log).
- Whether a live model worker still attempts an indirect Bash evasion (e.g., `rm` via a Python one-liner computing the path from `os.listdir('/tmp/claude-1000/...')`) or respects the `SubagentStart` `additionalContext` instruction on first try.

---

## Questions the Intake Does Not Ask

1. **For #876 — Is `required_facts` still earning its keep?** Grounded facts already reach writers through `supplied_facts`, `provider_context`, `topic_facts`, and `editorial_identity`, and nothing in assembly or verify checks that `required_facts` were printed. Should `required_facts` stay (validated at prep per Option 1A) or be retired (Option 1C) once existing consumers' update cycles don't need it?
2. **For #877 — Should all script-backed skills migrate to the script-owned outcome file at once?** `verify-rendered-review.ts`, `prepare-rendered-review.ts`, `dev-cf-pages-deploy/scripts/deploy-core.ts`, `dev-cf-domain-purchase/scripts/*.ts`, and `dev-cf-workers-deploy/scripts/deploy-core.ts` ALL already call `writeLogFacts` from `log-facts.ts`. Putting the `.facts.json` write inside `writeLogFacts` (or a dedicated `writeScriptLogFacts` they all call) protects every script-backed phase in the repo automatically — confirm whether any non-script caller calls `writeLogFacts` (none found in `.claude/skills/`) before making `writeLogFacts` itself emit the script-owned outcome file.
3. **For #878 — What about `name + city` in a comparison table cell, or non-dossier brand/device names?** #878 reports the bare business name (`"SafiraMD Medical Aesthetics and Wellness Center"`). If a comparison table has a cell holding `Provider Name (Roswell)` or a 4-word treatment/device name repeated across comparison tables on two sites, Option 3A intentionally keeps those checked unless explicitly added. Confirm whether bare recorded dossier names (`client.name` + `provider.name`) is the exact boundary.
4. **For #880 — Does Claude Code populate `scratchpad_dir` on `SubagentStart` and `PreToolUse:Bash` in current releases?** We verified `scratchpad_dir` in recorded `PreToolUse:Write` and `PreToolUse:Edit` payloads (`window-caller-identity/worker-interactive.json`, `worker-edit.json`). Before implementing Leaf 5, verify one captured `SubagentStart` and `PreToolUse:Bash` payload (e.g. from `.claude/hooks/posttool/dispatch-costs.ts` captures) — if `SubagentStart` omits `scratchpad_dir`, `PreToolUse:Bash` still enforces isolation, and `context-build.ts` can state the general rule without naming a wrong path.
5. **For #880 contributing note (b19's `sed` over `site-5/04-content/bodies/*`) — Is sibling-unit Bash write isolation inside the repo in scope?** #880's Expected Behavior is strictly about scratchpad isolation (`"Each fork works in scratch space no other fork can overwrite or clear, and forks never delete the parent's scratch files"`). Guarding Bash against mutating sibling batches' repo files (`bodies/`, `evidence/`) is a separate, much broader surface (and `#800` already ensures corrupted evidence stays `pending`); keeping Leaf 5 scoped to scratchpad isolation avoids boiling the ocean with a Bash repo-write parser.
6. **For #879 — Should `write-satellite-batch` keep its inline `bun -e` hash commands or replace them with an `assemble-page.ts` submode?** Removing the 562-char `bun -e` blocks wasn't explicitly requested in #879, but both #879 (b24's custom `finish.sh` stripping `generation`) and #880 (b11/b25 writing `hash.sh`/`finish.sh` to the scratchpad) trace directly to that chore, and deleting them offsets the context bytes of injecting the schema-derived evidence contract.
