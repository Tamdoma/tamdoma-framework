# Final-shape and leaf check: seat C

## Part 1: defects in Taken (css-rule-reader.md)

1. 2a overpromises against `checkPackagePinning` in site-design.ts: missing chrome/stylesheet or unresolved header returns `[]` before any CSS is read, so no CssSyntaxError can arise there. Append to 2a: "The function's existing early returns (missing chrome or stylesheet, unresolved header) stay; in those cases no source is parsed and no PINNING violation is added."
2. 1a does not bind case handling, and the obvious implementation is wrong: proof 2026-11-05 with installed postcss, `walkDecls('position')` returns nothing for `POSITION: STICKY`, which browsers accept. Replace "reads its `position` declarations" with: "reads its `position` declarations, comparing property and value lowercased (a plain `walkDecls('position')` string filter is case-sensitive and must not be used as-is)".
3. 4a "frozen renderer bundles stay unchanged" is false for future freezes: freeze-renderer.ts bundles render-bundle-entry.ts with `Bun.build` and no external list, and site-dist.ts imports site-design.ts, so the new import enters future bundles. Replace with: "already-frozen renderer bundles stay unchanged; future freezes bundle the new pure-JS import."

No defect found in the check-site-design.ts call path: it invokes the check only when pinning is declared, as 2a states.

## Part 2: leaf disagreements (pinning-postcss-reader)

1. Missing binding decision: when one source parses and another raises CssSyntaxError, nothing says whether parse and verdict violations stack. Add to design.md after 2a: "If any source fails to parse, the check returns only the parse violations and emits no sticky/static verdict, since the failed source could hold the deciding rule." Criterion 4 then proves exactly one PINNING violation per failed source.
2. Criterion 5 cannot be proven in ownership as written: "an existing package" names none, and client networks are excluded surfaces. Replace criterion 5 with: "The framework site-package fixtures that pass check-site-design on the base still pass, and no file in the frozen renderer prepare path is edited."

No criterion names a test file, assertion or test count. No other disagreement.
