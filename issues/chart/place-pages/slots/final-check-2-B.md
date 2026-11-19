# Second final-shape check, chart place-pages, slot B

Evidence read 2026-11-19 at framework HEAD. Framework paths are relative to `.claude/`.

- page-identity 1 (`PageBrief.services`): holds.
- page-identity 2 (AREA_SECTION_MISSING widened to stems with an `area` page): holds. Both recorded Buffalo stage 6 sets keep their 16 area pages on the `location` stem, which has `local-area` (`hooks/tests/fixtures/ia-spine/wireframes/buffalo/{run,first}/deliverables/architecture/evidence/buffalo/route-facts.yaml` and `.../wireframes/buffalo/_section-source-map/location.yaml`), so the replays pass without a re-record.

- office-source 1 (own halt message): holds.

- child-links 2, first line (carry drops existing rows): holds.
- child-links 2, second line (`inputs.office_type` only with `office`): holds.
- child-links 2, third line (one table line, no `|` in the purpose): holds. `PATTERN_ROW` takes the third cell as `[^|]+` (`skills/arch-create-wireframe/scripts/wireframe-scripts.ts`).
- child-links 2, fourth line (tag defined in `writer-brief.md` §7): defect: `writer-brief.md` is the writer's model-facing input, and §7 "Structural outputs" exists (`skills/write-content/libraries/writer-brief.md`). Signposts 4a says a model stage whose model-facing input a leaf changes is re-recorded by one real run under the leaf grant (`issues/chart/writer-follows-spec/forks/signposts.md` Question 4). recordings-and-split gives the #711 leaf only the deferred stage 6 re-record. Consequence: the #711 leaf changes writer input with no writer recapture and no grant, so the client-voice-spine writer recordings (`hooks/tests/fixtures/client-voice-spine/website/README.md` Recapture, cases `happy`, `stop`, `neutral`, `refine+repair`, `rewrite`) are stale under 4a when it lands. Fix inside the pick: name the recapture and its grant in the #711 leaf, or record that this one-line change is deferred to the writer chart's #722 leaf, which already edits `writer-brief.md` and waits on a paid grant.

- area-facts 1 (office without `area` covers every scope place of that office): holds. Scope `location` equals the office slug in Buffalo (`buffalo-ny`) and in the fixture (`summit`).
- area-facts 2 (no exit, single-place units draw first): holds.
- area-facts 3 (exit 1 on a key held by no requested unit): defect: in Rewrite Mode the request names only the selected units (`skills/write-content/subroutines/prep/extract-unit-specs.md` Step 5b item 3). A rewrite of `/bed-bugs/alden-ny` covers Alden. If the model tags an Alden rat entry `rats`, no requested unit holds `rats`, and the allocator exits 1 on correct input. If the model leaves that entry untagged to avoid the exit, it is free for the bed bug unit, which is the wrong-service case #719 reports. The same exit fires in a full prep for a service the business offers that has no page in scope. Fix inside the pick: check keys against the `services` of every page brief (the allocator can read them all, as it already reads every spec for held ids), not against the requested units.
- area-facts 4 (`EXHAUSTED` per covered place with no row): defect: correction 1 makes every office-level unit cover all its office's places and want one row per place. On Buffalo that is about 13 units times 17 places, about 221 rows wanted from about 170 entries (`shared/business/facts/local.md` in the Buffalo `.spec`, 9-12 entries per place), with own-place pages drawing first. Each hub ends with a few rows and prints one `EXHAUSTED` line for each remaining place. Consequence: on a normal full prep the block holds on the order of 150 hub lines, and the lines that matter (a town page with no row) are buried in the "only shortfall signal". Fix inside the pick: print the line for a unit that holds no row at all, or for single-place units only.

- recordings-and-split 1, first line (rebuild fixture wireframe inputs, recapture from S1): holds. The rebuild needs hand-written sidecars, since sidecars are model output. Pages with no read need no cards.
- recordings-and-split 1, second line (`first/` regenerates with `run/`): holds.
