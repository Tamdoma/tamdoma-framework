# Subset speed

## Question
Q1. Should test_changed run its selected scripts in parallel (like verify:core), with what width, and what proves it does not add flakes?

### Carries
- run-test-changed.ts:430-440, package.json:168. framework charts leaf-speed, verify-speed, framework-fanout lock in akrogon host-test-load. akrogon guarantee Taken (no line).

## Findings

## Taken
Parked by operator 2026-10-13 ("1a | 2a | 3a", 2a: hand off the browser fix now, answer subset speed later). Not taken: Off route until the browser and always-floor leaves land and timings are re-read.
