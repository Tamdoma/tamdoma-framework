# Brief: wireframe-evidence

## What

Deterministic scripts under `.claude/skills/arch-create-wireframe/scripts/` turn IA's saved Google reads and competitor marks into capped, countable evidence. No model runs in this leaf.

- Parse list: per read, the IA-marked real competitors in positions 1-10 and 11-20, each side capped by a named default; URLs deduplicated before submission while keeping every read and position reference; omitted ranks at the cap written to the run log. A read with an unmarked saved position is refused, naming the read.
- Fetch: the existing `bun run integration dataforseo content-parsing` command, reusing saved responses.
- Digest per page: the script decides `usable` from content; ordered headings, words per heading, a capped excerpt and text-countable flags (question heading, step heading, `table_content`, price pattern). The digest the model will read carries an opaque page id; position and mark stay in a separate script index.
- Counts: given a per-read topic map (topic per opaque heading id), a script joins rank and computes per topic the usable counts on each side, `punished` (at least 5 usable each side, 0 usable winners in 1-10, at least 60% of usable page-2 pages), `inconclusive` (fewer than 5 usable on either side) and `not_offered` (the topic's service matches no record offering in the business folder, `facts/services.yaml` aliases included; a `never_page` service counts as offered; absence of a page is never evidence). Every count shows its denominator.
- Thin: a read with fewer usable marked competitors in 1-10 than `thin_min_usable_page1` is listed as thin.
- Settings: `arch-create-wireframe/data/wireframe-defaults.json`, value and source per key; the defaults check refuses a per-side cap below the punish floor.
- Files (data-format G9, G7, FS3): evidence outputs are YAML in their own folder `deliverables/architecture/evidence/[project]/`, raw content-parsing JSON kept beside them; reads come from the competition `report.yaml` list through its parser; marks join by read id and position; every evidence YAML refuses an unknown key naming wireframe evidence; count flags keep their names. (A,B,C,D)

Consumes: from ia-skill-revamp, geo page entries naming their parent office and the one borrowed read, that office's home read (read-scope F10) (A,C,D); from ia-skill-revamp, per-read competitor marks over every saved position 1-20 (its What: "marks real competitors in each saved read") and the page plan, as re-recorded by ia-page-detail-drop, which records a mark for every saved position; from competition-read-skill, the saved reads with positions 1-20; from business-facts-records, the record offerings (business folder service records) and `facts/services.yaml` aliases and exceptions.

## Why

Wireframing must rest on counted competitor evidence with named defaults, and the model must decide from small digests, not raw pages (signposts S1, S5, S8, S10, S15).

## Done-criteria

1. On the committed reads and marks of the Buffalo office's reads (city Buffalo: its home read and up to 10 service reads, read-scope F3/F4) in the Buffalo fixture, (A) the parse list holds each read's marked competitors per side up to the cap, each URL once with all its read and position references, and the run log names the ranks omitted at the cap.
2. A read with an unmarked saved position is refused with the read named.
3. That parse list's content-parsing responses, recorded once under the grant and committed, produce digests with the fields above; a page whose parse holds no main content (the P28 Cloudflare case) is `usable: false`; no model-read digest holds a position or mark key.
4. The counts script marks a topic `punished` only when all three thresholds hold, `inconclusive` when either side has fewer than 5 usable pages, and `not_offered` per the rule above, each shown on hand-written known-good and known-bad topic maps, including an offered `never_page` service that is not `not_offered`.
5. Every threshold and cap is read from `wireframe-defaults.json` with its source; changing a value changes the outcome; a per-side cap below the floor is refused; `thin_min_usable_page1` cites the Buffalo recorded counts that set it.
6. One national and one e-commerce synthetic-fixture read, from committed marks and one recorded content-parsing batch each, produce digests and counts.
6a. It commits the Buffalo scope: the pages of the Buffalo office reads wireframe-evidence parses, every page with no read of its own (pages past the office read cap and CAPTCHA-skipped pages), and the Buffalo office's geo pages, which borrow that office's reads; cut from the re-recorded Buffalo page plan and committed by wireframe-evidence. (A, F8, F10)
7. The evidence stage of the IA spine passes on the Buffalo scope and both synthetic fixtures.
8. The evidence YAML files sit under `deliverables/architecture/evidence/[project]/`, an evidence file with one unknown key is refused naming wireframe evidence, and a saved content-parsing response with vendor keys outside the shape still parses. (A,B,C,D)
