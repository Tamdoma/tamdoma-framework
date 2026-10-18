# Suggest Outbound Authority Linking

Judge external authority-link ideas from the citation URLs in the loaded context. Each idea carries `idea_id`, `source_page_id`, `target_url`, `anchor_text_options`, `authority_rationale`, and `source_url`.

The target must be a context citation URL and outside the banned and sibling domain sets, or the engine refuses `UNKNOWN_CANDIDATE`, `BANNED_DOMAIN_TARGET`, or `SATELLITE_SIBLING_TARGET`. Satellite sites are never linked to each other.
