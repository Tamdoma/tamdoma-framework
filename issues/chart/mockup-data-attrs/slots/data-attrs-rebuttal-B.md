# Q1: Disagreement

**R1. The lookbehind option does not satisfy the merged promise that `data-*` suffixes never match.** `(?<![\w-])` still permits a match after `:` or `.`, so `data-widget:src="/hook/"` and `data-widget.src="/hook/"` enter the scalar matcher. The same hole applies to the srcset matcher. This is visible directly from the expression, without a test run.

Evidence: the merged Options give that exact lookbehind and explicitly note that it preserves `xlink:href` because `:` is permitted. The scalar and srcset passes in `.claude/skills/_shared/scripts/mockup-dependencies.ts:53,56` map matched values, and `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts:42,43` collect them independently.

Keep the positive attribute separator and list any retained names explicitly, including the intentional `<video data-src>` exception. If `xlink:href` coverage is retained, name it explicitly rather than permitting arbitrary prefixes. This preserves the complete-name contract while accommodating required resource bindings.
