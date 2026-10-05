# Size-fit singleton probes can fail the line budget before total context size

## Case

size-fixture-boundary review B at 6e587c3bc3a8ebde514efff7b83c089b2159eab9. A repair singleton fixture carried four 56 KiB note scalars. Its premise helper converted pageBodies failure to a total-length lower bound and described the result as twelve pages.

## Evidence

A probe through the real copied context-build/context-pages modules produced a 310,382-character render. pageBodies failed, and checkFit returned line-over-page with line length 57,369 before context-over-limit with pagesNeeded=12. fitSlot maps either failure to singleton unit-over-limit. The previous five 44 KiB notes also exceeded PAGE_USABLE=27,871, so shrinking shared context could not by itself eliminate the old singleton refusal. The targeted suite passed 24 tests with 142 assertions.

## Learning

When a test must isolate total-context overflow, require successful line-boundary pagination before asserting the page count. A length lower bound after a long-line failure does not prove a successfully paged render or isolate its refusal cause. Generic singleton refusal coverage remains valid with either cause.
