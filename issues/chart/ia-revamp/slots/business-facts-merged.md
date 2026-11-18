# Merged notes: business-facts

Sources: A's notes and proofs P8-P16 (fork Findings), business-facts-B.md (with addendum), business-facts-C.md (with addendum), business-facts-D.md (note 1 folded in), 2026-11-15. D carries extra weight per operator.

## Proofs after note 1 (A)

- P15: bare brand name with each branch's city location code returns the Buffalo office twice ($0.0108).
- P16: keyword "<brand> <city>" (and "<brand> <street address>") returns each branch with its place id: Niagara Falls ChIJ3a5HS-inX4YRMlaEWHsHPAE, Sanborn ChIJC1rJs2Bj04kRrj0aPmFfn_U ($0.0162). Sanborn's listing has no address. Every listing carries phone and its website URL (Sanborn `.../locations/sanborn-ny/`, Niagara Falls `.../locations/niagara-falls-ny/`), matching the records' phones. This is D's requested proof; it passes for name+city, and D's address guard alone fails on Sanborn.
- GBP share links resolve to a Knowledge Graph id only, no place id (free).

## Q1. Source of secondary categories

- 1a. Existing `business-info` proposes, operator confirms (A, B addendum, C addendum, D). First read keyword "<brand> <city>" with that office's location; later reads `place_id:<id>`; all offices in one `--input` batch with one `--max-cost`, fingerprint reuse at $0. One call returns place id, cid, primary, secondaries, phone, website URL, is_claimed. $0.0054 per office, about 6 s. No new part. Run during `info-gathering` (C,D), where agent business writes are allowed (`hooks/validation/business-write-gate.ts`, reason `info-gathering`) (D). Operator confirms labels against the owner dashboard; dashboard wins on dispute and is the fallback source (B,C,D). Only `my_business_info` strings are used for labels: primary differs by endpoint (P14) (C,D).
- Identity guard against the wrong listing: address equals record (C,D); phone plus website URL (A, after P16 shows hidden addresses).
- Rejected: operator hand-copy as main path (B's first pick, withdrawn in addendum); new `business-listings` command, one $0.013 call finds all offices but adds a command and is a database not live Google (B alt, C, D fallback only); Maps SERP command (A,B,C,D: new command, competitors not needed, labels differ); Google owner API (B,C,D: OAuth, no integration, new mechanism); browser extensions or page source (C,D: not scriptable, broke before); model inference (all, S1).
- Practitioners: Claire Carlile (BrightLocal, Whitespark): secondaries not shown to normal users, read by tools (C,D); Joy Hawkins (Sterling Sky): use all 10 slots, added categories moved rankings (B,C,D); Liz Eisworth (SangFroid): categories in Maps page data (C).

## Q2. Record form

- 2a. Two standalone YAML files at exact paths: GBP profiles keyed by `locations/` folder name (place_id, cid, primary_category, secondary_categories, source, retrieved_at, confirmed_by, confirmed_at), and service page marks keyed by `services/<stem>.md` (page true/false, confirmed fields) (D). Reason: exact dependency keys (`workflow/skill-dependencies.yaml` `shared_business_mode: exact`), create-only record lane can create new files on a project past info-gathering, existing prose untouched, pattern `legal/privacy-context.yaml` pinned as `privacy_context_path` (D). Path caution: a YAML beside the `locations/<slug>/` folders may trip readers that list folders; `facts/gbp-profiles.yaml` avoids it (D PF2.1).
- 2b. YAML frontmatter added to each existing `locations/<slug>/info.md` and `services/<pest>.md` (C), pattern `check-purchase-facts.ts` `recordFacts` and `local-facts.md`. Cost: edits to 15 existing Buffalo files that no skill may make (create-only, `BUSINESS_RECORD_EXISTS`); first fill is the operator's own edit (C P5); no exact dependency key per file (D).
- 2c. Separate structured markdown records with frontmatter (B), close to 2a.
- Rejected: `## Facts` bullets (all: no parser, empty vs missing indistinct).
- Shared: confirmed empty list `[]` differs from absent; absent halts IA (B,C,D). Stored once, never also in prose (B,C).

## Q3. Profit filter

- 3a. Operator marks every service before IA, during info-gathering; IA halts naming unmarked services; no default (A,B,C,D). Reason: margin is a client fact; IA is `context: fork` and cannot ask (`workflow/orchestrator/interaction-checkpoints.md`, Mid-Execution Question Protocol) (D); the IA checkpoint only approves or respawns a finished tree (C,D). Existing halt patterns: `workflow/orchestrator/halt.md` Missing Business Records, `MISSING_BUSINESS_DATA` (D), `HALT: MISSING_INPUT` (C).
- Rejected: IA proposes at its checkpoint (all); default wanted (C,D).
- Fixture gap: `goals/audience.md` Unknown "Highest-value pest services to prioritize" (D); rodents vs mice/rats files (C E13).

## Where slots differ

- R1. Record form: two standalone YAML files (D) vs frontmatter in existing files (C) vs separate frontmatter markdown (B).
- R2. Identity guard: address (C,D) vs phone plus website URL (A, P16).

## Open questions raised

- Offices with zero or junk secondaries (Buffalo none, Niagara Falls none, Sanborn "Service establishment"): zero locks, or the client adds categories first; generic categories never become H2 (D F1, Q1.q2, PF1.5).
- Page-plan join keys: a `gbp_landing_page` entry must name its office folder and a service entry its service stem for the checks (D F2).
- Which wins when a `page: false` service is also a secondary category (D Q3.q2); what a `page: false` service shows on the site (D Q3.q1).
- Per-office marks (C Q-G, D Q3.q3); canonical service list (C Q-E).
- Refresh after the client edits the profile; create-only lane cannot update (B,C,D).
- New location with no GBP yet (C Q-B).
- IA "Ask" steps (PLB-3, SAB-4, business type) cannot run in a fork skill (D Q3.q4): ia-speed fork.
