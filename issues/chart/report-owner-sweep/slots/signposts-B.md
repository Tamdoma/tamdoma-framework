# Signposts review, slot B

## 1. Missed angles

**M1. Already-charted parked drafts, partial deliveries, and pending-step reports**
Prior charts show most of `report-owner-sweep` is not "already fixed by a merged leaf": `#818` (`issues/chart/thin-and-geo-templates/CHART.md`, `## Pending steps`), `#819` and `#832` (`issues/chart/one-home-per-fact/CHART.md`, `## Pending steps`), and `#787` (`issues/chart/workers-deploy/CHART.md`, `## Autopilot`) already have reviewed drafts parked on blockers (`page-data-by-script`, now handed off in `issues/chart/page-data-by-script/CHART.md`, or N3); `#650` waits on operator pending steps (`issues/chart/framework-model-judgment/CHART.md`, `## Pending steps`); `#863` was only partially fixed because site 4 was put off-route while N5 was denied (`issues/chart/satellite-design-fit/CHART.md`, `## Off route`).
- **(a, recommended)** Verify and unblock: check parked drafts against `main`, hand off newly unblockable drafts (`#818`, `#819`, `#832`), keep need-blocked drafts parked on their active need (`#787` on N3, `#650` on operator steps), and re-decide `#863` site 4 now that N5 is supplied rather than closing `#863` on a partial fix.
- **(b)** Re-chart all open unowned reports from scratch under this session's priorities, discarding parked drafts.
- **(c)** Close partially landed reports (`#650`, `#863`) and leave parked drafts untouched in their old charts.
- **Steers:** `#650`, `#787`, `#818`, `#819`, `#832`, `#863`.

**M2. Remove the chore or narrow the over-broad rule vs patch exemptions and add isolation**
Operationalizes the operator's session directive ("reducing the redundancy by removing redundant code... Only if new functionality is absolutely needed, add on to it"). Several intakes are workarounds bred by an over-broad rule or worker chore: workers write ad-hoc `hash.sh`/`finish.sh` helpers (`#879`, `#880`), `cross_site_sentence_repeat` recurs on bare names in table cells (`#428`, `#561`, `#878`), and `required_facts` contradicts `proper_noun_allowlist` (`#876`).
- **(a, recommended)** Remove the breeding chore or narrow the rule to its real scope (e.g., script computes mechanical hashes/stamps so workers need no scratch helpers; repeat-sentence floor inspects prose sentences, not bare table cells/labels; allowlist derives from all prep-authored facts), adding checks or scaffolding only where removal cannot prevent the defect.
- **(b)** Keep existing rules and worker chores, and add targeted patches (per-fork scratchpad rules, another client-name exemption, a new prep cross-check).
- **(c)** Drop the mechanical floor checks and rely on LLM review.
- **Steers:** `#876`, `#878`, `#879`, `#880`, plus `#649` and `#650`.

**M3. Fix a recurring defect at the shared contract/dispatch layer vs inside the single reported skill**
Multiple reports are recurrences across sibling lanes (`#51` → `#434` → `#880` shared scratchpad; `#392` → `#877` `GATE_LOG_HALTED`; `#428` → `#561` → `#878` sentence repeat) or span multi-phase contracts (`#882` across keyword, competition, IA, and possibly wireframe/SEO; `#649` across `batch-lane.ts` and `dev-build-astro`).
- **(a, recommended)** Fix once at the shared contract or dispatch layer that owns the invariant (e.g., batch dispatch/slot contract for fork scratch isolation, shared outcome/log contract for `batch-lane.ts`, one `facts/services.yaml` contract honored by every local-blueprint phase that enumerates service-office pages), without sweeping unrelated blueprints.
- **(b)** Patch only the single reported skill or phase and leave sibling lanes to future reports.
- **(c)** Audit and refactor every blueprint and batch skill in the repo.
- **Steers:** `#649`, `#876`, `#877`, `#878`, `#880`, `#882`.

---

## 2. Draft questions to drop or reword

