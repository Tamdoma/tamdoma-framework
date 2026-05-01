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
    "Spam Score": "spam_score_raw",
    "SS": "spam_score_raw",
    "Spam Score (0-100)": "spam_score_raw",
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


def normalise(csv_overrides=None):
    csv_overrides = csv_overrides or {}
    manifest = json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))
    file_rows = {}
    unknown = {}
    for filename in REQUIRED:
        rows = csv_overrides.get(filename)
        if rows is None:
            rows = read_csv(RAW_ROOT / filename)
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


def canonical_json(value):
    return json.dumps(value, indent=2, sort_keys=True) + "\n"


def assert_row_counts():
    index = (FIXTURE_ROOT / "INDEX.md").read_text(encoding="utf-8")
    expected = {
        "raw/backlinks.csv": 270,
        "raw/anchors.csv": len(read_csv(RAW_ROOT / "anchors.csv")),
        "raw/referring-domains.csv": len(read_csv(RAW_ROOT / "referring-domains.csv")),
    }
    for path, count in expected.items():
        if f"| `{path}` | {count} |" not in index:
            fail(f"INDEX.md row count mismatch for {path}: {count}")
    cluster_counts = {}
    for row in read_csv(RAW_ROOT / "backlinks.csv"):
        cluster_counts[row["source_cluster"]] = cluster_counts.get(row["source_cluster"], 0) + 1
    for cluster, count in cluster_counts.items():
        if f"| `{cluster}` | {count} |" not in index:
            fail(f"INDEX.md cluster count mismatch for {cluster}: {count}")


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
    for field, value in domain_fields:
        host = value.split("://", 1)[-1].split("/", 1)[0]
        if not host.endswith(".test"):
            fail(f"non-.test fixture domain in {field}: {value}")


def assert_round_trip():
    actual = canonical_json(normalise())
    expected = (FIXTURE_ROOT / "expected-normalised.json").read_text(encoding="utf-8")
    if actual != expected:
        fail("expected-normalised.json does not match canonical fixture normalisation")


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
    overrides = {
        "anchors.csv": "Anchor,Backlinks,Ref. domains,Ref. pages,Dofollow links,Top DR,First Seen,Last Seen,Is Spam\nPest Pro,1,1,1,1,44,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,false\n",
        "referring-domains.csv": "Domain,DR,Links to target,First Seen,Last Seen,Domain Traffic,Is Spam\nalias.ref.test,33,1,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,100,false\n",
        "backlinks.csv": "Referring Page URL,Source Domain,Target URL,Anchor,Link Type,Source DR,Source UR,First Seen Link,Last Visited,Is Dofollow,Nofollow,UGC,Sponsored,Redirect,Is Spam,Traffic,Last Seen,Link Status,Snippet Left,Snippet Right,Spam Score\nhttps://alias.ref.test/a,alias.ref.test,https://fixture-pestpro.test/,Pest Pro,text,33,30,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,true,false,false,false,false,false,100,2026-02-01T00:00:00Z,live,left,right,\n",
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
        "backlinks.csv": "url_from,url_from_domain,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow,is_nofollow,is_ugc,is_sponsored,is_redirect,is_spam,traffic,last_seen,link_status,snippet_left,snippet_right,spam_score_raw\nhttps://rel-combo.ref.test/a,rel-combo.ref.test,https://fixture-pestpro.test/,sponsored nofollow test,text,12,10,2026-01-01T00:00:00Z,2026-02-01T00:00:00Z,false,true,false,true,false,false,100,2026-02-01T00:00:00Z,live,left,right,\n",
    }
    rel_combo = normalise(overrides)["links"][0]
    if rel_combo["link_type"] != "text" or rel_combo["rel_attributes"] != {"nofollow": True, "ugc": False, "sponsored": True}:
        fail("combined nofollow+sponsored rel-attribute parsing failed")


def assert_quota_simulation():
    manifest = {"quota_cost": None, "pulls": []}
    for endpoint, header in [
        ("/site-explorer/anchors", "50"),
        ("/site-explorer/refdomains", "75"),
        ("/site-explorer/all-backlinks", "125"),
    ]:
        cost = int(header)
        manifest["quota_cost"] = (manifest["quota_cost"] or 0) + cost
        manifest["pulls"].append({"endpoint": endpoint, "cost": cost})
    if manifest["quota_cost"] != 250:
        fail(f"quota accumulation failed: {manifest}")
    manifest["pulls"].append({
        "endpoint": "/site-explorer/all-backlinks",
        "cost": None,
        "cost_warning": "missing x-api-units-cost-total-actual",
    })
    if "cost_warning" not in manifest["pulls"][-1]:
        fail("quota missing-header warning absent")


def main():
    assert_required_parity()
    assert_row_counts()
    assert_test_tld_only()
    assert_round_trip()
    assert_target_site_tokens_shape()
    assert_missing_column_rejection()
    assert_alias_resolution()
    assert_contract_examples()
    assert_quota_simulation()
    print("canonical pull fixture verification passed")


if __name__ == "__main__":
    main()
