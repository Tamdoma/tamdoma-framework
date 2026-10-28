# Brief: staged-run-argv

## What

The three staged-run fixtures in `.claude/hooks/tests/verify-aliases.test.ts` launch `run-verify-stages.ts` as an argument list instead of through a package script string, and their synthetic `verify` script strings are deleted. They pass when the checkout path contains a space.

## Why

The fixtures interpolate the absolute runner path unquoted into a package script, so a checkout such as `/home/rudi/Work/Erica/See Beyond Beauty` splits at the space and `bun` reports `Module not found` (#425). `hooks:verify` is red on every such consumer checkout.

## Done-criteria

1. With `run-verify-stages.ts` reached through a directory whose path contains a space, the three staged-run cases (a red cheap stage stops before core; a green cheap stage plus one red core lane runs every core lane and exits non-zero; a green run prints a wall time and exit code line per stage) give their current exit codes, marker files and stage reports.
