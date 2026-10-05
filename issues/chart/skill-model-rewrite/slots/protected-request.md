# Request: K3 protected text, blind round

Read: `CHART.md` (Forks taken), `forks/protected-text.md`, the Answer sections of `forks/scope.md`, `forks/contradictions.md` and `forks/conservation-proof.md`. Do not read `slots/protected-A.md` or the other peer's file. Main is `852bf22ef`. Standing rule: no operator approvals.

Write exactly `slots/protected-<your slot letter>.md`. For each item: options, your recommendation, evidence (file:line, or outside source with date read and tier), pitfalls and how they are removed. Plain short sentences.

1. Inventory: every way code or tests read skill markdown today (parsers, regex over headings or tables, exact-string tests, hashes, scanners, inject-context markers). Count them and list the patterns. Which can be found by script and which only by reading?
2. Building the list per skill: by script, by agent, or both. What the list holds (file, line range or anchor, reason, reader).
3. Enforcing it: how a script proves protected spans are unchanged in a rewrite diff when line numbers move.
4. The silent parser (`render-ready-core.ts:56-77`) and any others like it: fix them to fail loudly before the rewrite (code leaf), or protect their markers only? Find other silent readers.
5. Prose-anchored tests that go vacuous when a sentence is reworded. Find real examples beyond `spec-contracts.test.ts:40-46`. Protect the sentence, or change the test so it fails when its anchor is missing?
6. Anything missed.

Write only that file. Edit nothing else.
