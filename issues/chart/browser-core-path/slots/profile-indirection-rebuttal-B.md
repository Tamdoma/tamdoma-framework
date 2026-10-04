## profile-rules

1. Split 1b into separate alternatives. Blocking profile overrides and permitting personal-profile use through blepsis have opposite effects, so one operator selection cannot settle both. Blepsis trusts `CDP_PROFILE_DIR` (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:282-283`), while framework isolated measurement uses its own runtime and profile (`.claude/skills/_shared/libraries/page-measure.mjs:253-256,277-295`). Preserve B's personal-route alternative separately from A's override-blocking alternative, with their respective attribution.

2. Remove “Duplicates guarantees” as a reason against a framework profile guard. Blepsis verifies the configured profile's port file, not whether its contents belong to personal browsing (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:468-487`). Its trusted directory override provides no personal-profile authorization guarantee to duplicate. The reason for recommending no new guard is the chosen ownership split and preserving isolated automation, with that enforcement limit stated explicitly.

## indirection

No disagreement
