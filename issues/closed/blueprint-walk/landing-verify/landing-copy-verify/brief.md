# Brief: landing-copy-verify

## What
Writing verification has a landing input contract selected by the bound producer route. The coverage check and the proper-noun consistency check read the landing deliverables through the census from landing-census instead of a write-content manifest (A,B). They find missing or empty required sections, missing legal pages, placeholders and missing native evidence, accept landing field labels, and fail copy-verify with findings naming page, section and the landing producer. No landing repair loop is added (A). The website manifest path and its repairs are unchanged, and findings exit 1 while unreadable input exits 2. This leaf consumes the census of landing-census, the fresh copy recordings of landing-copy-sequence and the capture entry of phase-capture (A,B).

## Why
`check-writing-pages.ts` needs a write-content manifest (`:38-46`) and exits 2 without one (`:132`, `:161-164`), so copy-verify always ends with residue on landing copy (#260). Proper-noun consistency maps findings only through write-content units (`proper-noun-consistency.md:72`, `:74`). The recorded happy verify never ran the checker (`client-voice-spine.test.ts:1849` replays the PASS).

## Done-criteria
1. The recorded happy landing deliverables pass both writing checks with the checker run, and the phase completes with no residue.
2. A missing section sequence, a blank main section and a missing required legal page each fail naming the page and section. A missing sequence never yields an unchecked pass or a switch to the manifest shape.
3. A landing finding from either check names page, section and write-draft-landing-copy, and emits no write-content repair unit (A,B).
4. Website manifest cases and their repairs keep their results.
5. A fresh real copy-verify run on the fresh copy from landing-copy-sequence, captured through phase-capture, runs both checks on those deliverables and their evidence. The recording names the copy recording it consumed (A,B).
