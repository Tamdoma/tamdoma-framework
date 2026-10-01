# Profile rules after the move

## Question
Q1: Do the dedicated-profile default (L4) and personal profile only on explicit request (L3) become the standalone tool's own behavior, or stay framework policy enforced by the hook?

### Carries
- L4 issues/closed/browser-core-runtime/dedicated-profile/design.md:6,9-10. L3 issues/closed/browser-core-runtime/policy-segments/design.md:10.
- Seed #110 urgency: agent wanted "live Chrome profile via CDP" for research.
- (B, reshape-check F2) Today L4 lives in the runtime (dedicated profile, foreign port file rejected at `.claude/browser-core/scripts/cdp-core.mjs:333`) and L3 in framework authorization (`mcp__claude-in-chrome__*` stays WARN). Keeping that split after extraction is an option. The operator answer reverses only L1.
