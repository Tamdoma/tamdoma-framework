# Worker report U2 — evidence gate (gallery-link equality + files[] order)

Commit: d59872c2557d01c706d4d2f0978b9b9628cd74ce
Owned file committed: .claude/skills/dev-lens-connector/scripts/check-review-evidence.ts

## Changed files and reasons

- .claude/skills/dev-lens-connector/scripts/check-review-evidence.ts — implemented D4 in the round > 1 branch: extract card links from the staged index.html (href values of <a ... data-variant-card ...> anchors in document order, leading ./ stripped, decodeHtml applied), require exact set equality with the staged .html set minus index.html (final.html must be linked), emit files[] as linked pages in card order then all remaining staged files sorted. Round-1 path untouched; review: none (refine round) unchanged; halt(code, message) convention kept. Added the decodeHtml import from ../../../../shared/html-entities (same specifier restyle-prepare.ts uses).

## Tests run

- check u2-fixtures-base: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-publish-set/loop-extra-pages/implementation/check-u2-fixtures-base-1793877404003-1579605.log — 65/65 at base, before my change.
- check u2-extra-pages-tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-publish-set/loop-extra-pages/implementation/check-u2-extra-pages-tests-1793877528343-1632478.log — 2 pass / 16 fail. Expected in isolation: this worktree does not contain U1 (stage-publish-set.ts / generate-gallery.ts are at base, no --extra-pages support, gallery links only final.html, no pages/ staged). My three owned cases cannot be green until U1 lands: the files[]-order case and criterion-5a build their staged set through --extra-pages. Criterion-5b passes now (manually staged unlinked page → exit 1).
- check u2-fixtures-after: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lens-publish-set/loop-extra-pages/implementation/check-u2-fixtures-after-1793877546797-1634194.log — 64/65. The single failure is the mismatch documented below.
- tsc --noEmit --strict on the changed file: exit 0.
- Manual proof over a synthetic post-U1-shaped staged dir: files[] emitted as [final.html, pages/zeta.html, pages/alpha.html, _font-delivery.json, index.html, pages/assets/a.css, pages/brand.svg, shared/shared.svg] (exact match to the test expectation); linked-not-staged → HALT REVIEW_EVIDENCE_STALE naming the page; staged-not-linked → HALT REVIEW_EVIDENCE_STALE naming the page; missing index.html → HALT REVIEW_EVIDENCE_MISSING naming index.html; exit 0 on equality.

## Mismatch (brief section 5 exception path)

Conflict: brief-2 section 2 requires all 65 verify-connector-fixtures cases to pass, but publish-evidence-refine-round cannot pass under D4. The fixture (verify-connector-fixtures.ts:1170-1183) builds index.html once via generateGalleryHtml(['variant-01-alpha.html','variant-02-beta.html']) and never regenerates it; stage(refine, 2) then copies that index.html verbatim while staging only final.html + its deps. Under D4 the staged gallery links two pages that are not staged and no card links final.html — the correct halt: HALT: REVIEW_EVIDENCE_STALE: refine round 2 staged gallery has no card linking final.html. No reading of D4 (staged .html set minus index.html must equal the linked set, final.html among the links) passes this fixture, and check-review-evidence.ts alone cannot fix it.

Evidence: check-u2-fixtures-after log lines "FAIL publish-evidence-refine-round / refine evidence check exited 1: HALT: REVIEW_EVIDENCE_STALE: refine round 2 staged gallery has no card linking final.html". The fixture stages a stale gallery because it skips the round-2 generate-gallery step the real pipeline (and the extra-pages tests via runLoopPipeline) always runs.

Smallest brief correction: allow a fixture edit that regenerates index.html in the refine case before staging — after writeFileSync(final.html), call runConnectorScript('generate-gallery.ts', ['--variants-dir', refine.dir, '--title', 'Fixture Gallery', '--round', '2', '--presentation', <presentationPath>]) (mirroring the selection-* cases which regenerate before staging), or drop the case's claim to still-pass in this suite. verify-connector-fixtures.ts is owned by no unit (plan note 104 says "needs no edits"), so it needs an owner assignment.

Second unverifiable-in-isolation point: the three owned extra-pages.test.ts cases (files[]-order, both criterion-5) require U1's --extra-pages pipeline to produce the staged set and gallery; U1 is uncommitted in this worktree. Verified equivalents manually as above.

## Known limitations

- Card extraction is regex-based per the brief: anchors containing data-variant-card with a double-quoted href are read in document order; a card anchor without an href contributes nothing. No HTML parser added, consistent with file style.
- Duplicate card links would duplicate files[] entries; the gallery cannot emit duplicates and pathological cases still fail equality first.

## Unverified criteria

- files[]-order case and criterion-5a in extra-pages.test.ts: unverifiable until U1 lands (staged set requires --extra-pages). Equivalent behavior proven manually.
- publish-evidence-refine-round (fixture suite): fails by design conflict — see Mismatch.
- All criterion-1/4/6/schema cases: other units, stay red as briefed.
