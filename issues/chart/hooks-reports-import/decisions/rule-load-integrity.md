# What happens when an enforcement rule fails to load or an unexpected rule file appears?

## Question
`engine.ts:58-75` reads every `.ts` in the rules directory, silently drops a module whose id is not in `ALLOWED_RULE_IDS` or that lacks `run`, and on a thrown load error logs and continues. `engine.test.ts:24-42` checks count and ids against `RULE_PRIORITIES`, but only when the test runs. At runtime a broken rule is inert and every Skill dispatch proceeds without it. Fail closed in the engine, or keep catch-and-continue with the test as the guard.

### Carries
- Removed consumers (pending-qa, routing-lock, lightweight-qa, routing hook) are already gone; no restoration.
- `pretool-skill.ts:108` calls the engine inside a try that blocks on any thrown error.

## Findings
- (both) Fail closed is one behavior change: `loadRules` throws when a file fails to load, when a `RULE_PRIORITIES` id is missing, or when a file is present that is not in the allowed set. The existing pretool catch turns that into a block with the engine's message.
- (B) Count checks are not identity checks; the mandatory set is `RULE_PRIORITIES`. Reuse `engine.test.ts`, no new verify script.

## Resolution
Operator 2026-09-13: "3 - pick whatever fixes it automatically, without involving the operator? What happens when it stops, does the entire phase stop? Who continues it?". Chosen: fail closed (A). A load failure, a missing registered rule, or an unexpected file makes `loadRules` throw; the existing pretool catch turns that into a block whose message names the file and the error. The refusal returns to the calling agent as a tool error, the phase is not stopped, and the agent repairs the rule and retries without the operator. `engine.test.ts` gains negative cases so a break cannot pass verify. Foreclosed: catch-and-continue.
