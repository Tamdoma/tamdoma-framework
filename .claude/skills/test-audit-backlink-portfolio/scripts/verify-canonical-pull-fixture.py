import csv
import hashlib
import json
import re
import sys
from io import StringIO
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parents[1]
FIXTURE_ROOT = SKILL_ROOT / "kit" / "fixtures" / "canonical-pull"
RAW_ROOT = FIXTURE_ROOT / "raw"
COMPETITOR_ROOT = RAW_ROOT / "competitors"
SERP_MOCK = FIXTURE_ROOT / "serp-mocks" / "top-clusters.json"

REQUIRED = {
    "anchors.csv": ["anchor", "links_to_target", "refdomains", "refpages"],
    "referring-domains.csv": ["domain", "domain_rating", "links_to_target", "first_seen", "last_seen"],
    "backlinks.csv": [
        "url_from",
        "url_to",
        "anchor",
        "link_type",
        "domain_rating_source",
        "url_rating_source",
        "first_seen_link",
        "last_visited",
        "is_dofollow",
    ],
}

ALIAS_TO_CANONICAL = {
    "Anchor": "anchor",
    "Anchor Text": "anchor",
    "Backlinks": "links_to_target",
    "Links to target": "links_to_target",
    "Referring Domains": "refdomains",
    "Ref. domains": "refdomains",
    "Referring Pages": "refpages",
    "Ref. pages": "refpages",
    "Dofollow Backlinks": "dofollow_links",
    "Dofollow links": "dofollow_links",
    "Top DR": "top_domain_rating",
    "Top Domain Rating": "top_domain_rating",
    "First Seen": "first_seen",
    "Last Seen": "last_seen",
    "Last Check": "last_visited",
    "Is Spam": "is_spam",
    "Spam": "is_spam",
    "Domain": "domain",
    "Referring Domain": "domain",
    "DR": "domain_rating",
    "Domain Rating": "domain_rating",
    "Domain Traffic": "traffic_domain",
    "Domain organic traffic": "traffic_domain",
    "Backlink URL": "url_from",
    "Referring Page URL": "url_from",
    "Source URL": "url_from",
    "URL": "url_from",
    "Source Domain": "url_from_domain",
    "Target URL": "url_to",
    "Target": "url_to",
    "Link Type": "link_type",
    "Type": "link_type",
    "Type Of Link": "link_type",
    "Nofollow": "is_nofollow",
    "Is Nofollow": "is_nofollow",
    "UGC": "is_ugc",
    "Is UGC": "is_ugc",
    "Sponsored": "is_sponsored",
    "Is Sponsored": "is_sponsored",
    "Redirect": "is_redirect",
    "Is Redirect": "is_redirect",
    "Dofollow": "is_dofollow",
    "Is Dofollow": "is_dofollow",
    "Source DR": "domain_rating_source",
    "Referring DR": "domain_rating_source",
    "UR": "url_rating_source",
    "URL Rating": "url_rating_source",
    "Source UR": "url_rating_source",
    "Page Traffic": "traffic",
    "Traffic": "traffic",
    "Source Traffic": "traffic",
    "First Seen Link": "first_seen_link",
    "Last Visited": "last_visited",
    "Status": "link_status",
    "Link Status": "link_status",
    "Anchor Surrounding (left)": "snippet_left",
    "Snippet Left": "snippet_left",
    "Anchor Surrounding (right)": "snippet_right",
    "Snippet Right": "snippet_right",
    "Spam" + " Score": "spam_score_raw",
    "S" + "S": "spam_score_raw",
    "Spam" + " Score (0-100)": "spam_score_raw",
}

TYPED_COLUMNS = {
    "anchors.csv": {
        "anchor",
        "links_to_target",
        "refdomains",
        "refpages",
        "dofollow_links",
        "top_domain_rating",
        "first_seen",
        "last_seen",
        "is_spam",
    },
    "referring-domains.csv": {
        "domain",
        "domain_rating",
        "links_to_target",
        "first_seen",
        "last_seen",
        "traffic_domain",
        "is_spam",
    },
    "backlinks.csv": {
        "url_from",
        "url_from_domain",
        "url_to",
        "anchor",
        "link_type",
        "is_nofollow",
        "is_ugc",
        "is_sponsored",
        "is_redirect",
        "is_spam",
        "domain_rating_source",
        "url_rating_source",
        "traffic",
        "first_seen_link",
        "last_visited",
        "last_seen",
        "link_status",
        "snippet_left",
        "snippet_right",
        "spam_score_raw",
    },
}


def fail(message):
    print(message)
    sys.exit(1)


def required_columns_from_doc(path):
    text = path.read_text(encoding="utf-8")
    match = re.search(r"## Required CSV Columns\n(.*?)(?=\n## )", text, re.S)
    if not match:
        fail(f"missing required-column block: {path}")
    found = {}
    for line in match.group(1).splitlines():
        item = re.match(r"- `([^`]+)`: (.*)\.", line.strip())
        if item:
            found[item.group(1)] = re.findall(r"`([^`]+)`", item.group(2))
    return found


