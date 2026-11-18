# Final-shape check brief: built-output-gates (round 3)

You are a consultant on a chart door. Your slot letter is in the prompt that sent you here. Work read-only: edit no repo file except your own return file.

## Task

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/slots/final-shape-r3.md`, A's round-3 changes to `slots/final-shape-r2.md`, marked `[r3]`. Run one focused check: for each `[r3]` change, say only whether it breaks something, contradicts a lock or another pick, or leaves a pitfall with no removal, with evidence (tier, source path or URL, date). You may re-read code at head. Do not re-argue picks the shape records as dissent unless you have new evidence. If a fork has no problem, write "F<n>: none".

End with one line per fork F1 to F7: `ok` or `block: <one-line reason>`.

Keep it short: under 300 words.

## Locks

Session signposts (A's picks): 2a delete a check that cannot prove its claim, naming what still catches the failure; 3a a new check needs an owner, evidence, a failure that matters and a recovery, and reads the one source; 4a self-tests judge the property with one correct case and one broken case; 5a a check runs only on evidence the site can have, a missing artifact gets a named recovery or a recorded skip; 7a one leaf per root mechanism. Hard limits: client repos read-only, no live writes or paid calls, scrubbed synthetic fixtures.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/slots/final-check-r3-<your slot letter>.md`.
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
