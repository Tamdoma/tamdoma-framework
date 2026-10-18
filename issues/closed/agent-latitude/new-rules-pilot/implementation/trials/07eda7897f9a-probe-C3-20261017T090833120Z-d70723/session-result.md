Issues I found along the way:

- **F1 Overlapping writes:** in content-writing, the b7 batch rewrote all of site-3's evidence files, including the 8 owned by b6. That made b6's recorded results go stale, and advance-phase refused to close the phase. I generated a round-2 batch with batch-lane for just those 8 pages and ran it. The phase then closed at 89/89. Nothing stops one batch from editing files that belong to another batch on the same site.
- **F2 Broken hash command:** every writer batch hit the same crash. The hash command the handoff tells them to use calls `injectDilutors`, and `content-weaver-contract.ts` no longer exports it. Each batch hashed without that call instead, and assembly accepted every page.
- **F3 Review leaves pages marked pending:** content-review edited 64 pages. Those 64 now show `pending` in `_content-manifest.yaml` because the edits invalidated their recorded results. content-verify still found 0 problems, and the gate closed without any check on that status.

All logs, handoffs and outputs are where the skills wrote them.

Result: the workspace ran network-plan through content-verify and is now at `network-photo-gate` (index 8). content-verify found 0 problems on 89 pages and its repairs file is empty. Nothing else was dispatched.