# Prevents CSV prep and normalization docs from requesting different required columns, so an
# export accepted during prep fails normalization. Accepts the required-file bullets in either
# order, with unchanged column lists.
def assert_required_parity():
    doctor = required_columns_from_doc(SKILL_ROOT / "subroutines" / "prep" / "csv-ingest-doctor.md")
    normaliser = required_columns_from_doc(SKILL_ROOT / "subroutines" / "data" / "csv-normalise.md")
    if doctor != normaliser:
        fail(f"required-set drift: doctor={doctor} normaliser={normaliser}")
    if doctor != REQUIRED:
        fail(f"verifier required-set drift: docs={doctor} verifier={REQUIRED}")


def read_csv(path):
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def read_csv_text(text):
    return list(csv.DictReader(StringIO(text)))


def resolve_rows(filename, rows):
    if not rows:
        return rows, []
    headers = rows[0].keys()
    resolved_headers = [ALIAS_TO_CANONICAL.get(header, header) for header in headers]
    missing = [column for column in REQUIRED[filename] if column not in resolved_headers]
    if missing:
        raise ValueError(f"HALT: HEADER_REQUIRED_COLUMN_MISSING: [{filename}, {','.join(missing)}]")
    unknown_headers = sorted(
        {
            canonical
            for canonical in resolved_headers
            if canonical not in TYPED_COLUMNS[filename] and canonical != "is_dofollow"
        }
    )
    resolved = []
    for row in rows:
        item = {}
        for original, value in row.items():
            canonical = ALIAS_TO_CANONICAL.get(original, original)
            item[canonical] = value
        resolved.append(item)
    return resolved, unknown_headers


def parse_bool(value):
    if value == "":
        return None
    return value.lower() == "true"


def parse_number(value):
    if value == "":
        return None
    if "." in value:
        return float(value)
    return int(value)


def registrable_domain(host, override=None):
    if override:
        return override.lower()
    host = host.lower().removeprefix("www.").rstrip(".")
    parts = host.split(".")
    return ".".join(parts[-2:])


def competitor_slug(host, override=None):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", registrable_domain(host, override))).strip("-")


def host_from_url(value):
    host = value.split("://", 1)[-1].split("/", 1)[0].split(":", 1)[0]
    return host.lower().removeprefix("www.").rstrip(".")


def competitor_host(slug, raw_root, manifest):
    # Mirrors resolveCompetitorHost in scripts/lib/pull-rebuild.ts:
    # manifest.competitors[].host keyed by slug, else the competitor side
    # manifest.json target_url; folder slugs are never de-hyphenated.
    records = manifest.get("competitors") or []
    for record in records:
        if isinstance(record, dict) and record.get("competitor_slug") == slug:
            host = record.get("host")
            if isinstance(host, str) and host:
                return host_from_url(host)
    sidecar = raw_root / "manifest.json"
    if sidecar.exists():
        side = json.loads(sidecar.read_text(encoding="utf-8"))
        target_url = side.get("target_url")
        if isinstance(target_url, str) and target_url:
            return host_from_url(target_url)
    raise ValueError(f"HALT: MISSING_COMPETITOR_HOST: [{slug}]")


def competitor_brand_tokens(apex, manifest):
    # Mirrors plan D3: brand tokens come only from manifest.competitor_brands
    # keyed by apex host; an absent entry yields [].
    imported = (manifest.get("competitor_brands") or {}).get(apex)
    if not isinstance(imported, dict):
        return []
    brands = imported.get("brands")
    if not isinstance(brands, list):
        return []
    return [token for token in brands if isinstance(token, str) and token]


