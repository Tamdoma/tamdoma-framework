# Design: seo-fix-finalize

## Binding decisions, verbatim

### Finalize record (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/finalize-record.md, `## Taken` and chosen option)

- 1a (recommended) Delete the write ask: the step reports the outcome to the operator at its checkpoint, naming the apply log, the verify log and the consumer folder. Nothing new to keep in sync.

A's pick under full autopilot, not operator words: 1a. Reason: signpost 1 (one home per fact; remove the cause). Rejected: 1b (dead file), 1c (unwritable wording), a guard branch for `manual` (widens the log lane). Standing dissent: none.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/technical-seo-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures; new walks only.
- Exclusion: signposts 5 and 7 (outside calls, recorded prompts) do not apply; this leaf changes one blueprint section.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the fix is a removal in blueprint text, so the only test is the bug's red-first reproduction (the section's write ask), placed in the file that already checks this section. No guard change, no new file, no recording (the blueprint is not a recorded model input).

## Leaf architecture

- Owned: `.claude/workspaces/website/blueprints/technical-seo-fix.md` section `### consumption-finalize`, the intro sentence under `# Technical SEO Fix` and the Workflow diagram line, each reworded from "record" to "report" (B); `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts`.
- Consumers: `hooks/tests/manual-phase-close.test.ts` C4 (the phase stays last and terminal; frontmatter unchanged); the orchestrator reading the intent at the checkpoint.
- Exclusions: `validate-orchestrator-work.ts` stays unchanged (finalize-record 1a rejects a `manual` branch). No `consumption.md` file is introduced.
