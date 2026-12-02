# Bun child run hides pass lines under an agent env

## Case

Planning timed-out-case-keeps-its-root (#705) needed a parent test that reads
each case's result from a child `bun test` run. A scratch probe under Claude
Code printed `(fail) case 1` and `^ this test timed out` but no `(pass)` line
for the two passing cases. The same command with `env -u CLAUDECODE -u AGENT`
printed `(pass) case 2` and `(pass) case 3`.

## Evidence

- bun 1.4.4, `bun test --timeout=300 ./late.fixture.ts` in a scratch folder,
  run from a Claude Code session (`CLAUDECODE` set): only the fail line.
- Same file with `--reporter=junit --reporter-outfile=j.xml`: three
  `<testcase>` entries in declaration order, the timed-out one carrying
  `<failure type="TimeoutError" message="test timed out" />`.
- Used in `.claude/skills/admin-satellite-discard/test/late-case.test.ts`.

## Learning

Bun's console reporter changes what it prints based on the environment, so
assertions over a child's console lines depend on who runs the suite. The
JUnit reporter gives every case's result regardless of env. No current test
in the repo parses `(pass)` lines from a child run (grep at planning found
none), so there is no reachable case to seed.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/982
