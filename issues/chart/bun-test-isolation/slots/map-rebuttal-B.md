# Rebuttal B

I disagree with requiring every changed multi-file script to run **before** the fix. The intake's `Observation` section reports that the shared-state emdash baseline exceeded both 40-minute and 60-minute tool timeouts. Repeating that run is unnecessary to establish the already reproduced leak and could stall implementation again. The source explains the delay: `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts:29` sets a 180-second polling deadline, and `:61` catches fetch errors and retries.

Use the minimal leak pair and targeted baseline comparisons to establish causality. Run the changed suites with isolation afterward, investigating remaining failures individually. This preserves validation without making another full contaminated baseline a prerequisite.