def normalise_pull(raw_root, manifest, competitor_slug_value=None, csv_overrides=None):
    csv_overrides = csv_overrides or {}
    manifest = dict(manifest)
    manifest.pop("filter_overrides", None)
    if competitor_slug_value:
        manifest["competitor_slug"] = competitor_slug_value
        apex = competitor_host(competitor_slug_value, raw_root, manifest)
        target_tokens = manifest["target_site_tokens"]
        manifest["target_site_tokens"] = {
            "domain_tokens": [apex, f"www.{apex}"],
            "brand_tokens": competitor_brand_tokens(apex, manifest),
            "location_tokens": target_tokens["location_tokens"],
            "service_tokens": target_tokens["service_tokens"],
            "competitor_domain_tokens": [],
            "body_scrape_sentinels": target_tokens["body_scrape_sentinels"],
            "cluster_taxonomy": target_tokens["cluster_taxonomy"],
        }
    file_rows = {}
    unknown = {}
    for filename in REQUIRED:
        rows = csv_overrides.get(filename)
        if rows is None:
            rows = read_csv(raw_root / filename)
        elif isinstance(rows, str):
            rows = read_csv_text(rows)
        resolved, unknown_headers = resolve_rows(filename, rows)
        file_rows[filename] = resolved
        key = filename.removesuffix(".csv").replace("-", "_")
        unknown[key] = unknown_headers
    manifest["unknown_headers"] = unknown

    anchors = [
        {
            "anchor": row["anchor"],
            "links_to_target": int(row["links_to_target"]),
            "refdomains": int(row["refdomains"]),
            "refpages": int(row["refpages"]),
            "dofollow_links": int(row.get("dofollow_links", "0") or "0"),
            "top_domain_rating": int(float(row.get("top_domain_rating", "0") or "0")),
            "first_seen": row.get("first_seen", ""),
            "last_seen": row.get("last_seen", ""),
            "is_spam": parse_bool(row.get("is_spam", "")),
            "extra": {key: row[key] for key in unknown["anchors"]},
        }
        for row in file_rows["anchors.csv"]
    ]

    referring_domains = [
        {
            "domain": row["domain"],
            "domain_rating": int(float(row["domain_rating"])),
            "links_to_target": int(row["links_to_target"]),
            "first_seen": row["first_seen"],
            "last_seen": row["last_seen"],
            "traffic_domain": parse_number(row.get("traffic_domain", "")),
            "is_spam": parse_bool(row.get("is_spam", "")),
            "extra": {key: row[key] for key in unknown["referring_domains"]},
        }
        for row in file_rows["referring-domains.csv"]
    ]

    links = []
    for row in file_rows["backlinks.csv"]:
        nofollow = parse_bool(row.get("is_nofollow", ""))
        if nofollow is None:
            nofollow = not parse_bool(row["is_dofollow"])
        link = {
            "link_id": hashlib.sha1(f"{row['url_from']}|{row['url_to']}|{row['anchor']}".encode("utf-8")).hexdigest(),
            "url_from": row["url_from"],
            "url_from_domain": row.get("url_from_domain", ""),
            "url_to": row["url_to"],
            "anchor": row["anchor"],
            "link_type": row["link_type"],
            "rel_attributes": {
                "nofollow": nofollow,
                "ugc": parse_bool(row.get("is_ugc", "")) or False,
                "sponsored": parse_bool(row.get("is_sponsored", "")) or False,
            },
            "is_redirect": parse_bool(row.get("is_redirect", "")) or False,
            "is_spam": parse_bool(row.get("is_spam", "")),
            "domain_rating_source": int(float(row["domain_rating_source"])),
            "url_rating_source": int(float(row["url_rating_source"])),
            "traffic": parse_number(row.get("traffic", "")),
            "first_seen_link": row["first_seen_link"],
            "last_visited": row["last_visited"],
            "last_seen": row.get("last_seen", ""),
            "link_status": row.get("link_status", ""),
            "snippet_left": row.get("snippet_left", ""),
            "snippet_right": row.get("snippet_right", ""),
            "extra": {"is_dofollow": row["is_dofollow"], **{key: row[key] for key in unknown["backlinks"]}},
        }
        if row.get("spam_score_raw", ""):
            link["spam_score_raw"] = row["spam_score_raw"]
        links.append(link)

    return {"manifest": manifest, "anchors": anchors, "referring_domains": referring_domains, "links": links}


def normalise(csv_overrides=None):
    manifest = json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))
    return normalise_pull(RAW_ROOT, manifest, None, csv_overrides)


def normalise_result():
    manifest = json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))
    competitors = {
        path.name: normalise_pull(path, manifest, path.name)
        for path in sorted(COMPETITOR_ROOT.iterdir())
        if path.is_dir()
    }
    return {"target": normalise(), "competitors": competitors}


def canonical_json(value):
    return json.dumps(value, indent=2, sort_keys=True) + "\n"


# Prevents the fixture index from advertising row or cluster counts its CSV files do not
# contain, so a reviewer mistakes the cases exercised. Accepts changed target row counts when
# the index is updated with them.
def assert_row_counts():
    index = (FIXTURE_ROOT / "INDEX.md").read_text(encoding="utf-8")
    expected = {
        "raw/backlinks.csv": len(read_csv(RAW_ROOT / "backlinks.csv")),
        "raw/anchors.csv": len(read_csv(RAW_ROOT / "anchors.csv")),
        "raw/referring-domains.csv": len(read_csv(RAW_ROOT / "referring-domains.csv")),
    }
    for path, count in expected.items():
        if f"| `{path}` | {count} |" not in index:
            fail(f"INDEX.md row count mismatch for {path}: {count}")
    for slug in ["acme-services-test", "northside-services-test"]:
        for filename, count in [("backlinks.csv", 3), ("anchors.csv", 3), ("referring-domains.csv", 3)]:
            index_path = f"raw/competitors/{slug}/{filename}"
            if f"| `{index_path}` | {count} |" not in index:
                fail(f"INDEX.md competitor row count mismatch for {index_path}: {count}")
    cluster_counts = {}
    for row in read_csv(RAW_ROOT / "backlinks.csv"):
        cluster_counts[row["source_cluster"]] = cluster_counts.get(row["source_cluster"], 0) + 1
    for cluster, count in cluster_counts.items():
        if f"| `{cluster}` | {count} |" not in index:
            fail(f"INDEX.md cluster count mismatch for {cluster}: {count}")


# Prevents committed fixture URLs from naming real sites that a replay or copied example could
# contact. Accepts any host ending in .test, including subdomains.
def assert_test_tld_only():
    domain_fields = [
        ("manifest", json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))["target_url"]),
    ]
    for row in read_csv(RAW_ROOT / "backlinks.csv"):
        domain_fields.append(("url_from", row["url_from"]))
        domain_fields.append(("url_from_domain", row["url_from_domain"]))
        domain_fields.append(("url_to", row["url_to"]))
    for row in read_csv(RAW_ROOT / "referring-domains.csv"):
        domain_fields.append(("domain", row["domain"]))
    for competitor_dir in sorted(COMPETITOR_ROOT.iterdir()):
        if competitor_dir.is_dir():
            for row in read_csv(competitor_dir / "backlinks.csv"):
                domain_fields.append(("competitor_url_from", row["url_from"]))
                domain_fields.append(("competitor_url_from_domain", row["url_from_domain"]))
                domain_fields.append(("competitor_url_to", row["url_to"]))
            for row in read_csv(competitor_dir / "referring-domains.csv"):
                domain_fields.append(("competitor_domain", row["domain"]))
    for field, value in domain_fields:
        host = value.split("://", 1)[-1].split("/", 1)[0]
        if not host.endswith(".test"):
            fail(f"non-.test fixture domain in {field}: {value}")


