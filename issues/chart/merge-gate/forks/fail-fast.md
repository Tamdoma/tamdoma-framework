# Fail fast

## Question
Should merge stop at the first red stage, and where: between fast and core only, or first-failure cancellation inside core?

### Carries
- verify-speed round 3 lock: every failure shown

## Findings
- package.json:162,165,166 (B F4)
- Reopen at merge only, lane lists kept (A,B,C); boundary not settled (B F4)
