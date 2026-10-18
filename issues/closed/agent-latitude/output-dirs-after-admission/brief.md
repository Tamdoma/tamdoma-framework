# Brief: output-dirs-after-admission

## What
In the Skill pretool hook, a dispatch's declared output directories (the deliverable directory and the log's parent) are created only after admission has passed and the declared-output window is open, right before the worker starts:
- A dispatch refused by any admission check, including the enforcement rules, creates no directory.
- If opening the window needs the parent directories, authorization and preparation are separated so the window is still opened only after admission passes.
- A failure to create a directory, or any failure after the slot claim, releases this attempt's slot claim and window, refuses the dispatch and reports the error with the path. Today a failed directory creation is only a warning and the dispatch goes ahead.
- Directories that existed before the dispatch are never deleted.

## Why
Today the hook creates the output directories before the enforcement rules run, so a refused dispatch leaves empty output directories behind, and a later step can read an empty directory as a run that produced nothing. The catch after the slot claim releases the slot but leaves the declared-output window open until it expires. Check retirement 4.2 moves creation after admission and the window.

## Done-criteria
1. A Skill dispatch refused at admission, by the effort guard, the log-collision check or an enforcement rule, leaves no new directory on disk.
2. An admitted dispatch has its deliverable directory and log parent present before the worker starts, inside the open declared-output window.
3. When a directory cannot be created, the dispatch is refused with the path and error, and its slot claim and declared-output window are released, so no claim or window from the failed attempt refuses a later dispatch of the same skill once the directory can be created. (B)
4. A directory that existed before the dispatch is still present after a refused, failed or successful dispatch.
5. A declared output directory that resolves outside the repository is never created, as today.
