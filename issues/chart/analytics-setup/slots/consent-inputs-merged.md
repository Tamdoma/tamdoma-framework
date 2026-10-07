# consent-inputs: merged A + B

HEAD 09f8b8047, 2026-10-06. Sources: slots/consent-inputs-A.md, slots/consent-inputs-B.md.

## Agreed
- The fork cannot ask (SKILL.md:15-20). The skill never prompts. A missing answer is a named missing input returned to the orchestrator/operator, never an invented `[us]` (analyze-requirements.md:213-225 shortcut removed) (A,B).
- Jurisdiction context is shared with legal pages (legal-page.md:131-137, no input field today at :87-96, extract-unit-specs.md:593). Consent scope is a site processing decision, not a postal address. Governing law for terms is a separate input (B, A agreed). EDPB Guidelines 3/2018.
- Clarity on/off is a client product choice, not visitor consent. Resolved before consent is computed (clarity_risk at analyze-requirements.md:235-243 runs before the ask at SKILL.md:294-305). GTM incompatibility check and consent-lifecycle build checks kept (A,B). Microsoft Clarity consent docs, ICO exceptions guidance.
- All four callers change: local-business :15-18,124-128; ecommerce :14-16,122-126; national-brand :14-16,934-944; advertising-landing-page :18-21,94-98. Blueprint text "interactive prompts" (local-business :932) corrected (A,B).

## Q1 · Where privacy facts live
- 1a (recommended, A,B): one confirmed privacy-context record (`<business_data_path>/legal/privacy-context.yaml`) collected at info-gathering, referencing existing business/audience files. Analytics reads it as a declared input. Writer prep injects it into legal unit specs. Explicit "global/unknown" keeps deny-first `regions: []` (contracts.md:387-392).
- 1b (B): project intake artifact passed to both.

## Q2 · Clarity decision
- 2a (recommended, A,B): info-gathering records the client's explicit Clarity choice in the same record. No default from credentials.
- 2b (B): new analytics checkpoint before analytics-config. Legal pages already written by then, needs a refresh path.

## Q3 · Goals and supplied answers (disagreement)
- Agreed part: derivation from conversion.md always runs. Supplied fields overlay recognized fields only, explicit false and empty arrays kept (`OR true` at :299-300 fixed). One typed requirements shape at the boundary (SKILL.md:108-110 vs contracts.md:26 vs load-handoff.md:99-103,162-166 reconciled). inputs-derived.json always written (A,B).
- 3a (B recommends): keep `inputs.goals` as a whole-array replacement, recorded. No goal IDs exist (goals-schema.yaml:47-68) so no per-goal patch.
- 3b (A recommends): retire `inputs.goals`. conversion.md is the only goal source. Evidence: no blueprint or skill passes `goals` or `analytics_requirements` at HEAD (grep of .claude/workspaces and .claude/skills outside the analytics skill, 2026-10-06), so nothing breaks, and one source removes the override class.

## Rebuttal applied (slots/consent-inputs-rebuttal-B.md)
- F1 accepted in part: the grep proves no stored framework caller, not no consumer or direct caller. Stopsol's workaround supplied goals (seed 148:9,17,23), and the API advertises them (contracts.md:30, SKILL.md:111-113, load-handoff.md:113). Under 3b a supplied `goals` input is rejected with a named error pointing to conversion.md, never silently ignored. Retirement is recorded as a deliberate contract change. A still recommends 3b (one goal source). B still recommends 3a. Held disagreement shown to the operator.
- F2 accepted: the confirmed privacy record is the only authority for consent regions and Clarity. A handoff value that conflicts (analyze-requirements.md:230-243, clarity-decision.md:33-43 accept them directly today) is reported before configuration generation. An intentional change amends the record. Other requirements fields use the overlay rule (A,B).
- F3 accepted: derivation always runs on the plan/analyze path. Targeted edits (SKILL.md:284, targeted/apply-change.md:5-6,26-27) and consuming an approved plan do not regenerate goals (A,B).
