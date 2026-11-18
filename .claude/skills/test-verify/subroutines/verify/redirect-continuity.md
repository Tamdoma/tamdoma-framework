---
name: verify/redirect-continuity
parent_skill: test-verify
version: "1.0.0"
description: Independently prove that every eligible prior HTML and PDF server path is classified and the rebuilt static redirect file matches the approved map.
inputs:
  required:
    - key: existing_url_inventory_path
      type: path
      description: Canonical old-site URL inventory, built from a crawl and/or supplied URL lists.
    - key: approved_redirect_map_path
      type: path
      description: Frozen approved redirect map.
    - key: public_redirects_path
      type: path
      description: Source public/_redirects file.
    - key: dist_root
      type: path
      description: Freshly rebuilt Astro dist directory.
    - key: redirect_coverage_report_path
      type: path
      path_class: write-destination
      description: Destination for coverage-report.json.
  optional:
    - key: wrangler_config_path
      type: path
      description: Optional Wrangler static-assets config when deployment prep already exists.
outputs:
  - key: redirect-coverage-report
    type: path
---

# Redirect Continuity

Run the independent oracle:

```bash
bun .claude/skills/test-verify/scripts/verify-redirect-continuity.ts \
  --inventory <existing_url_inventory_path> \
  --approved <approved_redirect_map_path> \
  --public-redirects <public_redirects_path> \
  --dist-root <dist_root> \
  --report <redirect_coverage_report_path>
```

Pass `--wrangler-config <wrangler_config_path>` only when `wrangler_config_path` is given. Without it the verifier looks for `wrangler.json`, `wrangler.jsonc` and `wrangler.toml` in `<dist_root>`'s parent directory, records a skip when none exists, and fails when more than one does.

The verifier may import the versioned schemas but must not import emitter generation code; it keeps its own copy of the `# tamdoma:redirects:begin` / `# tamdoma:redirects:end` region markers. Only lines between that marker pair form the judged region: map parity (`Missing emitted rule`, `Emitted target mismatch`, `not terminal`), `Unexpected emitted rule source`, `not 301`, `Duplicate redirect rule source`, `shadows a built page`, and strict syntax checks apply to region lines only. `emitted_rule_count` counts region rules. All other lines are foreign: a foreign 3-field line parses leniently and joins only the whole-file rule budget and the first-match chain/loop graph (exact static hit, else first dynamic rule matched by `*` suffix or `:name` single-segment); a foreign rule with a region rule's source but different target or status reports a duplicate; equivalent fields pass regardless of spacing, a `200` or non-hop status ends the path, `http(s):` targets terminate after counting their redirect hop, and chains/loops are reported only when the path includes a region rule, including paths starting at foreign splat or placeholder sources. Other foreign text is unjudged except as static-budget lines. The whole file has independent limits of 2,000 static rules and 100 dynamic rules; dynamic rules do not consume the static allowance. Marker violations (repeated begin, stray end, unclosed begin) name the 1-based offending line; a file with no markers has an empty region. It derives each built page's exact final URL from `dist/` (`x.html` is `/x`, `x/index.html` is `/x/`, `index.html` is `/`; any other file is a terminal file URL at its own path) and fails on any unclassified eligible prior HTML and PDF server path, stale or missing built redirect file, noncanonical path-only emitted source, semantic rule defect, chain, loop, `live-route` source that is not an exact final URL, `redirect` or `merged` target that is neither an exact final URL nor a terminal file URL, emitted rule source equal to a built page's exact final URL, budget overflow, or custom Worker route shape. A confirmed `excluded` URL is listed visibly in the coverage report but is not by itself blocking.

coverage_basis: scope=census; surface=eligible prior HTML and PDF server paths classified against the approved redirect map and every emitted _redirects rule; renditions=public/_redirects, dist/_redirects, rebuilt dist file tree (the JSON report carries coverage_basis enforced by redirect-coverage-report.schema.json)

For live deployed verification of the emitted map against the serving site, `.claude/skills/test-verify/scripts/verify-deployed-redirects.ts` is the standalone deployed-check command documented in the `redirect-continuity` extension.