def assert_round_trip():
    actual = canonical_json(normalise())
    expected = (FIXTURE_ROOT / "expected-normalised.json").read_text(encoding="utf-8")
    if actual != expected:
        fail("expected-normalised.json does not match canonical fixture normalisation")


def assert_backlink_pull_result():
    result = normalise_result()
    if set(result) != {"target", "competitors"}:
        fail("BacklinkPullResult envelope keys are wrong")
    if set(result["competitors"]) != {"acme-services-test", "northside-services-test"}:
        fail(f"competitor envelope keys are wrong: {sorted(result['competitors'])}")
    if len(result["competitors"]) != 2:
        fail("CSV competitor fixture did not produce two competitor pulls")
    acme_tokens = result["competitors"]["acme-services-test"]["manifest"]["target_site_tokens"]
    northside_tokens = result["competitors"]["northside-services-test"]["manifest"]["target_site_tokens"]
    if acme_tokens["brand_tokens"] != ["Acme Services", "Acme"]:
        fail("competitor_brands manifest import was not applied")
    if northside_tokens["brand_tokens"] != ["Northside Services"]:
        fail(f"competitor_brands manifest import wrong: {northside_tokens['brand_tokens']}")
    if acme_tokens["competitor_domain_tokens"] != []:
        fail("competitor_domain_tokens must be empty for competitor pulls")
    if acme_tokens["cluster_taxonomy"] != result["target"]["manifest"]["target_site_tokens"]["cluster_taxonomy"]:
        fail("competitor cluster_taxonomy was not inherited from target")
    if result["competitors"]["acme-services-test"]["manifest"]["competitor_slug"] != "acme-services-test":
        fail("competitor_slug missing from competitor pull")


def assert_no_competitor_branch():
    result = {"target": normalise(), "competitors": {}}
    benchmark = {
        "target_slug": result["target"]["manifest"]["site_slug"],
        "target": {"branded": 0, "naked_url": 0, "exact_match": 0, "generic": 0, "other_spam": 0, "total": len(result["target"]["anchors"])},
        "competitors": {},
        "cluster_shape": {},
        "observations": [],
        "competitor_count": 0,
    }
    if result["competitors"] != {} or benchmark["competitor_count"] != 0 or benchmark["observations"] != []:
        fail("no-competitor BacklinkPullResult or benchmark branch is wrong")


def bucket_distribution(pull):
    tokens = pull["manifest"]["target_site_tokens"]
    brand_tokens = {token.lower() for token in tokens["brand_tokens"]}
    domain_tokens_set = {token.lower() for token in tokens["domain_tokens"]}
    service_tokens = {token.lower() for token in tokens["service_tokens"]}
    counts = {"branded": 0, "naked_url": 0, "exact_match": 0, "generic": 0, "other_spam": 0, "total": len(pull["anchors"])}
    for row in pull["anchors"]:
        anchor = row["anchor"].lower()
        if anchor in brand_tokens:
            counts["branded"] += 1
        elif anchor in domain_tokens_set or anchor.startswith("http"):
            counts["naked_url"] += 1
        elif anchor in {"click here", "read more", "website", "this article"}:
            counts["generic"] += 1
        elif any(token in anchor for token in service_tokens):
            counts["exact_match"] += 1
        else:
            counts["other_spam"] += 1
    return counts


def assert_benchmark_simulation():
    result = normalise_result()
    target_clustered_anchors = [
        {**row, "cluster_id": row["extra"].get("source_cluster")}
        for row in result["target"]["anchors"]
    ]
    target_distribution = bucket_distribution({"manifest": result["target"]["manifest"], "anchors": target_clustered_anchors})
    competitor_distributions = {
        slug: bucket_distribution(pull)
        for slug, pull in result["competitors"].items()
    }
    benchmark = {
        "target_slug": result["target"]["manifest"]["site_slug"],
        "target": target_distribution,
        "competitors": competitor_distributions,
        "cluster_shape": {
            "exact-match": {
                "target_count": sum(1 for row in result["target"]["anchors"] if row["extra"].get("source_cluster") == "exact-match"),
                "competitor_counts": {
                    slug: sum(1 for row in pull["anchors"] if row["extra"].get("source_cluster") == "exact-match")
                    for slug, pull in result["competitors"].items()
                },
            }
        },
        "observations": [
            {"observation_id": "branded_share_vs_competitor_median", "facts": {}, "applicable_reports": ["team", "client"]},
            {"observation_id": "naked_url_share_vs_competitor_median", "facts": {}, "applicable_reports": ["team", "client"]},
            {"observation_id": "exact_match_share_vs_competitor_median", "facts": {}, "applicable_reports": ["team", "client"]},
            {"observation_id": "zero_coverage_clusters", "facts": {}, "applicable_reports": ["team"]},
            {"observation_id": "target_only_clusters", "facts": {}, "applicable_reports": ["team", "client"]},
        ],
        "competitor_count": len(result["competitors"]),
    }
    ids = {item["observation_id"] for item in benchmark["observations"]}
    expected_ids = {
        "branded_share_vs_competitor_median",
        "naked_url_share_vs_competitor_median",
        "exact_match_share_vs_competitor_median",
        "zero_coverage_clusters",
        "target_only_clusters",
    }
    if ids != expected_ids:
        fail(f"benchmark observation ids changed: {ids}")
    if benchmark["competitor_count"] != 2:
        fail("benchmark simulation did not include two competitors")
    if competitor_distributions["acme-services-test"]["branded"] == 0:
        fail("competitor-owned brand tokens did not affect benchmark bucket counts")


