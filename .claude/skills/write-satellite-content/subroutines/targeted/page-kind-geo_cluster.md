# page-kind-geo_cluster

Use persona_prompt_fragment and banned_word_prompt_fragment.
Read page_kind_anatomy before generation.
target_word_count_band: 650-1000
dilutor_link_count: 2-4
Do not emit `[[BODY_LINK_HOST]]` for this page kind.

- geo-intro
- local-question-list
- service-area-context

Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
