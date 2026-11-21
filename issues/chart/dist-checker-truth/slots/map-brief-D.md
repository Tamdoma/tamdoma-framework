# Map brief, slot D: dist-checker-truth

You are slot D, a consultant for the chart-issues door (slot A, hc t1xr) on repo /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, default branch main, HEAD 1102819a59). The session runs full autopilot: A answers every fork; you give your own independent view. Do not edit any file outside your return path. Do not edit any consumer repo.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in inspected files (path and function) on framework main. Look at the built-output checkers as a system: what each checker claims to detect, what producer it blames, where a true literal in rendered text or a valid wiring form reads as a defect, and where a false finding becomes residue the operator explains at every finalize or a repair the builder cannot make.

None of the three seeds carries an `## Operator decision` heading. #764 carries "Decisions (lead agent, delegated)": an ordinary fork with the lead agent's pick as the starting recommendation, kept unless main, a lock or signpost 4a contradicts it (4a: fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless nothing else catches the failure). #755 and #756 carry no decision. The Korvat consumer repo is not on this machine (needs row N8 pending).

Cover at least:
1. #755: `_shared/libraries/markdown-leak-walker/index.js` `LEAK_PATTERNS` italic-leak and bold-leak, `scanTextSegments`, `decodeEntities`. What distinguishes a literal asterisk (required-field `(*)`, footnote marker) from leaked markdown emphasis in decoded dist text, with one right answer and no count or score? What does CommonMark's flanking rule say about `(*) text (*)` (https://spec.commonmark.org/0.31.2/#emphasis-and-strong-emphasis)? Which real leaks would each narrowing miss? Who else calls the walker (dev-create-pitch's verify-markdown-leak.js, tests, fixtures under dev-build-astro/scripts/fixtures/markdown-leak)? Is any producer-side fix (how the writer pipeline renders escaped `\*`) the better home?
2. #756: `dev-build-astro/scripts/verify-script-execution.js` `hasDataConsentReject`, its comment, `CONSENT_REJECT_EXPRESSION`, the `CONSENT_LIFECYCLE_OPEN` print; `subroutines/analytics/consent-lifecycle.md`; dev-build-emdash's simple-banner fixture and test. What forms of reference count as wired (attribute name, bracketed selector, selectors with more around them, template literals, dataset access `dataset.consentReject`), and does the static check share one definition with the probe? Is the static check needed at all if the probe clicks the button (4a: what already catches an unwired reject)? Does verify-consent-lifecycle or any other checker carry the same literal match?
3. #764: `dev-build-astro/kit/pattern-optimized-image-template.astro` USAGE NOTES block; whether `{/* */}` is safe for that text (a `*/` inside it, braces); other kit `.astro` templates with template-body HTML comments (record only: the seed puts a no-HTML-comment check out of scope); who points builders at the template (`component-build.md`, `libraries/prohibitions.md`). How does a site that already copied the old template learn to re-copy (signpost 6a: a kit-file change's finding line names the re-copy; precedent issues/chart/browser-gate-cost/forks/recopy-line.md Taken and its correction)? How is the seed's Done when ("a site built from the kit template has no USAGE NOTES comment in dist/, and verify-markdown-leak.js reports no html-comment-leak from it") proven without a live run: is there an existing Astro build fixture in the repo or a local astro install?
4. html-comment-leak's pattern against real dist: Astro dev or build output comments, island markers, conditional comments. Does the leak gate itself have a false-finding class here beyond the kit template?
5. Recording families (signposts needs row N1 and its corrections): does any edit here change a model-facing input of a recorded family (kit files delivered to builders, dev-build-astro prose)? Which recordings under .claude/hooks/tests/fixtures/ replay those, and would they owe a re-record?
6. Overlap with handed or open work under /home/ivan/Work/infra/tamdoma/framework/issues/open/ (search for markdown-leak, verify-script-execution, consent, OptimizedImage): any real consumed-output dependency rather than file overlap?
7. The split: one leaf per independently checkable outcome, blocked-by only on consumed output, never file overlap.
8. Proof: verify-markdown-leak.js --self-test and its fixtures, script-execution tests, `bun run hooks:verify`; synthetic fixtures; no paid or live run at charting. Consumer repos are evidence only (signpost 6a).

Per finding: the pick with reason and cost, rejected options with reason, evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date, pitfalls with what removes each, and any question the chart should ask that the list above misses.

## Inputs

- Intake (seed reports verbatim, operator door words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/INTAKE.md
- Session signposts (A's picks, binding for this session): /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/forks/signposts.md, sections Findings, Taken and Needs
- Live surface, framework main (/home/ivan/Work/infra/tamdoma/framework/.claude): skills/_shared/libraries/markdown-leak-walker/ (index.js, markdown-leak-walker.md); skills/dev-build-astro/scripts/verify-markdown-leak.js and fixtures/markdown-leak; skills/dev-create-pitch/scripts/verify-markdown-leak.js; skills/dev-build-astro/scripts/verify-script-execution.js; skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md; skills/dev-build-astro/kit/; skills/dev-build-emdash/test/simple-banner.test.ts; tests beside each.
- Consumer evidence (read only): Buffalo Exterminators at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" (website/src/components/atoms/OptimizedImage.astro, its dist if present).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/slots/map-D.md. Do not read any other map-*.md file in that folder. Then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/slots/map-D.md"
