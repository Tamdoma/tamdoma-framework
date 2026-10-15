#!/usr/bin/env python3
"""One-shot fixture writer for kit/fixtures/pull-slice/.

Reads a trimmed slice of the real Comfort First run's raw CSVs, replaces
every real domain, brand, host, and location string with consistent fake
values, and writes the result under this fixture root. Headers, empty
cells, and number formats are preserved byte-for-byte: only cell text that
hits a mapping is rewritten inside CSV string fields.

Run once (2026-10-13):
    python3 kit/fixtures/pull-slice/make-slice.py

Re-run for the second pull (2026-10-14, leaf prior-pack-diff):
    python3 kit/fixtures/pull-slice/make-slice.py --run second

The scrubbed baseline carries one in-window toxic host
(spam-src-100.test, is_spam true, first_seen 2026-10-02) so run 1's
flagged_hosts is non-empty.

--run second writes the sibling tree kit/fixtures/pull-slice-second/ with
the same scrubbed rows plus a deterministic mutation table (row drops,
appends, count changes, a first_seen shift) so a run-2 rebuild shows added
and removed cluster signatures, changed bucket counts, a changed
flagged_hosts, and changed competitor values. The run-1 toxic host drops
out of the pull entirely, so the run-2 diff sees it as no_longer_flagged.

Limits: proves normalize, classify, and cluster on real provider column
shapes only. It does not prove the current Ahrefs request or response
profile, and it carries target rows plus one scrubbed competitor folder.
The second competitor folder `raw/competitors/fixture-rival-two-test/` and
the `site/target-vocabulary.yaml` seeds are hand-maintained additions
(competitor-brand-names unit W1a); this writer only emits the manifest
records for them.

Never re-run blindly: the writer asserts the scrub is complete before
writing and refuses to emit a file that still contains a real value.
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path

SOURCE = Path(
    "/home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/"
    "seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z"
)
OUT = Path(__file__).resolve().parent

RUN_CONFIG = {
    "first": {"run_id": "2026-10-13T00-00-00Z", "pulled_at": "2026-10-13T00:00:00Z", "out": OUT},
    "second": {"run_id": "2026-10-14T00-00-00Z", "pulled_at": "2026-10-14T00:00:00Z", "out": OUT.parent / "pull-slice-second"},
}

TARGET_SLUG = "fixture-heating.test"
TARGET_URL = f"https://{TARGET_SLUG}/"
COMP_SLUG = "fixture-rival-test"
COMP_HOST = "fixture-rival.test"
COMP_SOURCE_DIR = "allamerican-nc-com"
COMP2_SLUG = "fixture-rival-two-test"
COMP2_HOST = "fixture-rival-two.test"

ROW_CAP = 60
COMP_ROW_CAP = 30
ANCHOR_QUOTAS = {"naked": 8, "brand": 10, "generic": 4, "svc": 15, "other": 8}

BRAND_NEEDLES = ["comfort first", "comfortfirst", "yourcomfortfirst", "your comfort first"]
SERVICE_NEEDLES = [
    "hvac", "heating", "cooling", "air condition", "ac repair", "furnace",
    "heat pump", "ductless", "mini split", "plumbing", "plumber", "drain",
    "water heater", "generator", "electrical panel", "maintenance", "thermostat",
]
GENERIC_EXACT = [
    "click here", "read more", "website", "this article", "here",
    "learn more", "visit", "homepage", "schedule now!", "schedule service",
]

# Case-insensitive phrase replacements applied longest-first to every text
# cell. Fakes keep the same rough shape so stripping exercises real paths.
PHRASE_MAP = [
    ("yourcomfortfirst.com", "fixture-heating.test"),
    ("comfort first heating & cooling, inc", "Fixture Heat LLC"),
    ("comfort first heating & cooling", "Fixture Heat"),
    ("comfort first heating and cooling", "Fixture Heat"),
    ("comfort first heating cooling & plumbing", "Fixture Heat"),
    ("comfort first heating, cooling & plumbing", "Fixture Heat"),
    ("comfort first heating, cooling and plumbing", "Fixture Heat"),
    ("comfort first home services", "Fixture Heat"),
    ("comfort first plumbing", "Fixture Heat"),
    ("comfort first cooling", "Fixture Heat"),
    ("comfort first heating", "Fixture Heat"),
    ("comfort first hvac", "Fixture Heat"),
    ("comfort first, inc", "Fixture Heat"),
    ("comfort first inc", "Fixture Heat"),
    ("comfort first llc", "Fixture Heat"),
    ("your comfort first", "Fixture Heat"),
    ("comfort first", "Fixture Heat"),
    ("comfortfirst", "fixtureheat"),
    ("yourcomfortfirst", "fixture-heating"),
    ("all american heating & air conditioning", "Fixture Rival"),
    ("all american heating and air conditioning", "Fixture Rival"),
    ("all american", "Fixture Rival"),
    ("allamerican", "fixturerival"),
    ("all-american", "fixture-rival"),
    ("comfort monster", "fixture spare"),
    ("comfortmonster", "fixturespare"),
    ("cool change", "fixture spare"),
    ("coolchangenc", "fixturespare"),
    ("michael & son", "fixture spare"),
    ("michael and son", "fixture spare"),
    ("michaelandson", "fixturespare"),
    ("raleigh heating & air", "fixture spare"),
    ("raleigh heating and air", "fixture spare"),
    ("raleighheatingandair", "fixturespare"),
    ("your airexperts", "fixture spare"),
    ("yourairexperts", "fixturespare"),
    ("winston-salem", "Eastport"),
    ("greensboro", "Lakeside"),
    ("fayetteville", "Riverbend"),
    ("jacksonville", "Portview"),
    ("raleigh-durham", "Metro Area"),
    ("raleigh", "Springfield"),
    ("durham", "Fairview"),
    ("charlotte", "Maplewood"),
    ("matthews", "Brookline"),
    ("sanford", "Cliffside"),
    ("triad", "Metro Area"),
    ("triangle", "Metro Area"),
    ("outer banks", "Coastline"),
    ("north carolina", "Fakestate"),
    ("oak ridge", "Pinewood"),
    ("salisbury", "Redford"),
    ("harbinger", "Gull Point"),
    ("lincolnton", "Alderton"),
    ("southern shores", "Southbank"),
    ("carthage", "Elmview"),
    ("dover", "Kestrel"),
    ("skylinkseo", "linkvendor"),
    ("sparltech", "linkvendor"),
    ("(833) 861-4635", "(555) 010-0199"),
    ("833-861-4635", "555-010-0199"),
]

# Longest-first expansion: every phrase also matches its %-encoded and
# hyphenated forms so URL paths and query strings are scrubbed too.
def expanded_phrase_map() -> list[tuple[str, str]]:
    pairs: list[tuple[str, str]] = list(PHRASE_MAP)
    for needle, replacement in PHRASE_MAP:
        if " " in needle:
            pairs.append((needle.replace(" ", "%20"), replacement.replace(" ", "%20")))
            pairs.append((needle.replace(" ", "-"), replacement.replace(" ", "-")))
    pairs.append(("-nc", "-fs"))
    return sorted(pairs, key=lambda pair: -len(pair[0]))

FORBIDDEN_RESIDUALS = [
    "comfortfirst", "comfort first", "yourcomfortfirst",
    "allamerican", "all american", "all-american",
    "coolchange", "cool change", "michaelandson", "michael and son",
    "michael & son", "raleighheatingandair", "raleigh heating",
    "yourairexperts", "your airexperts",
    "raleigh", "durham", "greensboro", "fayetteville", "jacksonville",
    "charlotte", "matthews", "sanford", "winston", "triad", "triangle",
    "outer banks", "north carolina", "861-4635", "8614635",
    "oak ridge", "salisbury", "harbinger", "lincolnton", "southern shores",
    "carthage", "dover", "skylinkseo", "sparltech", "comfort-first",
    "comfort%20first", "comfort_monster", "-comfort-", "-comfort", "comfort-",
]

# Every dotted hostname is scrubbed; .test is the only TLD kept as-is so a
# second run of the writer stays idempotent instead of remapping fakes.
DOMAIN_RE = re.compile(r"\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,})\b", re.I)
DOMAIN_SKIP_SUFFIXES = (".test", ".mp4", ".png", ".jpg", ".jpeg", ".gif",
                        ".svg", ".pdf", ".webp", ".htm", ".html", ".mp3",
                        ".css", ".js", ".json", ".xml", ".php")


def map_domain_match(match: re.Match) -> str:
    value = match.group(0)
    if value.lower().endswith(DOMAIN_SKIP_SUFFIXES):
        return value
    return fake_domain(value)

_domain_map: dict[str, str] = {}
_domain_counter = [0]


def fake_domain(real: str) -> str:
    key = real.lower()
    if key not in _domain_map:
        _domain_counter[0] += 1
        _domain_map[key] = f"src-{_domain_counter[0]:03d}.test"
    return _domain_map[key]


def scrub_text(text: str) -> str:
    out = text
    for needle, replacement in expanded_phrase_map():
        pattern = re.compile(re.escape(needle), re.I)
        out = pattern.sub(replacement, out)
    out = re.sub(r"\bnc\b", "FS", out, flags=re.I)
    out = DOMAIN_RE.sub(map_domain_match, out)
    return out


def bucket_class(anchor: str) -> str:
    low = anchor.lower()
    if "http" in low or "yourcomfortfirst" in low:
        return "naked"
    if any(b in low for b in BRAND_NEEDLES):
        return "brand"
    if low.strip() in GENERIC_EXACT:
        return "generic"
    if any(s in low for s in SERVICE_NEEDLES):
        return "svc"
    return "other"


def pick_anchor_rows(rows: list[dict[str, str]]) -> list[dict[str, str]]:
    chosen: list[tuple[int, dict[str, str]]] = []
    seen_index: set[int] = set()
    for cls, quota in ANCHOR_QUOTAS.items():
        taken = 0
        for i, row in enumerate(rows):
            if i in seen_index or bucket_class(row["anchor"]) != cls:
                continue
            chosen.append((i, row))
            seen_index.add(i)
            taken += 1
            if taken >= quota:
                break
    return [row for _, row in sorted(chosen, key=lambda pair: pair[0])]


def read_csv(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        return list(reader.fieldnames or []), list(reader)


def write_csv(path: Path, headers: list[str], rows: list[dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=headers, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def scrub_rows(rows: list[dict[str, str]]) -> list[dict[str, str]]:
    return [{key: (scrub_text(value) if value != "" else "") for key, value in row.items()} for row in rows]


def assert_clean(headers: list[str], rows: list[dict[str, str]], label: str) -> None:
    for row in rows:
        for value in row.values():
            low = value.lower()
            for needle in FORBIDDEN_RESIDUALS:
                if needle in low:
                    raise SystemExit(f"{label}: residual {needle!r} in {value!r}")
            for match in DOMAIN_RE.finditer(low):
                if not match.group(0).endswith(DOMAIN_SKIP_SUFFIXES):
                    raise SystemExit(f"{label}: unscrubbed domain {match.group(0)!r} in {value!r}")
    for value in headers:
        low = value.lower()
        for needle in FORBIDDEN_RESIDUALS:
            if needle in low:
                raise SystemExit(f"{label}: residual {needle!r} in header")


def build_manifest(run: str) -> dict:
    return {
        "run_id": RUN_CONFIG[run]["run_id"],
        "site_slug": TARGET_SLUG,
        "target_url": TARGET_URL,
        "pulled_at": RUN_CONFIG[run]["pulled_at"],
        "input_source": "ahrefs-api",
        "quota_cost": None,
        "competitors": [
            {
                "competitor_slug": COMP_SLUG,
                "host": COMP_HOST,
                "registrable_domain": COMP_HOST,
                "source_clusters": [],
            },
            {
                "competitor_slug": COMP2_SLUG,
                "host": COMP2_HOST,
                "registrable_domain": COMP2_HOST,
                "source_clusters": [],
            },
        ],
        "discovery": {
            "realised_count": 2,
            "discovery_cap": 15,
            "competitor_pull_cap": 3,
            "country": "us",
            "query_location": "Springfield",
        },
        "target_site_tokens": {
            "domain_tokens": [TARGET_SLUG, f"www.{TARGET_SLUG}", "fixture-heating"],
            "brand_tokens": [
                "Fixture Heat",
                "fixture heat",
                "fixtureheat",
                "fixture-heating",
            ],
            "location_tokens": ["Springfield", "Metro Area", "Fakestate"],
            "service_tokens": [
                "hvac", "heating", "cooling", "air conditioning", "ac repair",
                "furnace", "furnace repair", "heat pump", "ductless",
                "mini split", "plumbing", "plumber", "drain cleaning",
                "water heater", "generator", "electrical panel",
                "maintenance", "thermostat", "air conditioner",
            ],
            "competitor_domain_tokens": [COMP_HOST],
            "body_scrape_sentinels": ["fixture heat", "fake comfort line"],
            "cluster_taxonomy": {
                "AC Repair": ["ac repair", "air conditioning repair", "air conditioner repair"],
                "AC Installation": ["ac installation", "ac replacement", "air conditioning installation"],
                "Heating Repair": ["heating repair", "furnace repair", "heating replacement"],
                "Heat Pump": ["heat pump"],
                "Cooling": ["air conditioning", "air conditioner", "cooling"],
                "HVAC Maintenance": ["hvac maintenance", "air conditioning maintenance", "furnace maintenance", "maintenance"],
                "Ductless Mini-Split": ["ductless", "mini-split", "mini split"],
                "Plumbing": ["water heater", "drain cleaning", "plumbing", "plumber"],
                "Generator": ["generator installation", "generator"],
            },
        },
        "unknown_headers": {"anchors": [], "referring_domains": [], "backlinks": []},
        "pulls": [
            {"endpoint": "data/ahrefs-anchors-pull", "cost": None},
            {"endpoint": "data/ahrefs-referring-domains-pull", "cost": None},
            {"endpoint": "data/ahrefs-backlinks-pull", "cost": None},
            {"endpoint": "data/ahrefs-anchors-pull@competitor:fixture-rival-test", "cost": None},
            {"endpoint": "data/ahrefs-referring-domains-pull@competitor:fixture-rival-test", "cost": None},
            {"endpoint": "data/ahrefs-backlinks-pull@competitor:fixture-rival-test", "cost": None},
            {"endpoint": "data/ahrefs-anchors-pull@competitor:fixture-rival-two-test", "cost": None},
            {"endpoint": "data/ahrefs-referring-domains-pull@competitor:fixture-rival-two-test", "cost": None},
            {"endpoint": "data/ahrefs-backlinks-pull@competitor:fixture-rival-two-test", "cost": None},
        ],
    }


def require_row(rows: list[dict[str, str]], key: str, value: str) -> dict[str, str]:
    for row in rows:
        if row[key] == value:
            return row
    raise SystemExit(f"second-run mutation failed: no row with {key}={value!r}")


RUN1_TOXIC_HOST = "spam-src-100.test"


def toxic_host_rows(host: str, first_seen: str, last_visited: str) -> tuple[dict[str, str], dict[str, str]]:
    """Vendor-spam referring-domain + backlink row pair for one fake host."""
    return (
        {
            "domain": host,
            "domain_rating": "1.1",
            "links_to_target": "1",
            "first_seen": first_seen,
            "last_seen": "",
            "traffic_domain": "0",
            "is_spam": "true",
        },
        {
            "url_from": f"https://{host}/placements/hvac-seo",
            "url_to": "https://www.fixture-heating.test/",
            "anchor": "buy backlinks cheap seo links",
            "link_type": "text",
            "domain_rating_source": "1.1",
            "url_rating_source": "0.3",
            "first_seen_link": first_seen,
            "last_visited": last_visited,
            "is_dofollow": "true",
            "url_from_domain": host,
            "is_nofollow": "false",
            "is_ugc": "false",
            "is_sponsored": "false",
            "is_redirect": "false",
            "is_spam": "true",
            "traffic": "0",
            "last_seen": "",
            "link_status": "",
            "snippet_left": "",
            "snippet_right": "",
        },
    )


def mutate_second_run(
    tables: dict[str, tuple[list[str], list[dict[str, str]]]],
) -> None:
    """Deterministic data edits modelling a second pull one day later.

    Run 2 mutates only the post-scrub baseline tables, including dropping
    the run-1 toxic host rows before writing.
    """
    anchors = tables["anchors.csv"][1]
    # Lost link: the only Generator-cluster member disappears.
    anchors.remove(require_row(anchors, "anchor", "Whole Home Generators"))
    # Anchor rewrite on an existing page: brand pipe dropped, so the row
    # reclassifies branded -> exact-match and joins the AC Repair cluster.
    require_row(anchors, "anchor", "Lakeside HVAC, AC Repair & House Generators | Fixture Heat")["anchor"] = (
        "Lakeside HVAC, AC Repair & House Generators"
    )
    # New anchor: sole member of a run-2-only Heating Repair cluster.
    anchors.append({
        "anchor": "Furnace Repair Springfield FS",
        "links_to_target": "2",
        "refdomains": "2",
        "refpages": "2",
        "dofollow_links": "2",
        "top_domain_rating": "48",
        "first_seen": "2026-10-06T18:00:00Z",
        "last_seen": "",
        "is_spam": "false",
    })

    # Lost toxic link: run 1's in-window spam host drops out of the pull
    # entirely, so the run-2 diff records it as no_longer_flagged.
    tables["referring-domains.csv"][1].remove(
        require_row(tables["referring-domains.csv"][1], "domain", RUN1_TOXIC_HOST)
    )
    tables["backlinks.csv"][1].remove(
        require_row(tables["backlinks.csv"][1], "url_from_domain", RUN1_TOXIC_HOST)
    )

    # Vendor spam host first seen inside run 2's 90-day toxicity window:
    # in-window Tier 3 anchor lands spam-src-101.test in flagged_hosts.
    refdomain_row, backlink_row = toxic_host_rows(
        "spam-src-101.test", "2026-10-10T08:00:00Z", "2026-10-13T09:00:00Z"
    )
    tables["referring-domains.csv"][1].append(refdomain_row)
    tables["backlinks.csv"][1].append(backlink_row)

    # Competitor growth: the benchmark's per-competitor values move.
    comp_anchor = require_row(tables["competitor/anchors.csv"][1], "anchor", "src-074.test")
    comp_anchor["links_to_target"] = "4510"
    comp_anchor["refdomains"] = "206"
    comp_anchor["refpages"] = "3091"
    comp_anchor["dofollow_links"] = "3962"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", choices=sorted(RUN_CONFIG), default="first")
    args = parser.parse_args()
    run: str = args.run
    out = RUN_CONFIG[run]["out"]

    raw = SOURCE / "raw"
    if not raw.is_dir():
        raise SystemExit(f"source run not found: {raw}")

    tables: dict[str, tuple[list[str], list[dict[str, str]]]] = {}
    anchor_headers, anchor_rows = read_csv(raw / "anchors.csv")
    picked = pick_anchor_rows(anchor_rows)
    classes = [bucket_class(r["anchor"]) for r in picked]
    for cls, quota in ANCHOR_QUOTAS.items():
        if classes.count(cls) < min(quota, 1):
            raise SystemExit(f"slice quota unmet for {cls}")
    tables["anchors.csv"] = (anchor_headers, scrub_rows(picked))

    for name in ("referring-domains.csv", "backlinks.csv"):
        headers, rows = read_csv(raw / name)
        tables[name] = (headers, scrub_rows(rows[:ROW_CAP]))

    comp_raw = raw / "competitors" / COMP_SOURCE_DIR
    for name in ("anchors.csv", "referring-domains.csv", "backlinks.csv"):
        headers, rows = read_csv(comp_raw / name)
        tables[f"competitor/{name}"] = (headers, scrub_rows(rows[:COMP_ROW_CAP]))

    # Run-1 baseline carries one in-window toxic host so run 1's
    # flagged_hosts is non-empty; --run second drops it in the mutations.
    refdomain_row, backlink_row = toxic_host_rows(
        RUN1_TOXIC_HOST, "2026-10-02T08:00:00Z", "2026-10-12T09:00:00Z"
    )
    tables["referring-domains.csv"][1].append(refdomain_row)
    tables["backlinks.csv"][1].append(backlink_row)

    if run == "second":
        mutate_second_run(tables)

    for name in ("anchors.csv", "referring-domains.csv", "backlinks.csv"):
        headers, rows = tables[name]
        assert_clean(headers, rows, name)
        write_csv(out / "raw" / name, headers, rows)

    # competitor-brand-names: one branded anchor row so the recorded
    # extraction's saved name produces a branded row on rebuild.
    tables["competitor/anchors.csv"][1].append({
        "anchor": "Fixture Rival heating service",
        "links_to_target": "1",
        "refdomains": "1",
        "refpages": "1",
        "dofollow_links": "1",
        "top_domain_rating": "48",
        "first_seen": "2026-09-15T10:00:00Z",
        "last_seen": "2026-10-08T12:00:00Z",
        "is_spam": "false",
    })

    comp_dir = out / "raw" / "competitors" / COMP_SLUG
    for name in ("anchors.csv", "referring-domains.csv", "backlinks.csv"):
        headers, rows = tables[f"competitor/{name}"]
        assert_clean(headers, rows, f"competitor/{name}")
        write_csv(comp_dir / name, headers, rows)

    comp_manifest = {
        "target_url": f"https://{COMP_HOST}/",
    }
    (comp_dir / "manifest.json").write_text(json.dumps(comp_manifest, indent=2) + "\n", encoding="utf-8")

    manifest = build_manifest(run)
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    print(f"run: {run}")
    print(f"anchors kept: {len(tables['anchors.csv'][1])} -> {classes.count('naked')} naked, "
          f"{classes.count('brand')} brand, {classes.count('generic')} generic, "
          f"{classes.count('svc')} svc, {classes.count('other')} other")
    print(f"domain map size: {_domain_counter[0]}")
    print(f"slice written under {out}")


if __name__ == "__main__":
    main()