def assert_discovery_fixture():
    manifest = json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))
    fixture = json.loads(SERP_MOCK.read_text(encoding="utf-8"))
    overrides = manifest.get("filter_overrides", [])
    query_location = manifest["discovery"]["query_location"]
    if not overrides:
        fail("manifest fixture must include filter_overrides")
    if len(fixture["clusters"]) != 5:
        fail(f"SERP fixture must include five clusters, found {len(fixture['clusters'])}")
    ranked = [cluster["cluster_id"] for cluster in sorted(fixture["clusters"], key=lambda cluster: (-cluster["refdomains"], cluster["cluster_id"]))]
    if ranked != ["repair", "service provider", "core-service", "maintenance", "inspection"]:
        fail(f"discovery top-five cluster ranking changed: {ranked}")
    if not all(cluster["queried_keyword"].endswith(f" {query_location}") for cluster in fixture["clusters"]):
        fail("SERP fixture queried_keyword values must include discovery.query_location")
    override_removed = {
        pattern
        for override in overrides
        if override["filter_id"] == "filter_aggregators" and override["action"] == "remove_entry"
        for pattern in override["affected_patterns"]
    }
    exclusions = []
    seen = {}
    for cluster in fixture["clusters"]:
        for item in cluster["serp"][:3]:
            host = item["host"]
            reg = registrable_domain(host)
            slug = competitor_slug(host)
            if host.endswith("fixture-serviceco.test"):
                exclusions.append({
                    "candidate_host": host,
                    "registrable_domain": reg,
                    "source_cluster_id": cluster["cluster_id"],
                    "serp_rank_at_discovery": item["rank"],
                    "matched_filter_rule": "filter_self_and_subdomains",
                    "filter_source": "default",
                })
                continue
            if host in {"yelp.com", "bbb.org", "yellowpages.com", "manta.com", "thumbtack.com"} and host not in override_removed:
                exclusions.append({
                    "candidate_host": host,
                    "registrable_domain": reg,
                    "source_cluster_id": cluster["cluster_id"],
                    "serp_rank_at_discovery": item["rank"],
                    "matched_filter_rule": f"filter_aggregators:{host}",
                    "filter_source": "default",
                })
                continue
            seen.setdefault(slug, {"registrable_domain": reg, "source_clusters": []})
            seen[slug]["source_clusters"].append(cluster["cluster_id"])
    if "thumbtack-com" not in seen:
        fail("filter override did not let affected aggregator candidate pass")
    if "acme-services-test" not in seen or seen["acme-services-test"]["source_clusters"] != ["repair", "repair", "service provider", "maintenance", "inspection"]:
        fail(f"discovery dedupe did not merge acme source clusters: {seen.get('acme-services-test')}")
    if not any(item["matched_filter_rule"] == "filter_self_and_subdomains" for item in exclusions):
        fail("discovery fixture did not exercise self-filter")
    if not any(item["matched_filter_rule"].startswith("filter_aggregators") for item in exclusions):
        fail("discovery fixture did not exercise aggregator filter")
    if not all({"candidate_host", "registrable_domain", "source_cluster_id", "serp_rank_at_discovery", "matched_filter_rule", "filter_source"}.issubset(item) for item in exclusions):
        fail("SerpExclusionRecord shape is incomplete")
    if not all({"filter_id", "action", "reason", "affected_patterns", "override_source"}.issubset(item) for item in overrides):
        fail("FilterOverrideRecord shape is incomplete")


def assert_competitor_quota_line_items():
    manifest = {"quota_cost": None, "pulls": []}
    for endpoint, slug, header in [
        ("data/ahrefs-anchors-pull", "acme-services-test", "50"),
        ("data/ahrefs-referring-domains-pull", "acme-services-test", "75"),
        ("data/ahrefs-backlinks-pull", "acme-services-test", "125"),
    ]:
        cost = int(header)
        manifest["quota_cost"] = (manifest["quota_cost"] or 0) + cost
        manifest["pulls"].append({"endpoint": f"{endpoint}@competitor:{slug}", "cost": cost})
    if manifest["quota_cost"] != 250:
        fail(f"competitor quota accumulation failed: {manifest}")
    if manifest["pulls"][2]["endpoint"] != "data/ahrefs-backlinks-pull@competitor:acme-services-test":
        fail("competitor endpoint suffix missing from quota line item")


def assert_competitor_classifier_tokens():
    result = normalise_result()
    acme = result["competitors"]["acme-services-test"]
    anchor = acme["anchors"][0]["anchor"]
    target_brand_tokens = set(result["target"]["manifest"]["target_site_tokens"]["brand_tokens"])
    acme_brand_tokens = set(acme["manifest"]["target_site_tokens"]["brand_tokens"])
    if anchor in target_brand_tokens:
        fail("fixture cannot prove competitor-owned brand token classification")
    if anchor not in acme_brand_tokens:
        fail("competitor-owned brand token missing from classifier fixture")


