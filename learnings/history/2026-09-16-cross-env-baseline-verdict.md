# Reproduce a foreign-environment baseline at the same HEAD before classifying

## Case

selftest-skill-return (2026-09-16): the seed baseline (`issues/seeds/8-...`) reported six `hooks:selftest` failures captured on a foreign environment (consumer checkout `north-fork-radiance` at `d500d823`, WSL2 Ubuntu 26.04, bun 1.4.2). Re-running this leaf's three named cases at framework HEAD `1f6f24744` showed all green, both standalone and under the full suite (1440 pass, 0 fail). The other three baseline failures belong to sibling leaves with their own verdicts.

## Evidence

- `bun test ./.claude/hooks/tests/posttool-skill.test.ts` reports 4 pass, 0 fail; `declared-output-window.test.ts` reports 24 pass, 0 fail.
- `bun run hooks:selftest` reports 1440 pass, 0 fail; `hooks:parity` reports 13 pass; `contracts:verify` reports ok.
- The traced call path showed the asserted cleanup (`closeSkillDeclaredOutputWindow` at :489, `clearKilledSkillRun` at :440) already runs inside the same hook call at HEAD, so the foreign-env signature (window left open, pending entry kept, no INFO) comes from an earlier exit in that environment, not a product defect. The env-specific verdict covers these three cases only.

## Learning

Classify a selftest baseline captured on a foreign environment only after a same-HEAD reproduction on a supported environment. The traced path confirmed the asserted lifecycle already holds at HEAD.
