# Pull handoff, merged notes

Read 2026-10-12 at main 1b8d3a437. S = `.claude/skills/test-audit-backlink-portfolio/`, R = run folder.

## Q1: how analysis gets the pull (slots differ)
- (A) Rebuild at analysis from raw CSVs plus manifest; drop `backlink_pull_result` as pull output and analysis input. Reason: no second copy, nothing to version. Cost: rebuild per analysis run.
- (B) Persist one versioned result at successful pull completion (`R/backlink-pull-result.json`), analysis schema-parses it once, refuses missing, invalid or identity-mismatched files with no fallback rebuild. Reason: the manifest is mutated by later phases, so a rebuild can differ from what pull saw; freezes the evidence analysis consumes. Cost: one intermediate artifact, a versioned schema, excluded from the promoted pack.
- Both reject passing the object inside the handoff (the #227 workaround) (A,B).
- Gaps any option must close at the producer (B): `pulled_at` has no writer; API competitor brand from SERP title is never fetched (`ahrefs-pull.ts:146`); competitor host must come from recorded identity, not reversing a folder slug (`verify-canonical-pull-fixture.py:229-236`); partial competitor folders (`run-ahrefs.ts:429-455`) keep the existing missing-file refusal.

## Q2: scripts (A,B)
Normalize, classify and cluster become shared deterministic functions called by the real phase scripts and their proofs. Target `R/classification.csv` and `R/cluster.csv` are declared writer outputs that promotion maps (A,B). Competitor processing never overwrites target CSVs (B). Not in reporting or promotion (B).
Closure needed before code (B): the generic phrase list is not closed (`anchor-classification.md:61`), stripping is prose-only (`libraries/free-text-stripping.md:20-30`), matching boundaries unspecified. Counts: smoke writer weights by links, canonical fixture counts rows (`verify-canonical-pull-fixture.py:447-465`); B recommends link-weighted. cluster_signature is SHA1 of normalized label plus sorted members (`libraries/run-diff-contract.md:75-88`), not the smoke helper's label (B).

## Q3: prior-pack reads
- (B) The diff parses four prior files: findings.json, classification.csv, cluster.csv, competitor-benchmark.csv (`verify-diff-fixture.py:139-140,167-195`); diff.json is checked for presence only and is dropped as a read. The pack stays nine (promotion-layout Taken).
- (A) wrote that the fixture requires the same files plus the toxic summary; corrected by B: the fixture requires five names including diff.json and parses four.
- Diff runs before findings-consolidate (`whole-skill-analysis.md:63-64`) yet asks for current findings: diff takes pre-consolidation values, then findings is written with the run diff (B).
- Fixture findings fields differ from the real writer (`findings-consolidate.md:83-95` vs `verify-diff-fixture.py:88-92`); the reader follows the producer schema (B).
- Toxic tail: fixture uses topicality findings, prose pins raw/toxic-links-summary.json which has counts and no domain list (`toxicity-tiering.md:92-99`), and the flat pack has no raw/ (B). Belongs with disavow-scope.

## Evidence
better-than-training, repo source above, 2026-10-12 (A,B). No recorded real Ahrefs pull in the framework repo; the canonical fixture is synthetic (`S/kit/fixtures/canonical-pull/INDEX.md:3`) (B). Real API-mode runs exist on this machine in client repos: `United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z/raw/` (target plus 6 competitors) and `Robert B Payne/seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z/raw/` (target plus 3), 1,500 target data rows, 10,417 and 5,324 rows across target and competitor CSVs (B), manifests `input_source: ahrefs-api` (A, read 2026-10-12).

## Pitfalls
- Script and verifier implement different rules: proof calls the production functions; fixtures supply inputs only (A,B).
- Target rows change between discovery and reporting: same functions and recorded vocabulary in both phases (B).
- Proof on invented provider shapes: API-mode proof needs a real recorded pull under systemic 3a (A,B).
- Second run passes only with fixture-added fields: promote a real first pack, run the real diff for a second audit (B).

## Open questions
- May a real client pull be copied into the framework repo as a test recording, and in what form? (A)
- Do classification and cluster counts mean links or distinct anchors? (B)
- Which domain set defines toxic tail? (B, for disavow-scope)
