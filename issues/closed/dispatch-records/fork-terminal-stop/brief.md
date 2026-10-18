# Brief: fork-terminal-stop

## What
A forked dispatch completes only at its worker's terminal stop. In auto mode the worker must have handed back, none of its own background shells may be listed running, and every background Agent child it launched must have reached its own terminal stop. Any earlier stop leaves the record, window and slot open with no verdict. Effort evidence accepts a finished run whose last entry has a null `stop_reason`, and the HALT and failed-status checks read the report the worker sent in its successful handback.

## Why
The first correlated SubagentStop is taken as terminal, so a fork that waits on background children is recorded as a killed run with a hard break that can never be accepted (#295). The effort check reads `stop_reason: end_turn` as "finished", which the host never writes on a run that ends with a handback and often leaves null on others (#290), so finished work stays deferred and blocks phase close.

## Done-criteria
1. A forked dispatch in auto mode that stops while its background Agent child runs, or stops again after the child's report but before its own handback, gets no completion, no killed-run evidence and no triage problem, and its window and slot stay open. It completes once, at the stop that follows its successful handback, as DONE when its log is on disk.
2. A forked dispatch that stops while a background shell it started is listed running is not completed. Its stop after the shell is gone and after its handback completes it.
3. A forked dispatch whose background child launched its own background child is not completed until the child and the grandchild each reached their own terminal stop, including when the waiting child is missing from the stop's background task list.
4. In default mode, where the host offers no handback, a forked dispatch waiting on its child is not completed at its waiting stop and completes at its final stop after it wrote its log.
5. A stop that arrives before its Skill receipt is judged by the same rule when the receipt is processed: a held waiting stop leaves the record open, and a held terminal stop completes it with the same handback report a live stop would use. (A,B)
6. Each suspended record shows the latest stop's time and which condition kept it open: the missing handback, a named shell still running, or a named child not yet terminal.
7. A worker transcript whose last entry is the result of the worker's successful handback, or assistant text equal to the stop's last message, is complete even with a null `stop_reason`, and effort is verified when model and effort match. A model or effort mismatch is still refused, and a transcript cut before that last entry stays unverified.
8. A run whose successful handback report contains `HALT:` or `status: failed` is blocked with that reason, although the stop after the handback carries an empty last message. A later handback the host refused does not replace that report. (A,B)
9. A later stop of a worker whose record already completed changes nothing.
