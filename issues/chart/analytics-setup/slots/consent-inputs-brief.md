# consent-inputs brief (Round 18)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/analytics-setup/slots/consent-inputs-B.md. Do not read consent-inputs-A.md.

## Intake
- #148 issues/seeds/148-*.md: arch-create-analytics-config runs forked with allowed-tools [Read, Write, Glob, Grep, Bash] (SKILL.md:15-20), but prep/analyze-requirements.md Step 0c (:128-160) uses AskUserQuestion for consent jurisdiction and decisions/clarity-decision.md Step 2 (:46) asks about Clarity. Unattended it halts MISSING_INPUT. Supplying analytics_requirements skips goal derivation (Step 0, :75-83), so the orchestrator hand-writes goals.

## Question
Where do consent jurisdiction and the Clarity choice come from: an operator checkpoint before dispatch (info-gathering or a new intake) passed as phase inputs, a business-fact file the skill reads, or something else? And how does goal derivation from conversion.md run regardless of which answers are supplied?

## Carries
- Standing lens: issues/chart/composition-contract/forks/shape-acceptance.md Taken (scripts check function, agent judges form, form problems are findings not HALTs).
- Related HEAD: local-business-website.md:15 (info-gathering, manual user checkpoint), :124-132 (analytics-config non-checkpoint, then deployment-intake manual checkpoint), :927-943 (blueprint says "user preferences via interactive prompts"), :1503 consent-lifecycle gate; write-content legal-page.md:137 (privacy page also needs state/jurisdiction); /.spec/shared/business/goals/{conversion,audience}.md; other blueprints dispatching arch-create-analytics-config.

## Ask
Inspect HEAD. Answer: (1) is consent jurisdiction a business fact shared with legal pages or an analytics-only decision, and where should it be recorded once; (2) Clarity on/off: who decides and when; (3) how derivation and supplied answers combine (merge rule, no hand-written goals). 2-3 options per material question, one recommended, with what each could break later. Cite file:line and one outside source per legal/privacy claim.
