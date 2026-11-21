# Repair evidence can leave stale claims in the report

## Case

The Lighthouse reuse repair added the all-reused deletion proof and updated the post-build guide. The report added both repairs while still attributing cache cleanup after sample promotion to the early exit and claiming the guide stayed unchanged.

## Evidence

In the lighthouse-reuse leaf, `implementation/report.md:32,43` conflicts with the tests in `25db22555` and the guide diff in `83f19f762`. The full test log and the current verify receipt proved the repair independently. Slot B recorded this as a Nit.

## Learning

When a repair adds new proof to a report, revise the criterion summary and limitations that the repair supersedes. Keep former runs as dated evidence.
