# Merged notes: checks-and-proofs (A, B, C), 2026-11-19

Q1 #737 alias
- 1a const alias initialized from the unbound global `document`, unshadowed, via the existing binding context (A,B). Corpus cases: alias passes, reassigned `let` fails, outer-scope alias used in a nested function passes, existing shadowed-parameter case stays failing (B).
- 1b also window.document / globalThis.document and chains (C): covers Astro and pitch callers; about 10 more lines; both AST passes incl. extractObserverContract.
- 1c kit rule only (rejected A,B,C).
- Differ: B/A no report shows window/globalThis forms; C prevents the same false failure in sibling callers.

Q2 #734 dispatch done-test
- 2a guard verdict at the real pretool-skill.ts boundary with the committed batch-slot-pool.json and live meta-batch-slot-11 frontmatter, a design-variant-batch handoff claiming slot 11 allowed and slot 1 refused slot-worker-pin-mismatch (A,B,C). No spend.
- 2b paid Fable launch (rejected A,B,C). C adds: assert capacity 1 refuses a second concurrent claim.

Q3 #735 done-test
- 3a recorded finalize write names through the real validate-spec-path hook (A,B,C). The recorded paths are project-layout and already pass; the proof is the same names in the flat dir, refused before and accepted after, plus `_variant-review/summary.json` and traversal negatives (B,C).
- Open: C asks whether category and shared deliverable patterns get `_?` too (lock names only the workspace pattern).

Q4 #736 done-test
- Fact (A, 2026-11-19, consumer read-only): Buffalo Exterminators ran design-system-impeccable-audit handoff 66cd8352 at 11:21:22 local, one minute after the local edit to SKILL.md (11:20:17); log `result: DONE`, `coverage: complete`, step 7 "Browser evidence: none required, no audited artifact is HTML". whole-skill-default.md on main equals the consumer's base byte for byte; SKILL.md differs only in the route table's other rows (columns dropped, variety call added), the default row unchanged. The consumer's uncommitted diff is the text the lock describes ("applied locally").
- 4b deterministic hook case plus stated limits (B,C).
- 4d (A): the leaf lands the consumer's exact diff; the recorded consumer run (preserved path) is the done-test's model-stage proof under standing-design's recorded-output rule, and the completion hook accepting that log is the deterministic case on head. No paid run.
- 4a paid run (rejected B,C; A: unneeded given the recording). A cannot cut a locked done-test (autopilot rule), which 4b alone would.

Q5 #734 findings
- modelFamily in effort-guard.ts: Fix bar (C) vs record only (B). A: no availableModels on this host (both settings files), exact ids pass; no concrete consequence for the decision as written here; record under the decision's Findings, not Fix bar.
- Nine live-pin tests, recorder opus mentions: record only (A,B,C).
