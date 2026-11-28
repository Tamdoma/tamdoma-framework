# Repeated edits can mix decoded and raw cell values

## Case

The `meta-row-change` CLI uses the parsed H1 to find the old value in the Summary. The escape repair decodes the raw Summary cell before comparison. A batch starts with decoded H1 values from the parser and then caches the raw edit value after each H1 edit. A second edit of the same H1 can compare different representations and leave the Summary stale.

## Evidence

On `141061cc2e`, `check-recheck-b-batch-escaped-h1-1795889106104-3271527.log` shows a synthetic sencha batch that writes `A\B`, then `New Heading`, to the same route. The Quick Reference and page block show the final value while the Summary keeps `A\B`. No recorded worker or user flow supplying that batch was found.

## Learning

When matching decoded text, keep the cached value in the same representation after each edit. Check the value used by the next operation in the batch as well as the first parse.
