# Opening map, merged (A, B), 2026-10-19, framework c71f316ec, blepsis bab86d5

Sources: [map-A](map-A.md), [map-B](map-B.md). Chart codes follow the handed list: C1 satellite-audit-blockers, C4 completion-evidence-gate, C2 satellite-config-evolution, C6 media-range-seek, C5 fleet-watch-cron, C9 blepsis-legacy-guard, C7 custom-page-unit, C8 formspark-key-refresh, C3 citation-bot-check, C10 declined-guide-publish. B's file numbers them in that order 1-10.

## Cross-chart

- X1 Whole-config hash binding: any fix that edits an in-flight config changes seeds and fails identity binding; fixes that must reach in-flight networks go in code, not config defaults (A,B). Prior lock: no migration walk (`satellite-network-operations/forks/config-migration.md:12-13`, operator 4a) (A).
- X2 Standing design recorded-output rule: a change to model-facing instructions (C7 unit, C10 guide, C3 worker doc) needs a recorded real consumer run or a fresh call under a covering paid-launch grant (B). A notes this applies only where a criterion is proven through the model stage; template/script behavior can be proven by the real script or render boundary.
- X3 No dependencies between charts; shared credentials (C5, C6 Cloudflare) do not order work (A,B).

## C1 satellite-audit-blockers

All four confirmed (A,B). Settled: #309 use shared `siteGeography` with override target_city (A,B; A adds the target_city divergence at `audit-core.ts:1683`). #307 sample covers every present kind, configured size as a minimum (A,B; sampler fallback `:901`).
- Q threshold #306: code default used when placeholder present (A), advisory (A), or a calibration phase (B asks what corpus establishes overlap; warns 0.3 is arbitrary). Config-only default misses in-flight (A,B).
- Q noindex #308: skip only the seo floor; B narrows to intentionally nonindexable pages so accidental noindex still fails. A: the sitemap `noindex` flag is the planner's intent record (`render-page.ts:50,448`, sitemap schema `:125,168`), so keying on the sitemap flag, not the HTML meta, satisfies B's narrowing.
- Pitfalls: fixtures with threshold 1 never exercise the gate (A); prove with real-size sites, intentional and accidental noindex, inherited and overridden regions at the audit boundary (B). Lighthouse scoring needs a local real run (B).
- Shape: one issue, independently checkable repairs (A,B).

## C4 completion-evidence-gate

Confirmed (A,B). Rules at `recheck-completion.ts:245-250`, `effort-evidence.ts:355-367`, `hook-state-tracking.ts:1189-1197`.
- Differ: A cites `dispatch-records/forks/terminal-evidence.md:10` "the operator decides every change to what blocks"; B calls the exclusion A's prior chart decision, not an operator decree. Both: do not drop the protection just because #303 asks.
- Q #303: accept a correlated host-origin completed notice before terminal evidence (A,B), or refuse with an honest recovery (A,B). B lists required negatives: wrong worker/session/task, notice after stop, failed shell, live child, resumed worker, duplicate replay. Agent children stay excluded (B).
- Q #305: absence of a call does not prove absence of the tool; a DONE log is worker-written (A,B). Options: positive offer marker in transcript decides whether handback is required (A), or a terminal-stop rule independent of handback (B). A's probe note: handback is offered as a later deferred-tools delta in recorded forks, so one-turn forks may never see it (low confidence).
- Refusal hint prints an impossible command (A).
- Live proof: paid auto-mode Skill-fork launches under a grant (A,B).
- Shape: two leaves sharing one terminal-evidence contract (A,B).

## C2 satellite-config-evolution

Confirmed (A,B). dda95eaaa broke README rule `README.md:50`.
- Q #302: compatible reading without rewriting bound bytes (A,B) vs migration and rebinding (foreclosed by P1, A). B: compatibility must still enforce the old banned-domain policy (old configs point to a `banned_outbound_domains_path` file), not just accept and ignore old keys. A: a missing inline list defaulting to [] contradicts `satellite-current/forks/drip-inputs.md:18`; reading the old path file satisfies both.
- Q #304: optional target on one surface with one precedence rule (A,B); same-origin rule and JSON-LD stay network-wide (A,B; audit origin checks `:1651,:1836`).
- A adds: enforcement that a required-field change bumps `_schema_version`.
- Shape: two leaves, migration semantics first in decision order, no code dependency when the field is optional (A,B).

## C6 media-range-seek

Mechanism confirmed by reading (A,B): `media-range.mjs:71` pull returns without enqueue. Settled: smallest streaming repair, no whole-file buffering (A,B). Q: deploy verification also probes mid-file and suffix (A,B lean yes; changes stored evidence shape, A). Existing live machinery `test/live/media-range-live.ts` has bounded/open/suffix cases (B). Proof: multi-chunk window past chunk 1 locally, then a disposable Worker under a grant with cleanup (A,B).

## C5 fleet-watch-cron

Cause unproven (A,B). A: closed emdash-health-run proved cron firing on 2026-10-02 with the same exports (`evidence/v2/commands.txt:23,29`). B: Cloudflare docs do not say named function exports suppress cron; `WatchEnv` is type-only. Q: move helpers anyway vs reproduce first (A,B: reproduce as shipped first, then fix the actual cause). Proof: deploy as shipped, observe a real scheduled invocation (installer waits up to 60 min; propagation up to 15 min), one scoped test alert to the operator's inbox, cleanup with absence reads (A,B).

## C9 blepsis-legacy-guard

Confirmed (A,B), deliberate for default runtime (A,B). Settled lean: exempt an explicit override from the unrelated legacy check, keep its own migration-marker check (A,B); pre-creating the test dir alone leaves other callers exposed (A,B). B asks: override equal to the canonical destination still means migration intent. A: `migrate.mjs:266-267` moves the profile into an override dir. Shape: one blepsis leaf, framework spine confirmation (A,B). No outside calls.

## C7 custom-page-unit

Confirmed and wider: B2B templates too (A). `unit_type` is a string at `kit/contracts.md:67` with the allowed list in a comment at `:370` (A,B both right). Q: scoped hub unit (A,B) vs existing unit (A,B reject: service-page invents promises). Unknown types still refuse; URL-keyed core pages keep precedence (B). Update dispatch table `write-content/SKILL.md:232` and output consumers, not just the prose row (B). Recorded-output rule applies to the new model-facing unit (B, X2).

## C8 formspark-key-refresh

Confirmed (A,B); pending→ready also keeps the stale key (B, `:350`). Provision cannot verify the pair (A,B). Q: sync to env vs refuse drift with actionable result (A,B); A leans refuse and demote to pending with re-paste; B: never claim stronger verification than available. Proof: throwaway form, second key pair, dashboard paste as human-only prerequisite, cleanup (A,B); a real submission only if acceptance promises usable protection (B).

## C3 citation-bot-check

Confirmed (A,B). Settled: add the observed token, keep title semantics (A,B); one rule definition for code and worker doc (A,B). Proof through the real build CLI with an observations fixture, plus a false-positive boundary case (B). No outside calls.

## C10 declined-guide-publish

Confirmed (A,B). Settled: general publish step in the template producer, no API calls on the declined path (A,B). B: container API ID is not the public GTM ID; the check must use the saved public-ID sink. Proof: rendered guide for ordinary and offer clients (A,B); recorded-output rule if proven through the model writer (B).
