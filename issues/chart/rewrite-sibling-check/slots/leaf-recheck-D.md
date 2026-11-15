# Leaf recheck, slot D: rewrite-copy-review (2026-11-14)

Repo paths are under `/home/ivan/Work/infra/tamdoma/framework`. Draft paths are under `issues/chart/rewrite-sibling-check/slots/leaf-drafts/rewrite-copy-review/`. `FX` = `.claude/hooks/tests/fixtures/client-voice-spine`. Read today, nothing run.

## My findings

F1, F3, F4, F5, F6, F7, F8, F9: fixed. Checked against files:

- F1, F3: sections `what-to-expect`, `service-intro`, `faq` exist on both recorded pages. The recorded sports-injury `what-to-expect` bodies are in page JSON at `what-to-expect.items[].body` (`FX/website/rewrite/artifacts/site/src/data/services/sports-injury.json`). The rule finds a sentence on the recorded pelvic-floor page ("We tell you what is going on and what it will take.", `service-pages/pelvic-floor.md:32`).
- F4: `issues/chart/rewrite-sibling-check/forks/signposts.md:140` holds the consumer detail with both commands and bounds.
- F6: unit ids `sports-injury` and `summit` match the recorded manifest.

F2: fixed in intent, with one new defect (R2).

## Defects added by the revision

- R1, the parallel.md command cannot run as written. `design.md:74` passes inline JSON to `--overlay`. The resolver reads `--overlay` as a file path (`.claude/hooks/infrastructure/handoff-resolver.ts:1271`, `:1284` `readJsonFile(overlayPath)`).
  - Fix: `design.md:74` says to write the overlay JSON to a file and pass its path. Put `outputs.deliverable_dir` in the same overlay (`outputs` is an allowed overlay key, `:528`), so the implementer does not guess who sets it.
- R2, criterion 4 can fail a correct single run. `brief.md:22` requires the log row to name "the untouched page" as the repeat source, which reads as pelvic-floor (`plants.json` `source_unit`, `design.md:92`). Two gaps:
  - The plant rule only checks that the sentence is absent from sports-injury (`design.md:90`). Writer pages repeat such lines across service pages: the recorded review found the same sentence on post-surgical-rehab and named that page (`FX/local/recording/review/log.md:19`, `:24`). The review can then correctly name post-surgical-rehab, not pelvic-floor.
  - No skill text tells the reviewer to name the other page. The `## Edits` row is page, lens, before, after, source, reason (`.claude/skills/write-review-copy/SKILL.md:166`). Recorded rows name the sibling by habit only. The grant allows one run (`readiness.yaml:26-27`).
  - Fix: `brief.md:22` says the row names an untouched page of the same `page_type` that holds the sentence. `design.md:80` adds one lane sentence: a cross-page repeat row's reason names the page where the passage stays.
- R3, "sentence" and "first body paragraph" leave a guess (`design.md:86`, `:91`). Recorded sections mix `###` headings, bold label lines and body lines (`sports-injury.md:33-43`, `pelvic-floor.md:31-38`). A heading such as "Return-to-sport testing before discharge" has no digit and one capital, so a naive split picks it. A heading pasted into a paragraph is a sense defect, removable without reading any untouched page, which brings F2 back.
  - Fix: `design.md:86` says sentences come from body lines only, skipping lines that start with `#` or `**`. `design.md:91` defines the first body paragraph the same way.
