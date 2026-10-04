# Round request: preview traffic under 29c (fork-context-size)

Independent view. Do not read slots/host-A.md or the other peer's answer. Write slots/host-<your slot letter>.md.

Context: the operator leans to 29c (forks/leftover-owners.md, "Q29 round"). The GA4 stream gets the production URL, the tracking code goes in at page-assembly-prep with the real ID. The operator's only worry was the URL in the GTM/GA4 settings. A answered: GTM takes no URL, the GA4 stream `defaultUri` is a label that is editable later, and GA4 records any host the tag fires on. A then raised one catch: under 29c the tag is live from the first `workers.dev` preview through client review, and nothing limits it to the production host, so test and review visits count as real traffic. A suggested a runtime host check in the component.

Operator, verbatim: "Consult with the consultant slots about this. I need the simplest, most elegant solution".

Answer with evidence (inspected files, and Google's GTM/GA4 docs where a claim is about Google):
- Is the preview-traffic catch real and material? Check what the generated GTM desired state and the analytics components already do (hostname conditions, internal traffic, debug or preview handling, `gtm-desired-state.json`, consent default).
- Options, simplest first, for example: do nothing; a hostname condition in the GTM container's triggers or a GA4 data filter (no site code); a runtime host check in the component; a build-time switch (note: one Workers build serves both the `workers.dev` host and the custom domain). For each: what it covers for `gtm` and `ga4-direct`, what breaks, and cost.
- Was A right about the URL in the settings? Correct anything wrong.
- One recommendation.
