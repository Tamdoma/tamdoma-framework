# Fork notes: outbox (slot C)

Slot C, 2026-12-05. Blind peer notes on `forks/outbox.md` questions 1–6; no other slot's outbox notes read; no other file edited.

---

## Q1 · Shape on disk

- **Pick:** One append-only JSONL per workspace (`/.spec/workspaces/<workspace>/outbox/deliverables.jsonl`, explicit `--workspace`, no `activeWorkspace()`), where each line is self-contained and the last valid line for a record id wins.
- **Reason & cost:** Matches the locked shape (`signposts-semi-merged.md` `## Changes from A's draft`, C's S9) and `lean-walk-control/forks/record.md` (`## Taken`, `phase-records.jsonl`). Supports late notes (G2), post-close digest-mismatch revisions (X10), and corrected phase lines without in-place overwrites or versioned filenames. Cost: writer must guard against torn trailing lines, and readers scan the workspace file (small: tens to a few hundred lines per project).
- **Rejected:** One immutable JSON file per visit written once after close (D). Breaks as soon as a late note arrives (G2), a note is revised (X10), or a crash retry corrects a phase line — forcing either silent overwrite (dropping history) or multi-file revision naming (`-r2.json`), which reinvents the same fold across many files.
- **Evidence:**
  - Tier: operator/lock · `issues/chart/framework-lean/slots/signposts-semi-merged.md` (`## Changes from A's draft`, 2026-12-05) & `issues/chart/lean-walk-control/forks/record.md` (`## Taken`, 2026-12-05) — locks minimal append-only outbox per closed phase and per-workspace JSONL with last-line-per-key collapse.
  - Tier: named practitioner · Resham Joshi, arXiv:2611.19960 (2026-11-15, cited in `map-merged.md`) — one append-only log as durable source; derive current view by folding.
  - Tier: model knowledge (targeted search `"JSONL" append-only torn write "last line wins" 2026` returned general GitHub/DEV notes without a single named Aug–Dec 2026 post) — torn-tail appends fuse two lines unless writers guarantee a leading newline boundary and readers drop an incomplete final line.
- **Pitfalls & removals:**
  - *Torn final line corrupts the next append:* before appending, if the file is non-empty and does not end in `\n`, prepend `\n`; reader ignores a truncated trailing line with a warning (done-criterion test: truncated last line + next append parses the new line cleanly).
  - *Partial patch lines complicate folding:* every line carries the full header plus current note, so folding is one map overwrite per record id.
- **Unasked question:** Should `deliverables.jsonl` ever rotate or compact across long-lived client repos? (No rotation in v1 — even 20 walks is a few megabytes — but worth naming as a non-goal.)

---

## Q2 · Identity

- **Pick:** Local `record_id` equals the visit key (`walk_id`, `phase`, `entered_at`), plus a local monotonic `revision` integer (`1, 2, ...`) stamped on each distinct write for that `record_id`; leave external/portal-wide idempotency key formatting and tenant scoping to N8.
- **Reason & cost:** A late note (G2), a revised note (X10), or a corrected phase line legitimately changes the body under the same visit key. Recording `revision` locally lets N8 distinguish an exact retry (same revision) from an updated body (new revision) without inventing a portal-wide key format before N8 exists or risking cross-repo collisions on derived old-release walk ids (`blueprint:entered_at`). Cost: writer reads the prior highest line for `record_id` to compute `revision` and skips appending when nothing changed.
- **Rejected:**
  - *Local visit key only, no `revision` field (D pure):* When a body updates under the same visit key, an HTTP endpoint checking `Idempotency-Key` + payload hash (`portal-old/workers/api/src/idempotency.ts` `replay`) returns `409 IDEMPOTENCY_CONFLICT` or silently replays the old response unless the pusher invents its own revision tracking.
  - *Baking a portal-wide `idempotency_key` string now:* Violates `signposts-semi-merged.md` (no portal payload before N8) and ignores tenant/repo scope (D rebuttal G1/G9).
- **Evidence:**
  - Tier: primary code · `/home/ivan/Work/infra/tamdoma/portal-old/workers/api/src/idempotency.ts` (`replay`, `prepareIdempotentRequest`, inspected 2026-12-05) — reusing one key with a different canonical body hash raises `409 IDEMPOTENCY_CONFLICT`.
  - Tier: primary code/lock · `issues/chart/lean-walk-control/forks/record.md` (`## Taken`, 2026-12-05) — old-release walks use derived `blueprint:entered_at`, confirming local visit keys are workspace-scoped, not globally unique across clients.
  - Tier: model knowledge (targeted search `"idempotency key" revision OR version "append-only" outbox update "same key different body" 2026` returned general 2026 architecture summaries with no single named Aug–Dec 2026 practitioner) — retries keep the same key and body; revisions carry a new version/key.
- **Pitfalls & removals:**
  - *Idempotent catch-up bumps `revision` on identical data:* compare the new payload (excluding `revision` and `written_at`) against the last effective line for `record_id`; if equal, write nothing (done-criterion: running projector twice appends one line total, `revision: 1`).
  - *N8 uses raw `record_id` alone as a global key:* document in the contract that `record_id` is local to one workspace and N8 must compose external keys with its own tenant/project scope plus `revision` (or upsert semantics).
- **Unasked question:** Should each line also carry a deterministic `content_sha256` (hash of header + note without `written_at`/`revision`) so catch-up no-op checks and N8 change detection are one string compare? (Yes — cheap and unambiguous.)

---

## Q3 · Header facts the phase record lacks (`bindings`, `phase_position`, `phase_total`, `is_last_phase`)

- **Pick:** Leave `phase_position`, `phase_total`, and `is_last_phase` out (D); ask still-unhanded `lean-walk-control` to add only `bindings` to `phase-records.jsonl` (narrowed B R4) — and if `lean-walk-control` stays frozen, leave `bindings` out too rather than reading live `state.md` during projection.
- **Reason & cost:** B's R4 exposed a real flaw in my earlier X9: because projection is now warn-only after rename with late catch-up (X4), reading live `state.md` fails if a second walk enters before catch-up runs (overwriting `blueprint_bindings` and `selected_extension_ids`). Two walks of `advertising-landing-page` (`offer_slug`), `satellite-network-v2` (`network_id`), or `live-site-audit` (`site_url`) in one workspace differ only by `bindings`, which `walk-receipt.ts` already recorded. Conversely, D is right to drop `phase_position`, `phase_total`, and `is_last_phase`: `invokes_blueprint` (used in all three website blueprints) makes `is_last_phase` a false completion signal on sub-walks, `extension_points` shift totals dynamically, and progress UI belongs to N8. Cost: one tiny optional field (`bindings`) requested from unhanded `lean-walk-control` L4 (or, if refused, subject identity stays implicit in `outputs[].path` and the model's title/summary).
- **Rejected:**
  - *Read all four from live `state.md` / `advance` at projection time (my old C X9):* Breaks G1 ("pure projection of `phase-records.jsonl`") and produces wrong `bindings` or totals on late catch-up after a subsequent walk enters.
  - *Add `phase_position`, `phase_total`, `is_last_phase` to `phase-records.jsonl` (full B R4):* Leaks fragile UI progress counters into walk control and mislabels `invokes_blueprint` sub-walk endings as finished projects.
