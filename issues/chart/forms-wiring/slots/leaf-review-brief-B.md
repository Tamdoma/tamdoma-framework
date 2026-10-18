# Slot B: leaf review, forms-wiring

Read as the implementer. Drafts: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/fw/<issue>/<leaf>/{brief.md,design.md,readiness.yaml,state.yaml}` for the eight leaves there.

Context: `issues/chart/forms-wiring/forks/*.md` (A's picks after your rebuttal), `slots/forks-merged.md`, your `slots/forks-rebuttal-B.md`, `CHART.md` Pending steps. Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Repo at origin/main fabb2d1be.

Notes from A:
- The wiring proof already has `--case` selection and a `real-site-noform` case (`run-formspark-build-wiring-proof.ts:1607`). forms-capture-cases therefore adds only two cases: repeat-empty and first-form-status with no browser submit.
- The retained Formspark proof forms were kept "until both leaves land" (`issues/chart/formspark-api/proofs.md:34`). A treats any new real submission as needing a new grant (G2), so status and marker proofs stop before the submit.
- formspark-settings-update, emdash-forms and satellite-no-inert-form are held (G1, G2, Sonnet 5.5 high probe) and will not transfer now. Review them anyway.

For each leaf write `agree`, or numbered findings F1.. with draft path:line, repo evidence path:line, and the exact change wanted. Check: done-criteria provable with named machinery, dependencies correct, nothing two leaves both own, nothing owned by no one, no criterion that names a test, and whether any wiring-proof case named here makes a provider write or submission.

Write the result to `issues/chart/forms-wiring/slots/leaf-review-B.md`. Do not edit drafts or repo files. Do not open, grep or list `.env*` files (use `--exclude='.env*'`), and skip `.spec/orchestrator`.
