# Final-shape check, chart place-pages, slot C (round: autopilot picks after the opening map, 2026-11-19)

You are consultant slot C for the chart-issues door (A, hc address t1xr). Read-only: change no file except your return file.

## Task

A took one autopilot pick per fork. The proposed final shape is each fork file's "## Taken" section, with mechanisms and contract changes beyond the merged map marked below. Run one focused check: for each marked item, does it build and prove as written against the live code at framework HEAD and the locks? Report only defects: a fact with evidence (path, section, date) and the concrete consequence if built as written. A preference, a simpler alternative or a restated dissent already recorded in a fork is not a defect. Think systemically: name anything a marked item breaks in another stage or another fork.

Fork files (all under /home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/forks/): page-identity.md, office-source.md, child-links.md, area-facts.md, recordings-and-split.md. Locks: seed-decision-709.md, seed-decision-710.md (with A's dated correction under the operator grant), seed-decision-711.md, seed-decision-719.md. Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/forks/signposts.md. Merged map: slots/map-merged.md.

## Marked items

- M1 page-identity 1: `PageBrief` gains `area`; no spec-side copy (prep reads the joined route view, writer gets the area through M2).
- M2 page-identity 2: assembly appends one required topic naming the area to the page brief's `local-area` section, sourced with the section's own computed source; only on pages whose route facts hold `area`.
- M3 office-source 1: correction to #710: `locations/` client_fact ref on a page with no office stops assembly with EVIDENCE_STALE naming plan-units.ts; stem-brief `<office>` on a stem with no office pages reports SOURCE_UNRESOLVED.
- M4 office-source 4: `PageBrief` gains `office`, read by prep and carry from the joined route view.
- M5 child-links 2: carry rows `{to_route, href, anchor_text, keyword, section: child-links}` in plan order; childless page gets its parent row tagged `rel: parent`, merged with the lock-parent link; `inputs.office_type` from the landing's `offices[]`; table form and heading rule in the `child-links` pattern purpose, operator-only; carve-outs in write-content kit/contracts.md and units/custom-page.md.
- M6 area-facts 1: Step 5b place rules keyed on brief `area` / `office`; office-without-area covers its office's city.
- M7 area-facts 2: no fixed quota; single-place units round-robin until exhausted; multi-place one per place; `unit_id` order; unknown single place exits 1.
- M8 area-facts 3: prep model writes `service_entries: {<entry id>: <service>}` per place in the allocation request, recorded in the AREA FACTS block; allocator restricts such entries to that service's units or units with no single service.
- M9 area-facts 4: a place's folder row goes to at most one unit across requested and held specs.
- M10 recordings-and-split: stage 6 re-record deferred to claims-need-a-record, which gains blocked-by on the #710, #709, #711 leaves; #719 leaf re-records client-voice-spine local from S4 and SAB S2 under its own grant; four standalone issues with the blocked-by edges listed there.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Reads name sections and never line ranges.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/slots/final-check-C.md, under 60 lines: one line per marked item, either "M<n>: holds" or "M<n>: defect: <fact, evidence, consequence>".

Then run: hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/place-pages/slots/final-check-C.md"