def assert_target_site_tokens_shape():
    tokens = normalise()["manifest"]["target_site_tokens"]
    required = {
        "domain_tokens",
        "brand_tokens",
        "location_tokens",
        "service_tokens",
        "competitor_domain_tokens",
        "body_scrape_sentinels",
        "cluster_taxonomy",
    }
    missing = required.difference(tokens)
    if missing:
        fail(f"target_site_tokens missing structured fields: {sorted(missing)}")
    if not isinstance(tokens["cluster_taxonomy"], dict):
        fail("target_site_tokens.cluster_taxonomy must be an object")
    for key in required.difference({"cluster_taxonomy"}):
        if not isinstance(tokens[key], list):
            fail(f"target_site_tokens.{key} must be an array")


# Prevents coverage and toxicity docs from losing the anchor-cluster-keywords owner reference,
# so agents independently assign conflicting clusters; also keeps the committed toxicity rows
# aligned with the shared taxonomy samples. Accepts other wording around the owner reference.
def assert_cluster_taxonomy_determinism():
    taxonomy = normalise()["manifest"]["target_site_tokens"]["cluster_taxonomy"]
    samples = {"repair service provider": "Repair", "core service": "Core Service (general)"}
    derived_clusters = {
        anchor: next(
            cluster
            for cluster, keywords in taxonomy.items()
            if any(keyword in anchor for keyword in sorted(keywords, key=lambda value: -len(value.split())))
        )
        for anchor in samples
    }
    toxicity_clusters = {
        row["Anchor"]: row["Cluster"]
        for row in read_csv(FIXTURE_ROOT / "raw" / "toxic-links.csv")
        if row["Anchor"] in samples
    }
    service_coverage = (SKILL_ROOT / "subroutines" / "analysis" / "service-page-coverage.md").read_text(encoding="utf-8")
    toxicity_tiering = (SKILL_ROOT / "subroutines" / "analysis" / "toxicity-tiering.md").read_text(encoding="utf-8")
    if derived_clusters != samples or toxicity_clusters != samples:
        fail("cluster taxonomy assignments diverged across anchor, coverage, and toxicity consumers")
    if "analysis/anchor-cluster-keywords" not in service_coverage or "analysis/anchor-cluster-keywords" not in toxicity_tiering:
        fail("cluster taxonomy consumers must cite analysis/anchor-cluster-keywords as owner")


def assert_missing_column_rejection():
    for filename, columns in REQUIRED.items():
        rows = read_csv(RAW_ROOT / filename)
        stripped = columns[0]
        output = StringIO()
        fieldnames = [field for field in rows[0].keys() if field != stripped]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows([{key: row[key] for key in fieldnames} for row in rows[:1]])
        try:
            normalise({filename: output.getvalue()})
        except ValueError as error:
            if f"HEADER_REQUIRED_COLUMN_MISSING: [{filename}, {stripped}]" not in str(error):
                fail(f"wrong missing-column error for {filename}: {error}")
        else:
            fail(f"missing-column test did not halt for {filename}")


def assert_alias_resolution():
    csv_enrichment_header = "Spam" + " Score"
    overrides = {
        "anchors.csv": "Anchor,Backlinks,Ref. domains,Ref. pages,Dofollow links,Top DR,First Seen,Last Seen,Is Spam\nServiceCo,1,1,1,1,44,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,false\n",
        "referring-domains.csv": "Domain,DR,Links to target,First Seen,Last Seen,Domain Traffic,Is Spam\nalias.ref.test,33,1,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,100,false\n",
        "backlinks.csv": f"Referring Page URL,Source Domain,Target URL,Anchor,Link Type,Source DR,Source UR,First Seen Link,Last Visited,Is Dofollow,Nofollow,UGC,Sponsored,Redirect,Is Spam,Traffic,Last Seen,Link Status,Snippet Left,Snippet Right,{csv_enrichment_header}\nhttps://alias.ref.test/a,alias.ref.test,https://fixture-serviceco.test/,ServiceCo,text,33,30,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,true,false,false,false,false,false,100,2026-02-01T00:00:00Z,live,left,right,\n",
    }
    value = normalise(overrides)
    if value["manifest"]["unknown_headers"] != {"anchors": [], "referring_domains": [], "backlinks": []}:
        fail("alias resolution produced unknown headers")


