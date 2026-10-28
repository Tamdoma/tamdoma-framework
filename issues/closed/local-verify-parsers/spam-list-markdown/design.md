# Design: spam-list-markdown

## Binding decisions, verbatim

### Verify parsers (issues/chart/local-verify-parsers/forks/verify-parsers.md, `## Taken`; A's autopilot picks, not operator words)

**Q2 2a: `loadSpamSignals` reads the `text` fence inside `## Detection list` (up to the next peer heading) with installed markdown-it; comma phrase and token semantics unchanged; a missing or empty list raises `RebuildRefusal("KIT_RESOLUTION_MISS", <file>)`. Rejected: `\r?\n` regex patch (second parser, silent empty kept), renormalizing only this tree, YAML sidecars.**

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1, Q3-Q5 (owned by schema-gate-default-base, staged-run-argv, prose-sentence-split, sync-units-node-path).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: Criteria are proven by the backlink kit's own tests at the builder's real entry, over a temporary copy of the spam-signal kit converted to CRLF (hand-written negative inputs for criteria 2 and 3). Criterion 1 carries the red-first proof: it fails before the change on the CRLF copy. A deliberate break (regex reader restored) turns it red. Criterion 1 runs the four named checks against an isolated copy whose kit files are converted to CRLF (never renormalizing or mutating the worktree's or another checkout's files), and they also stay green on the LF tree. (A,B) No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts` (`loadSpamSignals`), its tests.

- markdown-it is a direct dependency (`package.json`) already imported by write-satellite-content and dev-render-satellite; no new dependency.
- Section scoping: the list is the first `fence` token with info `text` after the `## Detection list` heading and before the next heading of the same or higher level.
- Open for the plan: how the isolated CRLF copy is built for the four checks (for example a temporary copy of the skill folder and fixtures the scripts read), and how the test points the builder at a temporary CRLF kit copy, since `SPAM_SIGNALS_DIR` is a module constant; prefer an existing argument or env the builder already accepts, otherwise a parameter on the loader, never a test-only branch in product code.
- Open for the plan: any other reader of `kit/spam-signals/*.md` (for example the Python `verify-toxicity-and-spam-signals-kits.py`) that parses the same list and has the same CRLF failure; it is in scope only when it feeds the four named checks.
- Excluded: renormalizing the working tree (chart Off route).
