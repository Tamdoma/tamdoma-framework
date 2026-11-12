# Rebuttal C: client-offboarding merged map

## Verified
- F6 correction in the merged map is right and I withdraw my consumer clause. I re-ran the exact key grep (`"_comment"|"_source"|"$source"|lens-annotation`) over Archival Aesthetics `website/src` and over `website/src/data/**.json` under /home/ivan/Work, 2026-11-12: zero hits. My three files were `.spec/` hits (data JSON and `app.css`), which still support the trace scan. Tier: primary, this machine.
- Disagree with "structured key stripping is not needed as its own step". The scan only detects; on the actual #604 case the keys were present and someone must remove them. A deterministic script drop of the three named keys is a few lines and keeps the "script makes every byte change" rule; without it, old copies fall back to agent hand-edits. Keep strip in the script, scan as backstop. Tier: primary, INTAKE.md #604 observation step 2, read 2026-11-12.
- Otherwise none.

## Mechanism
- None.

## Options
- Package source: I change my pick from `git ls-files` copy to D's `git archive <commit>:<path>`. Mine copies working-tree bytes, including uncommitted edits, so the package may not match the commit stamped on it. Tier: primary, git behavior.
- CSP route: I hold recompile as the primary route but accept D's case as a fallback, decided by the script, not the agent: if recompiling the site's current inputs reproduces the shipped `_headers`, recompile with agency inputs removed; if inputs are missing or do not reproduce it (old consumer copies), edit the shipped file through the existing `effective-policy.ts` parser. Pure parser-edit as the only route reintroduces a second author of `_headers` beside `write-policy.ts` (single author per its own header comment, `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, read 2026-11-12). Pure recompile as the only route fails the older sites D found. Tier: primary for write-policy, secondary (merged map, D) for old headers.
- Disconnect value: I withdraw my empty-id pick and take B/D's visible inactive state. An empty form action submits to the same page and loses leads silently, the top harm class in session direction 1a. My own P8 only warned in the guide; that is weaker than making the form visibly inactive in the build. Tier: primary, signposts Taken 1a.
- Botpoison dependency: I hold removal (with B) against D. Leaving `@botpoison/browser` and its script in the package while its CSP origins are removed ships client code that fails at runtime and an agency service the client never chose. Removal is one script step in the same transform that empties the key. Tier: primary, `effective-policy.ts` botpoison origins and `write-policy.ts` BOTPOISON origins, read 2026-11-12.
- Kit cleanup: I accept D's now-pick as a separate parallel leaf (remove kit `Reference:` headers and `_template_notes`). I had no evidence on kit templates; B/D's is specific. It must not sit in the export chain, since the scan covers existing sites either way.
- Split: I hold three chained leaves against one (A,B). Each of my leaves has its own fixture proof (strip+scan, rewiring via policy diff, equivalence via dual build); one leaf makes all three pass or fail together and gives the checker no smaller unit to reject. With D's parallel kit leaf, the split is 3+1, not D's chain of four.
- Otherwise none.

## Evidence
- None. (My P1-P3 vendor scrapes were thin and I flagged them as such; B/D's versions of the same claims should be the ones charted.)

## Pitfalls
- None beyond the disconnect-value change above, which strengthens the silent-lead-loss line.

## Open questions
- N4: none. I hold with B,D: a new flow refusing its own unfinished output changes no existing block.
- Landing-pages shape: none, no evidence either way.

## Differences
- Resolved for C: package source (to D), disconnect value (to B/D), kit cleanup (to D, parallel).
- Still held by C: key stripping stays a script step; CSP recompile primary with script-decided parser fallback; Botpoison dependency removed; three-leaf chain.
