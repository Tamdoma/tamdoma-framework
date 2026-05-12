# finalize/atomic-publish

Publish the pitch atomically.

Write all render and assembly outputs to `<pitch-root>.staging/`. On full success, swap staging into the live pitch root. On failure, leave the previous live root intact and move staging to `<pitch-root>.failed.<ISO>/`.
