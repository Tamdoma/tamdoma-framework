# Handoff review: ia-revamp (autopilot, written and answered by A)

2026-11-15. Registered repo `framework` (/home/ivan/Work/infra/tamdoma/framework). Destination check: `akrogon pull` ok (10 open issues), no seed matches this chart's scope; `akrogon preflight` exit 0 (origin/main a6069248b0); presence check `gaps()` empty for all five drafts; no slug or folder collision in `issues/open` or `issues/closed`.

## Tree
Issue `ia-revamp` (completion owner), five leaves:
1. business-facts-records (no blockers)
2. dataforseo-keyword-commands (no blockers)
3. keyword-research-skill, blocked by 1 and 2
4. competition-read-skill, blocked by 3
5. ia-skill-revamp, blocked by 4, 3 and 1

Route: lifecycle (autopilot offers no direct route; the drafts also need `inputs` and `grants`). Seats: the operator's `slots:` block in ISSUE.md, a: claude / claude-opus-5-5 / high, b: codex / gpt-6.1-sol / high (operator instruction 5a and "Sol 6.1"). No seat question asked.

## Operator choices carried
S1-S21 and the N rows in forks/signposts.md; page-selection, locations, business-facts, page-plan, trust, support hub and IA speed Taken entries, copied verbatim into each design. Leaf review merge: slots/leaf-review-merge.md.

## Grants
- business-facts-records: DataForSEO at most $0.10 / 5 requests (N3).
- dataforseo-keyword-commands: DataForSEO at most $0.50 / 10 requests (N3).
- keyword-research-skill: DataForSEO at most $3.00 / 100 requests (N3); 3 recorded skill runs (N11).
- competition-read-skill: 4 recorded skill runs (N11); www.google.com in the operator's Chrome, at most 50 service + 25 town searches per office per run and 600 result-page loads in all, stop at the first CAPTCHA (E6, N10, S18, S21).
- ia-skill-revamp: 3 recorded skill runs (N11). Needs 5. The 2 more runs are late row N11b, pending.
DataForSEO total $3.60 of N3's $10. Recorded runs 10 of N11's 10.

## Live-run lines (estimates, information only)
- competition-read-skill criterion 2: Buffalo runs one after another in one sitting because they share the operator's single Chrome. Per run at most 3 offices x 75 searches; at the measured 134-198 s per 12 searches (page-selection E1) a full run is about 42-62 min, so the pair is about 1.5-2 h. National and e-commerce runs about 9-14 min each. Worst case: unknown, since the framework records no session timeout for a forked skill run; a CAPTCHA ends the attempt earlier. Machinery: claude-in-chrome in the operator's Chrome, the existing blueprint phase dispatch.
- keyword-research-skill and ia-skill-revamp: recorded capture runs only, every criterion replays committed recordings. No live-run criterion.

## Pre-existing key parts per leaf (information only)
- business-facts-records: `business-info` response shape (P16), both location lists and the shared place names (P31), write gate and user-phase gate (inspected, `business-write-gate.ts`, `user-phase-gate.ts`), create-only lane and halt path (inspected, `admin-add-business-records/SKILL.md`, `halt.md`). Cut: none.
- dataforseo-keyword-commands: keyword ideas endpoint (P34), search volume endpoint (P35), paid-command contract and command pin (inspected, README, `dataforseo.test.ts`). Cut: none.
- keyword-research-skill: P34, P35, P31; `outputs.deliverable_dir` (inspected, `input-manifest.md`); Buffalo `geo-areas.md` (inspected, leaf-review-C 2). Cut: none.
- competition-read-skill: subroutine `agent_type` (P30), forked skill with custom agent (P36), city `uule` (P29), state and country `uule` ignored (P32/P33), `agent:` frontmatter precedent (inspected, `design-variant-batch/SKILL.md`). Human-only prerequisite: Chrome connected, owner operator, observed 2026-11-15. Cut: none.
- ia-skill-revamp: existing checkpoint (inspected, `checkpoint: true` in three blueprints), `keyword-intent` capture steps (inspected, fixture README), architecture rules input contract (inspected; acceptance of the new tree is the leaf's own proof). Cut: none.

## Usage (chart-usage.ts)
chart ia-revamp - operator wait 0.0 min, operator turns 1; A=0, B=46752, C=138186, D=258881 output. outcome partial (A's own usage is unmeasured).

## A's answer
Approve all five leaves and write them now: every criterion has a proof for each key part and fits its grant, except ia-skill-revamp's criteria 9 and 10, which need late row N11b (S11 4a: work inside the framework). A grant raise is operator-only, so ia-skill-revamp carries a `file` input, `issues/chart/ia-revamp/approvals/n11b.md`, and `akrogon next` refuses it until the operator answers. Writing it now, not later, keeps the issue from closing on four merged leaves (`reconcile.ts` `ownerCompletes` counts only folders holding `state.yaml`). It is last in the chain, so the gate blocks no earlier leaf.
