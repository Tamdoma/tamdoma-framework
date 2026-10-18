# Suggest Dilutor Refresh

Judge dilutor swap ideas for pages whose current dilutor is stale. Each idea carries `idea_id`, `replace_url`, `rationale`, and `candidates` with at least one entry of `{url, title, source_url, rationale}`.

Every candidate URL is a context citation URL and differs from `replace_url`; the engine refuses `UNKNOWN_CANDIDATE` and `SELF_REPLACEMENT_DILUTOR`. The engine derives the target domain from the URL, so no verified flag or domain field is proposed.
