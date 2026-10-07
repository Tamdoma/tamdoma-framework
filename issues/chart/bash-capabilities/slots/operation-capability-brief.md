# operation-capability brief (Round 21)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/bash-capabilities/slots/operation-capability-B.md. Do not read operation-capability-A.md.

## Intake
issues/chart/bash-capabilities/INTAKE.md (#137 blepsis evidence blocked, #146 Lens upload/pull/resolve blocked, #147 read-only sed/paste blocked and the block names pretool-bash-astro-init.ts), including its Agent findings.

## Question
What must the Bash guard on skill output trees (deliverables/, logs/, qa/, browser-automation/) protect, and how do the framework's own prescribed commands pass without a hand-grown command list?

## Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected. Operator 2026-10-06 (surfaces Round 16): remove deterministic machinery built for weaker models.
- Prior decision 2026-09-18 (issues/closed/output-path-guards/chart/forks/bash-grammar.md Taken, issues/closed/output-path-guards/bash-output-allowlist/design.md): operator "I need the simplest most elegant solution that won't trip deterministic errors as much", chose O2 allow-list (read-only commands + bun/node running a .claude/ script), foreclosed growing the block-list (O1) and after-the-fact detection (O3). Show any contradiction with it.
- Related HEAD: .claude/hooks/validation/classify-spec-bash-mutation.ts:63-65 (READ_ONLY_COMMANDS, TRUSTED_RUNNERS, TRUSTED_RUNNER_ROOT), :807-815 isGuardedPath, :869-985 guarded decision, :2530-2571 entry. Hook pretool/pretool-bash-astro-init.ts:160-165 (block names the file, not the classifier). package.json "integration": "bun integrations/_runner.ts". dev-lens-connector connectors/publish.md:58-107, pull.md:30-43, provision.md:119 (review-state.ts library, no CLI). browser-automation.md:20-33 (blepsis on PATH). docs/validation.md:71-73, orchestrator.md:36.
- Sibling fork forks/lens-staging.md consumes this answer.
- LESSONS: special-cased command word skips shared checks (2026-09-18), classify read sources vs mutation destinations (2026-10-01), normalize before path guard (2026-09-19).

## Ask
Inspect HEAD. Answer: (1) what failure the output-tree guard actually prevents (cite the original seed or test evidence), and whether a function check (declared outputs, path/schema decisions on literal targets) already covers it; (2) 2-3 options from "narrow rules" through "owned entry points" to "drop the command allow-list and keep only function checks", each with what it could break later; (3) the block-message fix for #147. One recommendation. Cite file:line.
