1. **F6: The registered-entry proof of the blank-template exception was lost.** `info-gathering-business-writes/brief.md:33,41` tests project-init only at unit level and process-tests only info-gathering/later-phase cases. My F6 required registered-entry tests of the exception, because `.claude/hooks/index.ts:140-147` currently drops the operation and content. Unit tests can pass while the real adapter still discards them.

   Exact addition to criterion 4:
   > Also invoke the registered Write/Edit entry during resolved project-init. Prove that empty and whitespace-only Write to a missing unprotected business path succeeds, while populated new files, existing targets, Edit and from-client targets are denied. Invoke the registered Bash entry to prove project-init mkdir -p succeeds only outside from-client and project-init cp remains denied.

2. **F7: Symlink rejection was narrowed to protected/escaping aliases.** `info-gathering-business-writes/brief.md:19,40` rejects aliases into from-client or outside the root but leaves aliases within the writable root unspecified. The binding decision rejects symlinks (`issues/chart/business-write-grant/forks/grant.md:28`), and my F7 retained shared symlink rejection for both adapters.

   Exact replacement for brief:19, with corresponding test addition to criterion 3:
   > Both adapters share one real-path rule. Resolve existing targets and the existing parent of new targets. Reject symlinked sources, targets and parent components, including aliases that remain inside the business root. Preserve explicit reads from ordinary from-client files. Reject business-root prefix lookalikes. Test same-root aliases as well as protected and escaping aliases. Phase permission never bypasses path protection.