- **Evidence:**
  - Tier: primary code · `.claude/workspaces/{landing-pages/blueprints/advertising-landing-page,seo/blueprints/satellite-network-v2,seo/blueprints/live-site-audit}.md` (frontmatter `bindings:` and `extension_points:`, inspected 2026-12-05) and `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` (`invokes_blueprint`, `extension_points`, inspected 2026-12-05).
  - Tier: primary code · `.claude/hooks/infrastructure/walk-receipt.ts` (`WalkReceipt`, inspected 2026-12-05) — already records `bindings: Record<string, string>` to tell walks apart.
  - Tier: lock · `issues/chart/lean-deliverable-record/slots/map-brief.md` (`## Locks`) — warns not to redesign `phase-records.jsonl`, so any request to unhanded `lean-walk-control` must be minimal (`bindings` only) and optional.
- **Pitfalls & removals:**
  - *Catch-up reads stale or foreign `state.md`:* forbid the projector module from importing any `state.md` reader (pure function of `phase-records.jsonl` + explicit `workspace` arg, verified by code review/test).
  - *`is_last_phase` mistakenly wired to billing/emails at N8:* omitting it removes the false trigger entirely.
- **Unasked question:** Does `phase-records.jsonl` also need a parent-walk link (or `caller_walk_id`) for `invokes_blueprint` frames? (Not in v1 — `walk_id` + `blueprint` suffices locally; flag in Fog for N8 if nested walks must group under one client project.)

