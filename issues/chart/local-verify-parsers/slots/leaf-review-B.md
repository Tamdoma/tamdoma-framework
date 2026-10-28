# Leaf review, Slot B

Date: 2026-10-27. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/951253d0-ff9b-41c3-a347-0ced87a6ea3b/scratchpad/leaves/local-verify-parsers`.

## schema-gate-default-base

**F6 — “Clean tree” does not establish a passing baseline.** `brief.md`, done-criterion 1, requires success on a clean tree whenever `origin/HEAD` resolves. A branch with a committed unbumped schema change can have a completely clean working tree, while criterion 2 correctly requires that branch to fail. State criterion 1's comparison precondition explicitly, for example HEAD equals the selected remote-default base and there are no staged, unstaged or untracked schema changes.

Evidence: `better-than-training`, `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `captureIndexInputs`, `captureWorktreeInputs` and `captureProducerSnapshot`, inspected 2026-10-27. They compare snapshots against the selected merge base, so committed changes remain visible independently of working-tree cleanliness. `operator-derived contract`, the draft's own criteria 1 and 2 and final-shape Q1's narrower “clean main” proof, dated 2026-10-27.

**F7 — The evidence interface is still undecided.** `design.md`, Leaf architecture, leaves the meaning of `base_input` open for the plan while requiring existing readers to keep working. The copied binding decision says it records the source used, which the preceding final shape identified as `--base`, `AKROGON_BASE` or `origin/HEAD`. The existing field records the actual reference, such as `HEAD`. These meanings differ for supplied inputs. Choose the field names and values before handoff and state how the existing consumer changes. Retaining `base_input` as the actual reference and adding a source field would preserve its current meaning, but that needs a matching binding decision rather than a planner's guess.

Evidence: `better-than-training`, `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `ProducerSnapshot`, `ProducerGateResult` and `captureProducerSnapshot`; `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`, baseline-fields case, inspected 2026-10-27. The latter consumes `base_input === "HEAD"` for `--base HEAD`. `operator-derived contract`, draft `schema-gate-default-base/design.md`, Binding decisions and Leaf architecture, dated 2026-10-27.

## spam-list-markdown

**F8 — The proof weakens the agreed CRLF coverage.** `design.md`, Standing design, requires the four named backlink checks to stay green only on an LF tree. Its CRLF proof covers the canonical-pull rebuild. Final-shape Q2 explicitly requires the four backlink checks to pass with the kit in CRLF. Restore that requirement in the proof interpretation, using an isolated kit/tree copy so the proof does not renormalize or mutate another slot's checkout. The done-criteria can remain behavioral rather than naming test files or counts.

Evidence: `operator-derived contract`, `issues/chart/local-verify-parsers/slots/verify-parsers-final-shape.md`, Q2 proof, dated 2026-10-27; draft `spam-list-markdown/design.md`, Standing design. `better-than-training`, `.claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts`, `SPAM_SIGNALS_DIR` and `loadSpamSignals`, and `package.json`'s four backlink scripts, inspected 2026-10-27. The prior blind probe established LF/CRLF extraction parity, expressly not those four end-to-end results.

## staged-run-argv

none

## prose-sentence-split

none

## sync-units-node-path

none
