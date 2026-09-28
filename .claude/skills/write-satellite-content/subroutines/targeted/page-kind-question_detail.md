# page-kind-question_detail

Use persona_prompt_fragment and banned_word_prompt_fragment.
Read page_kind_anatomy before generation.
target_word_count_band: 800-1300
dilutor_link_count: 2-5
Emit [[BODY_LINK_HOST]] inside next-steps only when the brief carries `client_link`.

- question-title
- short-answer
- diagnostic-context
- next-steps
- expert-note

Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
