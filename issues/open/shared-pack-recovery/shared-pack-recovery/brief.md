# Brief: shared-pack-recovery

## What

A checked recovery command, bound to the blocked handoff, archives the shared deliverable root that handoff derives when that root exists with no `promotion.yaml` file, to a path no discovery walk reads, after which the recheck replay promotes the local output. The root is `<category>/<name>` and can hold several sites' packs, so the archive moves all of them, and the refusal and the command say so. The refusal in `promoteSharedDeliverableForHandoff` names the command only for an absent record. Malformed or foreign records still refuse. (B,C,D,E)

## Why

Seed #684. `shared-promotion.ts` refuses forever when the shared root exists with no record, which is both the state an older install left and the state an interrupted replace leaves. The refusal names only a recheck that refuses again, so the walk parks.

## Done-criteria

1. A shared root with no `promotion.yaml` file is refused with a message naming the recovery command for the blocked handoff and stating that every pack under the root is archived (#684).
2. Running that command moves the root to `.spec/shared/archived-deliverables/<category>/<name>-<UTC stamp>/`, and the printed recheck then promotes the local output and writes its record.
3. After recovery, the archived packs are not listed by `technical-seo-fix` deliverable discovery, `test-audit-backlink-portfolio` `promote-deliverable.ts` and `diff-vs-prior-run.md`, `dev-create-pitch` `resolve-voice-engine.md` or `test-audit-technical-seo` `spider-findings-triage.md`, which all read under `.spec/shared/deliverables/`. (D)
4. The refusal names no command, and the command refuses, changing nothing, on a root whose record is readable, on a record file that does not parse or is not a mapping, and on a handoff whose outputs derive no shared root. (B,C,E)
5. A record-less root left without the command, including an interrupted replace, stays refused as today.
