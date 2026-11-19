# Ingest runner (#701)

## Question

Q1. What does a deterministic ingest script decide, and what stays with the model?

Q2. How is it proven without a paid recording?

### Carries

- Signposts 2a to 7a. Hard limits: no paid calls without an operator grant row. A model's judgment is never replaced by a count or text match. N2 and N9: no paid recording is foreseen, and one found later is a late find.
- Closed leaf issues/closed/seo-crawl-exports/: the registry `Export Selector` declarations and the completeness preflight.

## Findings

Merged notes: slots/map-merged.md. Rebuttals: slots/rebuttal-{B,C,D,E}.md.

- Reproduced by inspection at HEAD (A,B,C,D,E). `spider-findings-ingest.md` Process steps 3-8 are agent work. `lib/ingest-registry.ts` parses 30 rows (patterns, selectors, required and optional columns) for the preflight and the drift test only (B,D,E).
- The committed `01-ingest` recordings show the agent writing, repairing and deleting its own ingest script (`kit/fixtures/recordings/modernmedicalfl-g2b-full/01-ingest/transcript-child.jsonl:127,134,208`, B). Their packs disagree with each other in envelope and ids (C,E). Preflight-stop recordings produce no pack (B).
- Every recording case is one seo-analysis session that holds both `findings.json` and, for successful runs, `remediation-plan.md`. `ingest-recording.test.ts` replays the triage output of `triage-rule-edges` (orphan collapse, the 70-160 description bounds), and `stop-recordings.test.ts` replays agent stop behavior (C,E).
- Consumers: `select-technical-pack.ts:58-67,89-96` reads `provenance.target_host` and records the file sha256, `service-page-coverage.ts:391` reads `page_inventory`, and triage reads the evidence (B,C,D,E). `docs/consumer-design-notes.md:14-54` documents the provenance and the URL, relationship and site shapes (B).

## Taken

A's pick under full autopilot, not operator words: `1a 2a`.

- 1a. One script, `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts`, runs discovery, the completeness preflight, every registry handler in registry order, then the page inventory and sitemap membership mappers through their existing code, and writes `findings.json`. It reads patterns, selectors and columns only through `lib/ingest-registry.ts`. The script's handler code is the only description of what each handler emits: the registry's `Extraction Notes` column is cut, and the table keeps matching data only. Handlers emit literal facts only: cell values, lengths, counts and duplicates by exact value. "Placeholder text", "thin content", "dead-end candidates", "obvious AMP patterns" and any other note that needs judgment leave ingest and stay triage's call. The envelope and finding shapes follow `docs/consumer-design-notes.md` and the Finding Model, which the ingest Output section names as the one definition. Output order and bytes are stable for the same input, because `select-technical-pack.ts` hashes the file. Process steps 3-8 shrink to the one command. The same leaf cuts the stale "`Internal:All` `Inlinks` is 0" orphan wording in `spider-findings-ingest.md` (the `sitemaps` row and the Sitemap membership section) and in `spider-findings-triage.md` (the two `sitemap-membership` orphan rows), names the mapper's `sitemap_only_orphan` fact instead of restating a rule, and rewrites or deletes the pin at `integrations/tests/seo-spider-subroutines.test.ts:408-412` under 4a. Decided by the model-choice rule and signpost 3a (one source). Rejected 1b: scripting the fuzzy notes swaps judgment for text matches.
- 2a. The script is proven on the committed bundles (`kit/fixtures/modernmedicalfl-g2b-full`, `triage-rule-edges`, `internal-all-robert`) and through the existing mechanical consumers. Expected values are computed from the raw CSV cells, never from a recorded pack. The recordings and their tests stay untouched as triage and stop-behavior evidence. They are not ingest proof. The leaf report states what stays unproven: that the seo-analysis agent calls the script, and that triage reads its output well. A re-record under the new instructions needs an operator paid-recording grant, recorded for the operator. Decided by speed and price. Rejected 2b (retire the recordings): it deletes the only triage replay proof. Rejected 2c (park for a grant): it blocks three unrelated leaves.
- Pitfalls removed: evidence keys triage reads change silently (one envelope definition, and the leaf names each consumer it keeps); freezing agent mistakes (expected values from raw cells); a second extraction spec in prose (Extraction Notes cut).
- Standing dissent: D would retire the recordings, because a kept recording is a comparison against a pack no script produced. A keeps them as triage evidence only.

Correction 2026-11-18, A's, adopted from the final-shape check (slots/final-check-{B,C,D,E}.md), binding over 1a and 2a's wording where they differ:

- The script replaces the whole Process call sequence, steps 2 to 10, with one invocation. It runs the completeness preflight first by spawning `check-ingest-input-completeness.ts`, keeping its PageSpeed-ranking side effect. On exit 1 it prints the incomplete report verbatim, writes no pack and exits non-zero. On exit 2 it reports and exits non-zero. Discovery runs after the preflight, so it sees a newly written `pagespeed-ranked.json` (B,E).
- Envelope: the script writes a root object with exactly `provenance` (`target_host` per the Finding Model) and `findings`. The two mappers add `page_inventory` and `sitemap_membership` through their existing code. No other root key. Findings carry `handler`, `category`, `source_file`, `evidence` and the shape fields of `docs/consumer-design-notes.md` Finding Shapes, and no `id`, because no consumer reads one (D grep). The ingest Output section states this once (D,E).
- Before `Extraction Notes` is cut, `### Saved Reports` gains `Required Columns` and `Optional Columns`, and `structured-data-detail`'s columns (`Address`, `Issue Severity`, `Issue Message`; optional `Name`, `Format`, `Validation Type`) move there, so `parseIngestRegistry` returns them (C).
- Every ingest-prose pin in `integrations/tests/seo-spider-subroutines.test.ts` (including `:172`, `:184`, `:236-238`, `:276`, `:298-308`, `:408-412`) and in `test/seo-findings-ingest.test.ts` is in scope for rewrite or delete under 4a (C,E).
- `test/ingest-recording.test.ts`'s header comment is rewritten to say the recordings are triage and stop-behavior evidence taken under the earlier instructions, and that a re-record needs an operator grant (D).
- Bundle expected values exclude the mapper-owned sections (`page_inventory`, `sitemap_membership`), which stay proven by the mappers' own tests, so the orphan leaf and this leaf can land in either order (E).

### Proof K2

- operation: observe the registry parser, the completeness preflight CLI's exits and the prose pins the leaf rewrites
- command: `bun -e` calling `parseIngestRegistry("subroutines/validation/spider-findings-ingest.md")`; `bun .claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts --manifest-path <scratch copy of triage-rule-edges>/manifest.json`, then again with `raw/all_inlinks.csv` removed from the copy; `bun test --isolate integrations/tests/seo-spider-subroutines.test.ts`
- inputs: committed `triage-rule-edges` bundle copied to the session scratchpad
- identity: local user, no credentials
- version: framework HEAD e2592cf56, Bun 1.4.4
- date: 2026-11-18
- result: 30 registry rows; `structured-data-detail` returns `requiredColumns: []` and `optionalColumns: []` (C's finding confirmed). Preflight on the complete copy printed `{"complete":true}` and exited 0. With the link export removed it exited 1. The pin file passed 24 tests.
- cleanup: scratch copies removed, `git status` clean for `.claude` and `integrations`
- limits: proves the preflight's exits and the parser's current output only. Whether the seo-analysis agent calls the new script and whether triage reads its output well stay unproven (no paid re-record).
