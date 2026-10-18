# Slot B blind map: blueprint-walk

Map this chart independently. A maps separately and merges afterwards. Do not read `slots/forks-map-A.md` if it appears.

Inputs: `issues/chart/blueprint-walk/INTAKE.md` (seeds #259, #260, #273, #277 verbatim, plus the earlier agent findings), and the cross-chart rules in `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules` as corrected by `sysmap-rebuttal-B.md` R2 and R3. Repo at origin/main 916a0e59b.

Operator frame (autopilot): fix systemically without changing the framework's behavior for other blueprints or breaking anything. Treat these as one producer-chain class: a blueprint phase whose skill requires an input that no earlier phase produces, or produces under another name. Name the wrong sensor and target. The current sensor finds the gap only at dispatch time.

Answer, with path:line evidence for each claim:
1. For each seed, the producer and consumer of each missing or misnamed input, and the simplest fix that makes a real advertising-landing-page walk pass that phase. Say which artifact already carries the information (for example `prep/section-sequence.md`, the component map, the landing copy deliverables).
2. #277: where the resolver takes `component_library_path` and `ia_path`, and where the hook takes `component_map` and `ia_pages`. Which one is the single authority, and does any other blueprint or skill rely on the resolver names?
3. #273: whether design-create-compositions can take its page list and content units from the landing deliverables (one page, the section sequence) without an IA phase or a write-content manifest, and what in `prep/page-planner` would change.
4. #259 and #260: confirm or correct the earlier findings in INTAKE `## Agent findings`, and whether they changed on main since 2026-10-15.
5. Is there an existing static check that could find a phase with an unproduced required input when a blueprint is written or tested (for example a blueprint walk test or resolver check)? Would extending it be the systemic sensor fix, and what would it break or invite later? Prefer an existing check over a new one.
6. The real good case: which recordings or fixtures hold real producer output for these phases (for example `.claude/hooks/tests/fixtures/client-voice-spine/landing/`), with their provenance files.
7. Forks: the material questions with options, what each option could break or invite later, and your pick.

Do not edit any repo file. Do not read `.env*` or `.spec/orchestrator`, and pass `--exclude='.env*'` to any recursive grep.

Write the result to `issues/chart/blueprint-walk/slots/forks-map-B.md`.
