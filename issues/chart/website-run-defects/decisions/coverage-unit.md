# What is the unit for copy-coverage gates?

## Question
F21 D12 leaves open whether the mockup coverage gate and the render-coverage census compare paragraphs or sentences.

### Carries
Mockup coverage library fixes (A47-A49), render-coverage census (A101).

## Findings
(both) Paragraphs split differently across layout, so paragraph comparison fails on layout, not on dropped copy. Sentence comparison only fails on invented or dropped copy. The render census asks a different question (is the paragraph present at all), so paragraph stays right there.

## Resolution
Operator 2026-09-12: "1a". Sentences for the mockup gate, paragraphs for the render census. Foreclosed: paragraph matching in the mockup gate.
