# Fork-notes brief, slot B: satellite-audit-blockers

You are consultant slot B. Work blind: do not read any file under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-audit-blockers/forks/` or any `*-A.md` / `*-merged.md` in `slots/`. Do not edit code or issue files other than your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Context

- Repo: /home/ivan/Work/infra/tamdoma/framework (HEAD main).
- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-audit-blockers/INTAKE.md` (#306-#309 verbatim, operator words).
- Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- Note definition: section "Blind peer exchange" in `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (five parts per question).

## Fork overlap-threshold (#306)

Q1. What should the network-build audit do when `cross_site_content_overlap_threshold` still holds `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, given that no phase sets it and an in-flight network cannot edit its config without failing identity binding?

Carries:
- Whole-config hash binding: planner hashes the whole config at plan time and halts on change; the audit re-derives the binding from the current config. A config edit after init breaks identity binding.
- Prior lock: no migration walk for existing configs (`issues/chart/satellite-network-operations/forks/config-migration.md`, operator 4a, 2026-09-13).
- Prior decision: content overlap keeps blocking authority while the DOM near-similarity metric is advisory (`issues/chart/satellite-network-simplify/forks/quality-proof.md` Taken Q11).
- Documented rule under question: `.claude/skills/test-audit-satellite-network/kit/quickref.md` section "Calibration Halt Workflow" (no hidden runtime fallbacks).
- Operator value from the report: 0.3.

## Fork audit-repairs (#307, #308, #309)

Q1 (#307). Is `lighthouse_sample_size_per_site` a minimum (sample = max(config, page kinds present)) or a hard budget the audit must respect even below the page-kind count?

Q2 (#308). Which signal exempts a page from the Lighthouse seo floor: the sitemap `noindex` flag (planner intent), the rendered robots meta, or something else, and do other floors stay?

Q3 (#309). How does the audit's identity re-derivation get its geography: the shared effective-site rule the writer uses, or a local fix of region only?

Carries:
- Fixes must work without editing an in-flight config (hash binding above).
- Prior decision: one page per emitted kind is captured for review (`issues/chart/satellite-network-simplify/forks/quality-proof.md` Taken Q10).
- Standing design: writer and checker share one rule definition.

## Also answer

Proposed split: one issue in this repo. How many leaves, and is there any real dependency between them? Name any external operation a leaf would call that needs a real proof before handoff (Lighthouse runs included).

## Return

Write your notes to exactly: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-audit-blockers/slots/forks-B.md`. Keep under 900 words.
