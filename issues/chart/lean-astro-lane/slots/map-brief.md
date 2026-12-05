# Opening map brief: lean-astro-lane (slots B, C, D)

You are a consultant slot for the chart `lean-astro-lane` in the Tamdoma framework repo `/home/ivan/Work/infra/tamdoma/framework`. Work alone. Do not read any other slot's map (`map-A.md`, `map-B.md`, `map-C.md`, `map-D.md` in this folder) until told. Edit no file except your own return file.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later and not only now. Ground every claim in a surface you inspected (path and function or heading, no line ranges needed) or a dated outside source. Keep it proportional: this is one chart, not the whole framework.

The chart's job (framework-lean split 2026-12-03, chart 7): make the website build lane, `dev-build-astro` (and `dev-build-emdash` where it reuses astro's gates), lean under the session's rules. In particular: its blocking verification gates and quality judges move to evidence under the 4a rule (deterministic code stops only on objective facts: a fixed-answer classification, a yes/no fact, exists or not; quality, wording and style are a model's recorded choice, never a score threshold or text match). dev-build-astro is the largest fix hotspot in the repo (297 fix commits 2026-10-03..2026-12-03, framework-lean INTAKE.md hotspot line). The 40 dev-build-astro and dev-build-emdash gates and their judges were sent here by lean-check-classes (its CHART.md `## Off route`), and the main build Lighthouse floor is this chart's decision (lean-check-classes `forks/named-checks.md` `## Taken` 2a).

## Intake (read these)

- All operator words of the session: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/INTAKE.md` (search for astro, website, build, quality, deterministic, test, parallel).
- This chart's intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-astro-lane/INTAKE.md`.
- Merged opening map for the whole session: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/map-merged.md` (dev-build-astro lines, X8 page assembly by script, `## After rebuttals`).

## Locks (decided; chart around them, do not re-argue)

- Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-astro-lane/forks/signposts.md` `## Taken` and corrections (1a measure first; 2a five kinds of part; 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the 2026-12-03 correction: few fast cheap headless end-to-end tests, deterministic tests only where objective; 5a check removal by class, protections never; 8a fix forward, no migration layer, one implementation per job, delete legacy surfaces with no live caller).
- Semi-autopilot signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/semi-signposts.md` `## Taken` (Q2: anything a consumer can call stays and is trimmed inside, emdash stays and its tests are trimmed; 6a one walk at a time; 3a subroutines declare `libraries:` in their own header, the dev-build-astro ownership table and `context_loading` are deleted, one loader existence check; N3 protections P1-P11 approved).
- Check classes: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/forks/classes.md` `## Taken` (1a warn-only checks and unread caps deleted; 2a wording/format/shape checks cut by rule with one yes at handoff; 3a a quality-scoring check loses its stop together with the skill text's fix-rerun-HALT line, the number stays only when an existing review step reads it) and `forks/named-checks.md` `## Taken` (14 non-astro gates kept; satellite Lighthouse run gone; rendered variety review compares real screenshots).
- Walk control: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-walk-control/forks/advance.md` `## Taken` item 3 (the advance command runs the kept gates a phase's skill declares in its `verification-gates.json`; gate membership stays with lean-check-classes and this chart).
- Bench: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/forks/bench.md` S6 (this chart's first leaf measures its smallest dev-build-astro job, 5 runs on the old code) and the landed bench in `.claude/scoreboard/` (`issues/closed/lean-scoreboard/step-bench/brief.md`). Session paid-run cap 70, wait past 100 (operator 2026-12-03).
- Deterministic rule (standing design, `/home/ivan/.akrogon/releases/080fa0ff7e2979015a8e9c8fc05d33c120f0a839/skills/chart-issues/assets/standing-design.md`, the line starting "A script decides only what has one right answer").

## Live surfaces (inspect what you need)

- `.claude/skills/dev-build-astro/` (SKILL.md, verification-gates.json, state-machine.json, scripts/, subroutines/, libraries/, kit/, test/).
- `.claude/skills/dev-build-emdash/` (verification-gates.json, scripts that import astro gate scripts, test/).
- The blueprints that call dev-build-astro (`.claude/workspaces/*/blueprints/` or wherever phases name it), the advance and gate runner code under `.claude/hooks/` and `.claude/workflow/scripts/`.
- `issues/timings.jsonl`, `git log` on `.claude/skills/dev-build-astro/` for what the 297 fixes were about; `learnings/LESSONS.md` lines on astro.
- Consumer repos on GitHub (N4: read them on GitHub, local checkouts are stale) only if needed to see which gates fire in client runs.

## Research

Operator instruction (2026-12-03): find how practitioners solve this in agentic engineering, using only the last 3-4 months of sources (roughly August to December 2026). Name who, why they are worth hearing, the date and the finding. Tiers: operator material, named practitioner, primary docs/code/changelog, then model knowledge only with the searches that found nothing stronger. Topics worth checking: agents building static sites (Astro) from design files; build-time quality gates (Lighthouse, a11y, HTML validity) in agent pipelines and which stop vs report; model-as-judge vs deterministic checks for generated UI; keeping a long agent skill small enough to stay reliable.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-astro-lane/slots/map-<your slot letter>.md` with these parts:

1. Surfaces: what exists today that this chart uses, keeps or replaces (path, one line each). Include a gate table: each blocking gate in both `verification-gates.json` files with its class (protection, objective fact, quality score, wording/format/shape, warn-only, dead) and your keep or cut call with the reason.
2. Forks: each material question as one line, its options, your pick with reason and cost, and what each option breaks or invites later.
3. Practitioner questions: questions an experienced builder would ask, each with your research line (tier · source · date · finding).
4. Pitfalls: each trap and what removes it (a part of an option, a probe before handoff, a done-criterion, or an operator step).
5. Fog: material work you cannot state as a precise question yet.
6. Off route: work you would exclude and why, naming the chart that owns it (lean-skill-text, lean-website-blueprint, lean-batch-context, lean-tests, lean-walk-control, emdash-start-flakes and others in the session list).
7. Needs: anything only the operator can supply or approve.
8. Split: the leaves you would propose, small and independently checkable, with any real dependency.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report step

After writing the return file, run: `hc send t4vv "done <your slot letter>: <absolute return path>"`.
