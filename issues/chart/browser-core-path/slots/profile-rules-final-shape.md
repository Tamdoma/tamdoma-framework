# profile-rules: proposed final shape (2026-10-04)

Operator answer, verbatim: "1a - keep in mind, I will be updating blepsis, and rewriting it to make it extremely fast for agents. I'll create my own custom profile and email that the agents will use all the time."

Proposed record:
- 1a taken: no framework profile guard. blepsis owns profile binding. Personal-tab work goes through the claude-in-chrome gate.
- Added contract, from the note: blepsis will be rewritten. The framework depends only on blepsis's public CLI surface: the `blepsis` command, the op names and flags framework callers use, and any env vars they set (today `CDP_PROFILE_DIR`/`BLEPSIS_RUNTIME_DIR` in isolated measurement, `page-measure.mjs:253-295`). The leaf design lists that exact surface, so the rewrite knows what to keep or what to change in both repos. The framework does not read blepsis's runtime files, profile paths or internal modules.
- The agent profile and email the operator will create are blepsis/operator setup, off route for this chart. The framework assumes nothing about which account is logged in.
- No new fork. The rewrite's own timing does not block this chart, because the leaf targets blepsis HEAD at implementation time.