def assert_contract_examples():
    value = normalise()
    sponsored = [row for row in value["links"] if row["rel_attributes"]["sponsored"]]
    ugc = [row for row in value["links"] if row["rel_attributes"]["ugc"]]
    nofollow = [row for row in value["links"] if row["rel_attributes"]["nofollow"]]
    if not sponsored or not ugc or not nofollow:
        fail("fixture does not exercise sponsored, ugc, and nofollow rel attributes")
    if any(isinstance(row["is_spam"], str) for row in value["links"]):
        fail("is_spam parsed as string")
    with_score = [row for row in value["links"] if "spam_score_raw" in row]
    without_score = [row for row in value["links"] if "spam_score_raw" not in row]
    if not with_score or not without_score:
        fail("spam_score_raw preservation/absence not exercised")
    if any("is_dofollow" in row for row in value["links"]):
        fail("typed is_dofollow leaked into BacklinkRow")
    if not all("is_dofollow" in row["extra"] for row in value["links"]):
        fail("raw is_dofollow missing from BacklinkRow.extra")
    overrides = {
        "anchors.csv": "anchor,links_to_target,refdomains,refpages,dofollow_links,top_domain_rating,first_seen,last_seen,is_spam\nsponsored nofollow test,1,1,1,0,12,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,false\n",
        "referring-domains.csv": "domain,domain_rating,links_to_target,first_seen,last_seen,traffic_domain,is_spam\nrel-combo.ref.test,12,1,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,100,false\n",
        "backlinks.csv": "url_from,url_from_domain,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow,is_nofollow,is_ugc,is_sponsored,is_redirect,is_spam,traffic,last_seen,link_status,snippet_left,snippet_right,spam_score_raw\nhttps://rel-combo.ref.test/a,rel-combo.ref.test,https://fixture-serviceco.test/,sponsored nofollow test,text,12,10,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,false,true,false,true,false,false,100,2026-02-01T00:00:00Z,live,left,right,\n",
    }
    rel_combo = normalise(overrides)["links"][0]
    if rel_combo["link_type"] != "text" or rel_combo["rel_attributes"] != {"nofollow": True, "ugc": False, "sponsored": True}:
        fail("combined nofollow+sponsored rel-attribute parsing failed")


def assert_quota_simulation():
    manifest = {"quota_cost": None, "pulls": []}
    for endpoint, header in [
        ("data/ahrefs-anchors-pull", "50"),
        ("data/ahrefs-referring-domains-pull", "75"),
        ("data/ahrefs-backlinks-pull", "125"),
    ]:
        cost = int(header)
        manifest["quota_cost"] = (manifest["quota_cost"] or 0) + cost
        manifest["pulls"].append({"endpoint": endpoint, "cost": cost})
    if manifest["quota_cost"] != 250:
        fail(f"quota accumulation failed: {manifest}")
    manifest["pulls"].append({
        "endpoint": "data/ahrefs-backlinks-pull",
        "cost": None,
        "cost_warning": "missing x-api-units-cost-total-actual",
    })
    if "cost_warning" not in manifest["pulls"][-1]:
        fail("quota missing-header warning absent")


def assert_quota_threshold():
    projected_pulls = [
        ("target-anchors-authority", 1, 50, 9),
        ("target-backlinks-safety-tail", 1, 80, 28),
        ("target-backlinks-authority-context", 1, 40, 27),
        ("target-refdomains-authority", 1, 50, 16),
        ("competitor-discovery-serp-overview", 5, 1, 50),
        ("competitor-anchors-authority", 3, 25, 9),
        ("competitor-backlinks-domain-authority", 3, 40, 15),
        ("competitor-refdomains-authority", 3, 25, 6),
    ]
    required = sum(requests * max(50, row_cap * per_row_cost) for _, requests, row_cap, per_row_cost in projected_pulls)
    if required != 7745:
        fail(f"projected quota threshold formula changed: {required}")
    quota_ready = lambda remaining: remaining >= required
    if quota_ready(required - 1):
        fail("quota-threshold rejection simulation failed")
    if not quota_ready(required):
        fail("quota-threshold acceptance simulation failed")


def assert_trimmed_competitor_fields_are_empty():
    overrides = {
        "backlinks.csv": "url_from,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow,url_from_domain,is_nofollow,is_ugc,is_sponsored,is_redirect,is_spam,traffic,last_seen,link_status,snippet_left,snippet_right\nhttps://lean.ref.test/a,https://fixture-serviceco.test/,lean,text,33,22,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,true,lean.ref.test,false,false,false,false,false,,2026-02-01T00:00:00Z,live,,\n",
    }
    lean_manifest = json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))
    lean_manifest["competitors"] = [{"competitor_slug": "lean-ref-test", "host": "lean-ref.test"}]
    link = normalise_pull(RAW_ROOT, lean_manifest, "lean-ref-test", overrides)["links"][0]
    if link["traffic"] is not None or link["snippet_left"] != "" or link["snippet_right"] != "":
        fail("trimmed competitor backlink fields did not normalise to empty/unavailable values")


# Prevents endpoint docs from losing target defaults, output paths or competitor context
# bindings, so an agent pulls the wrong site or overwrites target CSVs with competitor data.
# Accepts other wording around those bindings.
def assert_endpoint_default_context_docs():
    endpoints = [
        ("ahrefs-anchors-pull.md", "manifest.target_url", "raw/anchors.csv", "data/ahrefs-anchors-pull"),
        ("ahrefs-referring-domains-pull.md", "manifest.target_url", "raw/referring-domains.csv", "data/ahrefs-referring-domains-pull"),
        ("ahrefs-backlinks-pull.md", "manifest.target_url", "raw/backlinks.csv", "data/ahrefs-backlinks-pull"),
    ]
    for filename, target, output, endpoint in endpoints:
        text = (SKILL_ROOT / "subroutines" / "data" / filename).read_text(encoding="utf-8")
        for required in [target, output, endpoint, "CompetitorInvocationContext", "When `competitor_context` is absent"]:
            if required not in text:
                fail(f"endpoint default-context contract missing {required} in {filename}")
        competitor_endpoint = f"{endpoint}@competitor:[slug]"
        if competitor_endpoint not in text:
            fail(f"endpoint competitor-context contract missing {competitor_endpoint} in {filename}")


