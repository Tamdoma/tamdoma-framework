# Suggest Internal Linking

Judge within-site page-to-page links only. Each idea carries `idea_id`, `source_page_id`, `target_page_id`, `anchor_text_options`, and `topical_authority_rationale`.

Source and target are loaded page ids on the same site and must differ; the engine refuses `SELF_TARGET_INTERNAL_LINK`. Respect the `(source, target)` recency key and `internal_link_recency_window_days`. Selection may use topic tags internally but creates no cluster-plan artifact.
