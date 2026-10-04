# Profile rules after the move

## Question
Q1: Do the dedicated-profile default (L4) and personal profile only on explicit request (L3) become the standalone tool's own behavior, or stay framework policy enforced by the hook?

### Carries
- L4 issues/closed/browser-core-runtime/dedicated-profile/design.md:6,9-10. L3 issues/closed/browser-core-runtime/policy-segments/design.md:10.
- Seed #110 urgency: agent wanted "live Chrome profile via CDP" for research.
- (B, reshape-check F2) Today L4 lives in the runtime (dedicated profile, foreign port file rejected at `.claude/browser-core/scripts/cdp-core.mjs:333`) and L3 in framework authorization (`mcp__claude-in-chrome__*` stays WARN). Keeping that split after extraction is an option. The operator answer reverses only L1.

## Findings (2026-10-04)
- Full returns: slots/profile-rules-A.md, -B.md, -merged.md, slots/profile-indirection-rebuttal-B.md.
- (A,B) Locks settle ownership. L4 lives in blepsis (`cdp-core.mjs:283,367-381,468-487`). L3 is claude-in-chrome behind the fallback-gate prompt.
- (A,B) Chrome 136+ ignores remote debugging on the default personal data dir (Will Harris, developer.chrome.com/blog/remote-debugging-port, 2025-03-17).
- (B) blepsis trusts `CDP_PROFILE_DIR`. It checks the port file, not whose data the dir holds. Isolated measurement runs use their own profile (`page-measure.mjs:253-295`).
- Rebuttal applied: 1b split into 1b (block overrides, A) and 1c (personal dir through blepsis, B). "Duplicates guarantees" dropped as a reason.
