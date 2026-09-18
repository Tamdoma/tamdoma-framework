# What does the Bash browser policy judge?

## Question
Q3: browser-policy.ts:57 allows one anchored command shape and :63 blocks the adapter path anywhere in command text, heredoc bodies included, while a variable spelling is invisible. Classify per shell segment by command word and the resolved adapter path, dropping the raw-browser-core Bash violation since allow and raw match the same script (A), or keep the text policy and exclude quoted and heredoc bodies (B)?
Q4: The reporter asks for browser-core as "the only way". Keep the documented operator-directed personal-browser exception (claude-in-chrome MCP WARN, browser-default.md:66-69) (A), or block personal browser tools too (B)?

### Carries
- classifyStaticBrowserText (default-browser-policy.ts:237) scans skill instruction files; separate surface, stays.

## Findings
- (both) splitShellSegments exists at browser-policy.ts:129 with quote tracking; heredoc bodies are not quoted.
- (B) A plain tilde command should match the allow at HEAD; the exact blocked command was not reproduced. Bash text cannot resolve variable-built programs; the classifier is bounded, not execution enforcement.
- (B) Personal MCP WARN is deliberate policy; Q4-B is a policy change, not an implementation fix.

## Taken
Operator 2026-09-18: "6a" (Q3 of this fork). Q4 (personal exception): "7 - look into what I want from answer 5"; open, reshaped with the dedicated-profile fork.
- Q3 A: per-segment classification by command word plus resolved adapter path; raw-browser-core Bash violation dropped; static skill-text scan stays. Reason: allow and block matched the same script. Foreclosed: text policy with heredoc exclusion.

## Findings (round 2, Q4 personal exception, 2026-09-18)
- (both) With a dedicated profile, routine authenticated browsing no longer needs the operator's personal browser. `browser-default.md:66-69,119-128` keeps an explicit-request exception; `browser-policy.ts:234-237` only WARNs on `mcp__claude-in-chrome__*`.
- (A) Recommend removing the exception: MCP browser tools go to BLOCK, skill allowances and browser-default.md change together.
- (B, R4) This is an operator choice, not a slot agreement; the operator asked to investigate, not remove. Kept as a question.

## Taken (Q4 personal exception)
Operator 2026-09-18, verbatim: "5b - only For explicit requests, sometimes it needs to be my personal profile, but it's very rare." Exception kept for explicit operator requests only; `mcp__claude-in-chrome__*` stays WARN; routine framework browsing uses the dedicated profile. Foreclosed: removing the exception, BLOCK on MCP browser tools.
