# Slot B sixth final-shape check

D1 addresses the old-command class without tombstones, provided the scan cannot classify a live old process as new or absent. Two details still need correction.

## Remaining disagreements

### F8. Define the stamp and process comparison in one boot-relative clock, conservatively at its precision boundary

D1:151 says “before the stamp”; P10:159 reconstructs process epoch time from `/proc/stat`'s `btime` plus `/proc/<pid>/stat` start ticks. A persisted wall-clock stamp and a later reconstructed epoch start are not a stable age comparison across a wall-clock adjustment. A forward adjustment moves the reconstructed boot epoch/start forward, without restarting the old command, and can classify it as post-stamp. Strict `<` also needs an explicit equality/rounding rule given P10's 10 ms steps.
Evidence: a free arithmetic probe kept the same start ticks and stamp. `btime=1000 s`, `start=1000 ticks`, `HZ=100`, `stamp=1011 s` classified the process old. Changing only the reconstructed boot epoch by +60 s classified it new. No host clock was changed. An equal reported start/stamp fails a strict “before” test.
Consequence: an old `recheck-completion` can be omitted and conversion can proceed while it remains alive. The four limits do not cover clock-domain or precision errors.
Correction: persist boot identity and a transition cutoff in the same boot-relative time domain as process start ticks, compare conservatively through the cutoff's uncertainty interval, and define reboot handling and grace measurement. Equality or uncertainty must delay conversion. A late stamp merely overcounts newer processes and is safe.

### F9. The unreadable rule must include individual live-process details, not only the directory listing

D1:151 holds conversion when the process list cannot be read, but classification also needs each relevant process's cmdline, start time and sometimes cwd. Reading `/proc` successfully does not establish that these details are readable. Silently skipping a live process with an unreadable cmdline/stat/cwd would violate D1:153's “never too few” requirement.
Evidence: a free local scan read cmdline/stat for 1,019 processes while 581 cwd reads returned permission errors. This was the same visible process list, not another process namespace. A relative script argument cannot be resolved to this checkout without its cwd or another conservative match.
Correction: make an unreadable, potentially relevant live process an explicit conversion hold. Distinguish confirmed exit from permission/visibility failure. If the matcher cannot prove a process irrelevant, count it. Add the resulting possible indefinite hold to the limits rather than treating a successful top-level listing as complete visibility. Do not copy `holderPids`' per-pid skip behavior into this decision.

## Settled

- With complete conservative matching, a stable cutoff, and the stated complete-update-before-stamp premise, the listing/write interval adds no old-code arrival race: an old process alive at the switch was already alive before the scan, while a process newly loading the checkout afterward loads new code.
- The supported replay and stop CLI command paths are under `.claude/` and can be matched by D1. Holding conversion while either remains alive removes the later-admission and unknown-worker tombstone gaps. The stated hidden-command-line and process-namespace exclusions still apply.
- C3b remains coherent: a blocked root continues using the old ledger under the state lock. C3c's atomic flag/key-removal commit and post-commit hint remain sound. D1 does not change C4c's claim protocol or its host-timeout premise.
- The four stated limits are substantive, but need the incomplete-process-detail/indefinite-hold qualification above. No tombstone remains to introduce F7's sentinel failure.

## What I did not check

No D1 matcher or transition implementation exists to execute. I did not change the clock, exercise a real update/CLI race, test another UID or namespace, or verify the hook host's process view. The arithmetic and read-only `/proc` probe ran in a new temporary folder, which was deleted. No real hooks, repository tests, `.spec` writes, git writes, network, paid calls or other agents. Only this return file was written in the repo.