- **Q1 (reword):** Carried list omits two live items from `issues/chart/satellite-batch-state/forks/signposts.md` (`## Question` and `## Needs`): **Q3 (re-decide earlier rejections on new evidence)** — directly relevant to `#863` site 4, `#780`/`#781`, and recurrences `#878`/`#880` — and the carried **standing 3b / N5 supplied** paid-launch status, which determines whether `#863` site 4 and parked re-record drafts can move. Also drop `"fit over variety"` from the carried block since no chart here trades off visual variety against fit.
- **Q2 (reword):** Narrow Q2 to reports genuinely fixed on `main` (e.g., checking `#649` or any delivered subset), because `#650`, `#787`, `#818`, `#819`, `#832`, and `#863` are parked drafts, pending-step waits, or partial deliveries (handled by M1), not merged-but-unlisted fixes.
- **Q3 (reword):** Decouple `#880` (shared scratchpad / sibling-file clobbering) and `#879`'s primary cause (missing `anchor_judgments` entry schema under a do-not-read rule) from `#877` (agent rewriting script-owned gate log frontmatter). Reword Q3 to ask whether **script-computed gate/unit outcomes live in a separate script-only artifact vs script-owned fields inside an agent-edited log**, which is the actual design fork beyond carried `1a`.
- **Q4 (drop from signposts):** Steers only `#881` (`dilutor-connection-retry`) and pre-frames it as permission to raise retry delay/count before reading `audit-core.ts` or diagnosing the discarded socket error and concurrency-4 burst (`issues/chart/dilutor-connection-retry/INTAKE.md`, `## Suspected cause`). Move into `dilutor-connection-retry`'s own forks; if a session-wide `5a` clarification is wanted, add one clause to Q1 distinguishing bounded transient-network retry from hiding internal flake.
- **Q5 (drop or reword):** Its `#818` tag is inaccurate — `#818` already has a taken seed decision and prop-authority fork (`issues/chart/thin-and-geo-templates/CHART.md`, `## Forks taken`), so Q5 steers only `#882`. Further, option `(a)` ("one input in the business records") overlooks that in `#882` the operator picked the 7 services **at the IA checkpoint after seeing keyword-research volumes** (`issues/chart/office-page-choice/INTAKE.md`, `## Observation`). Drop Q5 into `office-page-choice`'s own fork, or reword it to cover **mid-walk operator overrides / narrowing after upstream artifacts already exist** (steering `#882`, `#819`, `#832`).
- **Q6 (reword):** `office-page-choice` (`#882`) is the only report blocking a live client checkpoint with no workaround (`issues/chart/office-page-choice/INTAKE.md`, `## Urgency`) and has no dependency on `satellite-content-lane` or `dilutor-connection-retry`. Add an option putting `office-page-choice` right after `report-owner-sweep` (or first), and carry the reminder from `issues/chart/satellite-batch-state/forks/signposts.md` (`## Question`) that charting order is not landing order.

---

## 3. Foreseeable operator-only needs

1. **`#780`, `#781` (already N1 in `report-owner-sweep/INTAKE.md`):** Operator's own yes/no to overturn prior operator answers Q6 and 2026-10-01 (`issues/chart/framework-update-legacy/CHART.md`, `## Destination`, `## Autopilot`), or close both as won't-fix.
2. **`#787` (carried N3 from `issues/chart/workers-deploy/CHART.md`, `## Autopilot`):** Operator must name the Cloudflare deploy credential env vars/account and a target Workers Builds trigger, and grant one live probe-secret `PATCH`, per-key `DELETE`, and absence `GET` to prove `setTriggerBuildVariables` merge vs replace semantics. (The 2026-11-24 N4 Cloudflare grant in `issues/chart/satellite-batch-state/forks/signposts.md`, `## Needs`, covered only throwaway `akrogon-proof-*` Workers for `emdash-cache-purge`.)
3. **`#650` (pending operator steps in `issues/chart/framework-model-judgment/CHART.md`, `## Pending steps`):** Operator-invoked `/learn-issues` run to retire judgment lessons in `learnings/LESSONS.md` (once `Tamdoma/akrogon#143` lands), plus operator sign-off to drop the standing `"Check reviews"` duty in `issues/chart/agent-latitude/CHART.md` — or an operator call to close `#650` with those tracked separately.
4. **`#863` (site 4), `#818`, `#819` (N5 / `akrogon run-check` allow rule):** If re-opening `#863` site 4 or unblocking parked re-record drafts needs a door-side paid launch, verify `Bash(akrogon run-check *)` is already in `.claude/settings.local.json`; earlier, the auto-mode classifier blocked the door from adding it (`issues/chart/page-data-by-script/CHART.md`, `## Mode record`), making that edit operator-only if still absent.
5. **Consumer data / client isolation (`#876`–`#881` SafiraMD medical client; `#882` 4-office med spa; `#649`/`#787` Korvat):** Under carried `4a` and declined N1 (`issues/chart/satellite-batch-state/forks/signposts.md`, `## Needs`), all test fixtures stay synthetic and client files are never copied. Only if a chart cannot settle a contract from framework source alone would operator access or anonymized excerpts from those consumer repos be needed. (`#881` probes public `.gov` URLs and requires no key; its proofs should use local stubs, not live `.gov` hosts, to keep tests non-flaky.)
6. **GitHub issue closure (`report-owner-sweep`):** Confirm `gh issue close` is permitted in this door session (not classifier-blocked) before promising direct closure of delivered reports.

---

## Inspected files

- `issues/chart/report-owner-sweep/slots/signposts-draft.md`
- `issues/chart/report-owner-sweep/INTAKE.md`
- `issues/chart/satellite-content-lane/INTAKE.md`
- `issues/chart/dilutor-connection-retry/INTAKE.md`
- `issues/chart/office-page-choice/INTAKE.md`
- `issues/chart/satellite-batch-state/forks/signposts.md`
- `issues/chart/workers-deploy/CHART.md`
- `issues/chart/one-home-per-fact/CHART.md`
- `issues/chart/thin-and-geo-templates/CHART.md`
- `issues/chart/satellite-design-fit/CHART.md`
- `issues/chart/extraction-lane/CHART.md`
- `issues/chart/framework-model-judgment/CHART.md`
- `issues/chart/framework-update-legacy/CHART.md`
- `issues/chart/page-data-by-script/CHART.md`
