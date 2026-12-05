# Opening map: A

Written before reading map-B.md or map-C.md. Facts come from A's own reads and five Haiku scans (scratchpad notes walk-dup, checks, tests, consumers; reachability report), spot-checked where marked.

## Reachability method

A part is used when one of these reaches it: a blueprint `skill:` line or phase; the orchestrator dispatch rules (`.claude/workflow/orchestrator*.md`, `skill-dependencies.yaml`); a batch slot chosen by `parallel.md` from `_shared/constants/batch-slot-pool.json`; a subroutine route in a SKILL.md manifest; a `framework:verify` chain in `package.json`; or a consumer's `.spec/**/orchestrator/state.md` `blueprint:` field read on GitHub. Grep alone does not prove dead: names are chosen at run time from handoffs. A part is called unused only when none of the six reaches it, and the removal leaf re-checks with the same method.

## Consumer use (N4, GitHub, A's recount 2026-12-03)

49 repos carry `.claude/installed-release` on 27 release SHAs (2026-09-28 to 2026-12-02). Distinct repos per blueprint from consumer `state.md`: local-business-website 18, technical-seo-fix 11, satellite-network-v2 5, national-brand-website 4, advertising-landing-page 4, technical-seo-audit 3, ecommerce-website 3, data-led-pr-campaign 1. Zero: backlink-portfolio-audit, live-site-audit, journey-strategy-audit, client-pitch-presentation (pitch workspace has no consumer). One consumer runs `shopify-simple-store`, which is not a framework blueprint. These feed N1; the operator marks.

## Candidate charts

### M1 scoreboard (first, small)
Today: run records keep stage labels only (`issues/timings.jsonl`, `issues/verify-runs.jsonl`), so 963 of 1,928 red verify runs have no named cause. No walk scoreboard exists. Becomes: verify writes failing test names; one script prints the walk scoreboard (false stops, repair rounds, minutes, tokens) from consumer records and the change-loop scoreboard from issues records. Fork: where walk numbers come from (consumer `.spec` records read on GitHub vs a fresh measured walk per kept blueprint). Pitfall: a red merge cause living in akrogon; removed by filing a seed there (8a).

### M2 removals
Candidates: blueprints with no consumer (pending N1); skills with no reference (admin-satellite-resume, admin-satellite-status) or docs-only (admin-fetchmerge, arch-design-landing-wireframe, meta-create-*, meta-update-skill-subroutines, test-check-batch, test-schema-batch; low confidence, orchestrator.md names some); names with no folder (admin-pre-update-check, meta-mapping, meta-content-coverage); 24 package scripts not reached from verify; one exact duplicate file (json-schema.ts in dev-cf-pages-deploy and dev-cf-workers-setup); `advancePhase` exported with no production caller. Becomes: each removal list per leaf with the reachability record. Pitfalls: a release deleting shipped files reaches 49 consumers (N5); framework:update must remove files (framework-update-clean exists); `integrations/portal/` and cast-* skills have no caller but are kept (7a).

### M3 test estate (operator correction to 4a)
Today: 257 MB fixtures, 8,696 files under `.claude/hooks/tests/fixtures`, 106 MB recorded transcripts; ~95 test files assert doc or source text; 962 test files; 188 `test*` scripts; verify 431 s median, 50% red. Becomes: a few fast headless end-to-end tests per blueprint family, each proving one important outcome on a small seed; deterministic tests only for lint, types, schemas and objective facts; pins deleted; big recordings replaced by outcome-and-invariant goldens. Forks: (1) which end-to-end tests make the set, per blueprint; (2) recorded replay vs live headless run vs both on a schedule; (3) where tests live (one root suite vs per skill). Pitfalls: replays green while live breaks (LESSONS history 2026-11-20); a negative check that never trips; serial defects found only end to end (2026-09-29). Removed by: each kept end-to-end test has a deliberate-break run that turns it red.

### M4 walk control rebuild (6a)
Today: ~10,500 lines in nine files (hook-state-checkpoint 1,817, -core 1,213, -tracking 2,919, skill-completion 1,279, recheck-completion 936, pretool-skill 660, advance-phase 1,366); completion judged in two places; state in `.spec/orchestrator/state.md` (markdown) plus `.hook-state.json`, receipts and handback files; 195 replay cases. Becomes: one append-only record of facts per walk (dispatched, outputs present, phase done) and one pure decide function; completion is a fact (declared outputs exist and parse), never a model guess; one writer. Forks: (1) state store shape (keep state.md, JSON file, or event log); (2) what "phase done" means (declared outputs exist vs a verdict); (3) what stays in hooks vs scripts. Pitfalls: three walk-exits leaves are in flight on these files; consumers mid-walk on old state (fix forward, 8a); replays recorded against old shapes. Research: durable-execution practice records completed actions instead of judging what remains (practitioners-A P6).

### M5 checks by class and the deterministic-code rule (5a, 4a rule)
Today: 28 validators behind the Write/Edit hook, 9 rule files, 53 gate entries in 9 `verification-gates.json`, 79 check scripts; about P 15, O 30, Q 8, F 5, S 15 block sites (approximate). Real blocks recorded in 7 weeks: 134, of which 73 are hook crashes blocking by default (`.git/tamdoma-blocks.jsonl`, spot-checked). Becomes: protection and objective checks stay; proxy-quality and form checks go by class; walk-state checks move into M4. Forks: (1) a hook that crashes: block or let the action pass with a logged error; (2) the protection list (N3); (3) quality calls that today block (keyword-in-title, lexeme denylist, lighthouse floors): model review that reports, or nothing. Pitfall: false passes (83 leaves fixed one); removed by keeping outcome checks by name.

### M6 dev-build-astro and dev-build-emdash
Today: dev-build-astro 21 gate entries, 16 check scripts, 46 subroutines, 1.27 MB markdown, touched by 201 leaves; the same rule lives in SKILL.md, `verification-gates.json` and `post-build-gate.md`. Becomes: one source per rule; text cut by paired runs (3a). Fork: per-lane text cut size and which model slots prove it. Depends on M3 (pins) and M5 (gate classes).

### M7 duplicates
Website blueprint trio 65-74% identical, 12 shared sections (becomes one website blueprint with stated variants, or a base plus overlays: fork); 11 batch writer skills 50-71% identical plus 11 generated slot skills (one batch writer shape, fork: one generic writer fed by the parent kit vs per-lane writers); 28 repeated script basenames in `_shared` and skills (atomic-write x3, halt-codes x4, contracts x4).

### M8 context and hook overhead
16 bun hook commands per tool event; `inject-context.ts` runs 10 page commands per handoff skill and `context-delivery.ts` checks 10 fingerprints (from C's first return, not re-read by A). Fork: progressive disclosure (skill loads its own subroutines by subcommand) vs injected pages. Measured by M1.

### M9 deliverable record and outbox (7a)
One record per finished phase into `.spec/outbox/`; fixed header by script, client summary and body by a model, chart rows optional, client/internal flag. Depends on M4's phase-done fact. Keeps `integrations/portal/`, cast-draft-changelog, report skills, metadata boundary.

## Order (1a)

M1, M2, M3, M4, M5, M6, M7, M8, M9. M1 first because every later chart reports against it. M2 next: cheapest proof. M3 before the rest because pins and slow red verify tax every later leaf. M4 before M5 because walk-state checks move into it. M9 after M4. M7 can run beside M6.

## Fog

- The X discussion the operator meant to share did not arrive.
- Whether `.claude/hooks/tests` should stay the shared home for skill tests.
- Real cause of verify reds until M1 lands.