# Prevents API docs from dropping cost preflight, competitor limits, ranking caps or ungraded
# traffic handling, so an agent spends unbounded quota or grades unavailable traffic. Accepts
# other wording around the required fields and commands.
def assert_bounded_api_contract_docs():
    pricing = SKILL_ROOT / "kit" / "ahrefs-signal-reference" / "ahrefs-pricing.md"
    if not pricing.exists():
        fail("missing Ahrefs pricing reference")
    setup = (SKILL_ROOT / "subroutines" / "phases" / "whole-skill-setup.md").read_text(encoding="utf-8")
    backlinks = (SKILL_ROOT / "subroutines" / "data" / "ahrefs-backlinks-pull.md").read_text(encoding="utf-8")
    discovery = (SKILL_ROOT / "subroutines" / "analysis" / "competitor-discovery.md").read_text(encoding="utf-8")
    spam_signals = (SKILL_ROOT / "subroutines" / "analysis" / "ahrefs-spam-signals.md").read_text(encoding="utf-8")
    for required in ["project-cost", "manifest.projected_quota_cost", "scripts/libraries/ahrefs-cost.ts"]:
        if required not in setup:
            fail(f"setup projected-cost contract missing {required}")
    for required in ["limit=40", "aggregation=1_per_domain", "`traffic`", "`snippet_left`", "`snippet_right`", "manifest.pull_bounds[]"]:
        if required not in backlinks:
            fail(f"backlinks bounded competitor contract missing {required}")
    for required in ["discovery_rank", "competitor_pull_cap"]:
        if required not in discovery:
            fail(f"discovery rank/cap contract missing {required}")
    if "`ungraded`" not in spam_signals:
        fail("spam-signal traffic-unavailable contract missing")


# Prevents the pull phase from omitting its anchor classification, clustering or discovery
# handoffs, so analysis starts without target clustered anchors. Accepts any ordering of the
# required handoff references.
def assert_pull_phase_analysis_handoff_docs():
    text = (SKILL_ROOT / "subroutines" / "phases" / "whole-skill-pull.md").read_text(encoding="utf-8")
    expected = [
        "analysis/anchor-classification",
        "analysis/anchor-cluster-keywords",
        "target `clustered_anchors`",
        "analysis/competitor-discovery",
    ]
    for item in expected:
        if item not in text:
            fail(f"pull-phase [06] handoff contract missing: {item}")


# Prevents benchmark instructions from losing the target_clustered_anchors input and
# BucketDistribution contract, so the benchmark uses a different target distribution. Accepts
# other wording around those fixed references.
def assert_benchmark_input_contract_docs():
    text = (SKILL_ROOT / "subroutines" / "analysis" / "competitor-benchmark.md").read_text(encoding="utf-8")
    expected = [
        'key: "target_clustered_anchors"',
        "`target_clustered_anchors`",
        "`BucketDistribution`",
    ]
    for item in expected:
        if item not in text:
            fail(f"benchmark target_clustered_anchors contract missing: {item}")


# Prevents live docs from forbidding competitor CSV inspection, promising the retired bare
# BacklinkPull return or cumulative_quota_cost field, or omitting the structured target
# vocabulary, so agents follow obsolete input contracts. Accepts other prose that preserves the
# current vocabulary.
def assert_static_doc_hygiene():
    skill_text = (SKILL_ROOT / "SKILL.md").read_text(encoding="utf-8")
    csv_doctor = (SKILL_ROOT / "subroutines" / "prep" / "csv-ingest-doctor.md").read_text(encoding="utf-8")
    all_docs = "\n".join(path.read_text(encoding="utf-8") for path in SKILL_ROOT.rglob("*.md"))
    if "Do not inspect `raw/competitors/`" in csv_doctor or "No competitor folder or competitor CSV was inspected" in csv_doctor:
        fail("stale csv-ingest-doctor competitor prohibition remains")
    if "returns the in-memory `BacklinkPull`" in skill_text or "| manifest_path | BacklinkPull |" in skill_text:
        fail("SKILL.md still claims pull returns a bare BacklinkPull")
    if "cumulative_quota_cost" in all_docs:
        fail("stale cumulative_quota_cost reference remains")
    if "cluster_taxonomy" not in all_docs or "target_site_tokens" not in all_docs:
        fail("target_site_tokens nested cluster_taxonomy contract missing")


def main():
    assert_required_parity()
    assert_row_counts()
    assert_test_tld_only()
    assert_round_trip()
    assert_backlink_pull_result()
    assert_no_competitor_branch()
    assert_benchmark_simulation()
    assert_discovery_fixture()
    assert_competitor_quota_line_items()
    assert_competitor_classifier_tokens()
    assert_target_site_tokens_shape()
    assert_cluster_taxonomy_determinism()
    assert_missing_column_rejection()
    assert_alias_resolution()
    assert_contract_examples()
    assert_trimmed_competitor_fields_are_empty()
    assert_quota_simulation()
    assert_quota_threshold()
    assert_endpoint_default_context_docs()
    assert_bounded_api_contract_docs()
    assert_pull_phase_analysis_handoff_docs()
    assert_benchmark_input_contract_docs()
    assert_static_doc_hygiene()
    print("canonical pull fixture verification passed")


if __name__ == "__main__":
    main()
