# Brief: fail-fast

## What
Drop the outer `--no-exit-on-error` on `framework:verify` (package.json:165) so a red fast stops the run before core; fast, core and both rest lanes keep theirs. On exit, red or green, the run prints one line per stage with its wall time and its exit code or terminating signal, and states that core did not run when fast was red. The root-state guard still wraps the whole run.

## Why
Core ran after every red fast (28 of 46 red merge logs failed in fast first); core cost about 7 minutes of the serial merge turn after the leaf had already failed (#209). A red stage printed no duration, so gate time was not visible per run (#211), and 6 killed runs left no record of what stopped them.

## Done-criteria
1. The outer verify step, run over fixture stages whose fast stage is red, exits non-zero, lists every fast failure, prints that core did not run and starts no core script. (B,C)
2. The outer verify step, run over fixture stages with green fast and one red core lane, exits non-zero after every core lane has run, listing each failing script. (B,C)
3. Every run prints, per stage, wall time and exit code. When the run receives SIGTERM or SIGINT, it prints the stage lines with the signal name, then re-raises the signal. A stage child killed alone prints its signal name. (C)
4. A sentinel change during a run whose child is red still fails the root-state guard.
