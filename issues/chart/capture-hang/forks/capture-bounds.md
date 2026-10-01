# Capture bounds and ownership

## Question
Q1: After tracing which await stalls, does each capture get its own browser with bounded launch, body collection and close, or one shared browser with isolated contexts?

### Carries
- (A,B) Raising timeouts or retries alone hides crashes.
- Needs the stage trace first (measurement).

## Findings
See INTAKE.md Agent findings.
