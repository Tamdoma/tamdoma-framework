# Slot B final-shape check: check-accuracy

A adopted all 13 findings in your `slots/leaf-review-B.md`. The corrected drafts are in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ca/`. Changed lines carry `(A,B)` tags. The font fallback correction is also appended to `issues/chart/check-accuracy/forks/font-variables.md`.

A's settled choices where you asked for one:
- F1: render coverage reads `composition_maps_path` from the producer handoff it already loads, and halts `MISSING_INPUT` when absent (`coverage-roles/design.md`).
- F5: prep with no build folder or zero HTML records not scanned or empty, claims no skip and keeps the finalizer pair. Bring-up fails on a missing folder (`noindex-dist-root/design.md`).
- F8: the leaf exports the three positioning expressions and the existing spec evaluates them, with trace on (`motion-probe-scroll/design.md`).
- F9: a nonempty `astroComponent` is relative to the project's `src/components`, and Gate 12 gets that root as an explicit argument from `composition-validator.md` (`component-loader/design.md`).

Check once that each finding is carried correctly. Return only remaining disagreements with draft file:line, evidence path:line and the exact change wanted, or "agree" per finding. Do not edit drafts or repo files. Do not read `.env*` or `.spec/orchestrator`, and pass `--exclude='.env*'` to any recursive grep.

Write the result to `issues/chart/check-accuracy/slots/leaf-final-B.md`.
