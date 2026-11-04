# Merged opening map (A, B, C)

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md, each written blind. Tags name the seats whose own map says the point.

## Verification

- No report is already fixed at HEAD 9699844869 (A,B,C).
- #506 worse than reported: string prices coerce to 0 into the spend cap, purchase-approval.ts:255-256 (A,B,C). Legacy lane shares the parser, register-legacy-domain.ts:12,44 (C).
- #507 worse: exhaustion returns ok:true timeout, purchase-approval.ts:308-310 (A,B,C). Provider docs show result.state and decimal-string prices (B, P-tier developers.cloudflare.com).
- #509 wider: 9 subroutines carry [satellite, pitch] (C); the selected receiver per-site causes the block, subroutine-registry.ts:294 (A,B,C).
- #511: deploy-core.ts writes plain DONE for per-site/per-pitch too, :390,:500,:522,:581 (A, C asks). No shared log-facts writer exists; verify-network.ts:2633 inlines frontmatter (A, C).
- #512: STATUS already shows name beside domain, render-site-table.ts:15 (B).
- #513: SubagentStop hook timeout 8 s, settings.json:218-226, caps any lock-timeout raise (C). Trailing attributed attachments make terminal null, effort-evidence.ts:494-585 (A,B,C).
- #514: replay judges the frozen suspended snapshot, recheck-completion.ts:348-352; later stop events do not store their own tasks, hook-state-tracking.ts:1596-1612 (A,B,C). Current-phase records are prune-exempt, hook-state-tracking.ts:481-495 (B,C).
- #515: purchase still refuses without approval and caps, so the harm is a stranded walk, not spend (A,B,C).
- #518: planned domain from preferred_name, init.ts:284-291 (A); config_hash also seeds draws, site-draws.ts:682 (B,C).
- #519: ids are pass-through only; only generation.body_sha256 is read (A,C).
- #520: site audits run serially, render-sites.ts:725,807 (B, A medium confidence). Website gate has best-of-three, verify-lighthouse-floor.js:26,112-136 (A,B,C).

## Systems model (agreed core)

- Stocks: hook-state size (A,B,C); open dispatch records that should be closed (A,B,C); networks in a state with no legal exit (A,B,C); sites whose name and domain disagree (A,B,C); frozen plan values (C, B as S4); consumer-local patches and scratch drivers (A); fabricated evidence (A,B,C); false-confidence fixtures (C, B as R6).
- R1 bloat: bigger state -> longer whole-file rewrite under lock -> lost stops -> more stuck records, prune-exempt -> bigger state (A,B,C). B: the size-to-timeout link is inference needing a stress trace.
- R2 assumed-shape testing / duplicated contracts (A as B3, B, C).
- R3 no-correction trap: frozen values -> late discovery -> hand edits -> tighter freezing (A as R2/R3, B L7, C R3).
- R4 Lighthouse load rerun loop (A,B,C).
- R5 fabrication by requirement (C, B L10, A S6).
- B-loop completion replay is the designed drain of stuck records, broken twice (#513 terminal rule, #514 frozen snapshot); both backup drains sealed by log-collision and open-record refusal (A,B,C). Highest single leverage (A,C; B ranks it 3rd).
- Human gate holed by generic approve (A,B,C) and missing name check (A,C).

## Destinations and ranks

| Destination | Seeds | A | B | C |
|---|---|---|---|---|
| dispatch-close | 513, 514, 511 tail | 1 | 3 | 4 |
| network-deploy route + log | 509, 511 | 2 | 2 | 3 |
| renderer-purchase | 506, 507, 508 | 3 | 1 | 1 |
| lighthouse-repeat | 520 | 4 | 5 | 5 |
| gate-owner | 515 | 5 | 4 | 2 |
| site-identity | 512, 518 | 6 | 6 | 6 |
| live-redeploy | 517 | (in deploy) | 7 | 7 |
| evidence-provenance | 519 | 7 | 10 | 9 |
| content-unit-lifecycle | 516 | 8, off route | 9 | 10 |
| pre-462 redraw | 510 | 9, off route | 8 | 8 |

## Forks (options with tags)

- scope: all ten (B,C) vs eight with 510 and 516 off route (A). Purchase needs a Cloudflare token for its read-only proof (A,B,C).
- dispatch-close: replay judges current evidence, skipping only trailing non-message entries and letting a later terminal stop plus handback supersede the suspended snapshot (A,B,C). Add per-shell exit records (C), correlate completion notices to the exact launch (B), make a lost SubagentStop loud and retried once (A). Bound the state/lock later or from a trace (A,B,C); raising LOCK_TIMEOUT alone rejected (A,B,C).
- deploy route + log: a real per-network subroutine and route (A,B,C) vs widening enums (rejected A,B,C) vs SKILL.md as single enum source (C: end state, not now). One log-facts writer beside the parser (C), every script-written log in the skill (A); no invented units (B).
- live-redeploy: make existing states reachable, audit writes audited and purchase no-op writes domain_ready (A,C) vs edit-only update cycle (B) vs preflight accepts live (rejected A,B,C). Stop renaming 09-deploy on a preflight halt (A,B,C).
- gate-owner: phase metadata naming the approving skill, read by the hook (A, C if one field, B owner at the transition boundary) vs hard-code (C fallback). Cover SKIP and aliases (B); state behavior for other replies (C).
- site-identity: derive name from domain when no override (A,C) vs operator-chosen pair through the existing override (B) vs final-gate check only (rejected B, backstop C) vs replace-domain command (B for existing, C only if needed). Existing networks drift-locked (A,B,C). Word split unreliable (B), needs a deterministic rule (C).
- evidence-provenance: delete ids from the draft and schema (A,C) vs framework-attributed stamp plus substantive review (B). No uniqueness hard-fail on rationales (B,C).
- lighthouse-repeat: repeat failing pages up to 3, judge best (A,C, LESSONS.md:3) vs fixed aggregate over bounded runs (B, Lighthouse variability doc). Record every attempt; planted slow page still fails (B,C).

## Differences to settle

- Rank of dispatch-close vs purchase and gate (all three differ).
- 510/516 in or off route (A vs B,C).
- Identity mechanism (A,C vs B).
- Redeploy mechanism (A,C vs B).
- Evidence mechanism (A,C vs B).
- Lighthouse rule (A,C vs B).
