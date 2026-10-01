# Framework link to the standalone tool

## Question
Q1: How does the framework call the standalone tool (fixed path or command), what does the hook allow, how does the framework check the tool is present and compatible, and how are `.claude/browser-core` and its 111 references removed from the framework and consumers?

### Carries
- adapter-source Taken (operator 2026-10-01).
- Old L1 foreclosed "global copy with capability verification". That foreclosure is reversed with L1.
- Connector `.claude/skills/_shared/subroutines/connectors/browser-automation.md:93-101` pins the checkout path today.
- The framework updater removes files deleted upstream only within its ownership rules (run-factory-update.ts).
- (B, reshape-check F3) The two satellite replay specs under `.claude/browser-core/tests/e2e/` are framework tests (`satellite-live-replay.spec.mjs:18` imports `skills/_shared/libraries/static-http.mjs`, root `package.json:21-22` runs them). They move into the framework, not into the standalone repo.