---

## Q4 · Cited files (reference only vs copy into outbox)

- **Pick:** Reference output files by post-promotion `path`, `sha256`, `bytes`, and `mtime` only — never copy files into the outbox — and record explicitly that pre-N8 files overwritten by later reruns are not backed up by the outbox (facts, summaries, bodies, and chart rows remain self-contained; files send best-effort when their hash still matches at N8).
- **Reason & cost:** Keeps G5 intact and respects `signposts 8a` (lean, no blob store or garbage collection). Copying artifacts into gitignored `.spec/` duplicates large HTML mockups, images, screenshots, and crawl exports before N8 even defines a file-upload API (`old-portal-spec.md` §5.3 never implemented `kind: "file"`). Meanwhile repo-tracked code/SEO outputs already live in git via phase-close commits (`lean-walk-control/forks/advance.md` `## Taken` step vi). Cost: a `.spec/` audit file overwritten by a later rerun before N8 will mismatch its recorded `sha256` and cannot be uploaded for the older record (only the older record's text, header facts, and chart rows remain).
- **Rejected:** Copy client-named attachments into the outbox at projection. Breaks G5, adds disk bloat and retention/GC rules inside gitignored `.spec/` for an unspecified N8 upload flow, and still gets lost with the machine unless `.spec/` is backed up.
- **Evidence:**
  - Tier: primary docs · `/home/ivan/Work/infra/tamdoma/portal/userinput/old-portal-spec.md` (`### 5.3 Resource`, `## 14. Unfinished In The Old Portal`, inspected 2026-12-05) — file uploads were reserved and never built; links and structured data were the only live deliveries.
  - Tier: primary code/lock · `issues/chart/lean-walk-control/forks/advance.md` (`## Taken` 3, 2026-12-05) & `.claude/hooks/infrastructure/step-baseline.ts` (`BLOCKLIST_PATTERNS`, inspected 2026-12-05) — `.spec/` is excluded from git commits while non-`.spec/` outputs are committed at phase close.
  - Tier: named practitioner · Cloudflare Engineering, *"The Agent Development Lifecycle has arrived on Cloudflare"* (2026-08-04) & *"Artifacts"* Open Beta (2026-10-01) (blog.cloudflare.com) — keep durable handoff records lightweight and point at versioned artifact storage rather than copying blobs into control logs.
- **Pitfalls & removals:**
  - *N8 silently uploads an overwritten newer file under an old record's summary:* contract requires N8 push to verify current file `sha256 === outputs[].sha256` before uploading; on mismatch, skip attachment and mark file superseded (never send mismatched bytes).
  - *Operator expects pre-N8 raw files to survive reruns:* state the accepted cost plainly in the chart's `## Taken` and Destination (per B R2).
- **Unasked question:** Should `outputs[]` also record `git_commit` (when the phase-close commit succeeded) or stay strictly on `phase-records.jsonl` fields? (Stay strictly on `phase-records.jsonl` — phase-close commit runs *after* `phase-records.jsonl` append in `advance.md` step vi.)

---

## Q5 · Work outside a walk (changelog, status report, handover, direct runs)

- **Pick (changed sides from my earlier C X7 -> B/D):** Off route for v1 — closed blueprint visits only. Wait until a real run or N8 shows a direct-mode outbox is needed.
- **Reason & cost:** Preserves G1 with zero exceptions (every header comes strictly from `phase-records.jsonl`, no hand-built second header path) and matches `signposts 7a` ("one deliverable record per finished phase") and `signposts-semi-merged.md` ("minimal append-only outbox per closed phase"). Inside blueprint walks, B's R3 solves client changelogs cleanly: the phase note's client summary is the walk's changelog entry, while `cast-draft-changelog`, `cast-satellite-status-report`, and `admin-client-handover` remain kept (G8). Cost: standalone direct runs of those three skills do not emit outbox lines in v1 and will need an additive follow-up (or N8 adapter) if clients later need direct-mode pushes.
- **Rejected:** Add `mode: "direct"` and a `global` outbox now (my old C X7). Breaks G1 by introducing a second hand-built header source with no automated callers, expands v1 schema and test scope for zero current blueprints (all three skills appear in 0 of 14 blueprints), and is easy to add cleanly later if needed.
- **Evidence:**
  - Tier: operator/lock · `issues/chart/framework-lean/slots/signposts-semi-merged.md` (`## Changes from A's draft`, 2026-12-05) & `issues/chart/lean-deliverable-record/forks/signposts.md` (`## Taken`, 7a, 8a, 2026-12-03) — scopes this chart to closed phases with one implementation per job.
  - Tier: primary code · `.claude/workspaces/*/blueprints/*.md` (0 of 14 blueprints reference `cast-draft-changelog`, `cast-satellite-status-report`, or `admin-client-handover`, inspected 2026-12-05) & `.claude/skills/admin-client-handover/SKILL.md` (`## Commands`, `lane: script`, positional args, no walk or `.spec` state).
  - Tier: named practitioner · Oskar Dudycz, *"Start Small, Grow Big"* (event-driven.io, 2026-08-31) — start with one clean event source rather than prematurely generalizing for unexercised flows.
- **Pitfalls & removals:**
  - *Walks ship no client-readable changelog because `cast-draft-changelog` isn't in blueprints:* adopt B's R3 in the note fork — teach the note writer that its client summary is the plain-language changelog entry for that phase (teaching text, not a prose check).
  - *Kept direct skills look dead during `lean-removals`:* keep them named in this chart's `## Destination` keep-list (G8).
- **Unasked question:** When N8 arrives, will direct-mode exports (`cast-draft-changelog`, `admin-client-handover`) push directly via `integrations/portal/` rather than passing through the phase outbox at all? (Likely yes — another reason not to force them into `deliverables.jsonl` now.)

---

## Q6 · Versioning

- **Pick (changed sides -> D G3 + tolerant v1 additions):** Keep `schema: "deliverable-record-v1"` with additive optional fields and tolerant readers (ignore unknown keys) inside `v1`, AND allow bumping to `deliverable-record-v2` when a field's meaning actually changes instead of carrying two fields for the same fact inside `v1`.
- **Reason & cost:** Before N8 exists there are no external protocol consumers that require keeping legacy duplicate fields inside `v1`. Under `signposts 8a` (fix forward, no migration layer, one implementation per job), piling `old_field` + `new_field` into `v1` creates permanent dead weight for a consumer that doesn't exist yet; bumping to `v2` makes semantic breaks explicit and keeps historical `v1` lines self-describing. Cost: future readers that process pre-bump history must branch on `record.schema` (or skip unsupported schema versions with a warning).
- **Rejected:** Additive changes only forever inside `deliverable-record-v1` (forcing a new sibling field on every meaning change, B/C). Violates `8a` by accumulating duplicate fields before any consumer exists, and invites silent misinterpretation if a meaning shifts in place.
- **Evidence:**
  - Tier: operator/lock · `issues/chart/lean-deliverable-record/forks/signposts.md` (`## Taken`, 8a, 2026-12-03) — fix forward, no migration layer, one implementation per job.
  - Tier: named practitioner / primary docs · Thoughtworks Technology Radar Vol. 35, *"Harness engineering at scale"* (thoughtworks.com, Nov 2026 — explicit versioned contracts at module boundaries); Zod 4 docs (`z.looseObject` vs `z.strictObject`, 2026 — explicit tolerant parsing for additive fields); A2A PR 2411 (2026-11-17, noted in `map-rebuttal-D.md`, addresses existing live protocol clients, not pre-consumer local logs).
- **Pitfalls & removals:**
  - *Someone changes a field's meaning silently without bumping `schema`:* state the rule in the contract doc (optional new field -> stay `v1`; changed meaning or removed required field -> bump `v2`) and enforce unknown-schema handling in the reader (done-criterion tests: extra unknown key on `v1` passes cleanly; `schema: "deliverable-record-v2"` is skipped/reported explicitly rather than misread as `v1`).
- **Unasked question:** Should the reader expose a tiny `readOutbox(path)` API that returns `{ records, warnings }` (reporting skipped torn lines and unknown schema versions without throwing) so future N8 callers never silently drop incompatible history? (Yes — prevents silent data loss without turning warnings into crashes.)
