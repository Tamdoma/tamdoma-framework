# Re-derived captures keep stale values for fields whose computation changed

## Case

Leaf label-lines (2026-11-13). Commit 4b15e22926 changed two things in `page-measure.mjs` `EXPR_HEADER_FIT`: it added `label_lines`, and it changed how `broken_labels` is computed (nested text is now read, and fragments are grouped by vertical centre instead of a 4px top check). Commit f383b9ffe1 then re-derived the `distinct-15` and `stub` rendered-review recordings in place. It added `label_lines: []` to all 68 header captures. `broken_labels` kept the value the old code measured.

## Evidence

- `implementation/check-u5-measure-1794524941151-3224985.log` prints only `label_lines` for each site and width. No `broken_labels` value from the new code is recorded.
- The plan's D10 argument ("the `broken_labels` description change reads the same 0 values") holds for the rubric text change. It does not show that the new computation still gives 0 on those sites' dists.

## Learning

When a measure change both adds a field and changes how an existing field is computed, re-deriving fixtures by adding only the new field leaves the old field at a value the current code may no longer produce. Re-measure every field whose computation changed in the same pass, and record the values, before claiming the re-derived capture is what the current code yields. Judgment lesson.
