# page-kind-topic_cluster

Write in the voice and from the facts the quickref's writing brief names.
dilutor_link_count: the length of the brief's `dilutors[]` array
Do not emit `[[BODY_LINK_HOST]]` for this page kind.

- topic-intro
- question-list
- expert-guidance

In `question-list`, list the brief's `children[]` in sitemap order, one `[title](url)` Markdown link each — every child linked exactly once.

Write one `[worded anchor](url)` Markdown link per `dilutors[]` entry, `dilutor_link_count` links total, in body prose.

Disclaimer rule: see `subroutines/shared/disclaimer-instruction.md`.
