#!/usr/bin/env python3
from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path
from typing import Any, Iterator

import yaml
import subprocess
import tempfile
import shutil


SKILL_ROOT = Path(__file__).resolve().parents[1]
BUILDER = SKILL_ROOT / "scripts" / "build-disavow.ts"
KIT_ROOT = SKILL_ROOT / "kit"
TOXICITY_ROOT = KIT_ROOT / "toxicity-rules"
SPAM_ROOT = KIT_ROOT / "spam-signals"
PATENT_INDEX = KIT_ROOT / "patent-reference" / "INDEX.md"
FIXTURE_ROOT = KIT_ROOT / "fixtures" / "canonical-pull"
SUBROUTINE = SKILL_ROOT / "subroutines" / "analysis" / "toxicity-tiering.md"
CSV_HEADER = [
    "Tier",
    "Reason",
    "Cluster",
    "Anchor",
    "Referring domain",
    "Referring page URL",
    "Target URL",
    "First seen",
    "Last seen",
    "DR",
    "Type",
    "Nofollow",
    "Ahrefs Is spam",
    "Platform",
    "Page type",
]
REQUIRED_TIER_KEYS = {
    "toxicity-tier-0": [],
    "toxicity-tier-1": ["us-8577893", "us-8407231"],
    "toxicity-tier-2": ["us-8577893"],
    "toxicity-tier-3": ["us-7603345", "us-10235423"],
}
REQUIRED_SPAM_KEYS = {
    "spam-signal-vendor-tokens",
    "spam-signal-telegram-patterns",
    "spam-signal-generic-anchors",
}


def fail(message: str) -> None:
    print(message)
    sys.exit(1)


def read_text(path: Path) -> str:
    if not path.exists():
        fail(f"missing file: {path}")
    return path.read_text(encoding="utf-8")


def frontmatter(path: Path) -> tuple[dict[str, Any], str]:
    text = read_text(path)
    if not text.startswith("---\n"):
        fail(f"missing frontmatter: {path}")
    end = text.find("\n---\n", 4)
    if end < 0:
        fail(f"unclosed frontmatter: {path}")
    return yaml.safe_load(text[4:end]) or {}, text[end + 5 :]


def markdown_rows(text: str) -> Iterator[list[str]]:
    for line in text.splitlines():
        if not line.startswith("|") or line.startswith("|---"):
            continue
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if cells and cells[0] not in {"citation_key", "kit", "namespace"}:
            yield cells


def section(text: str, name: str) -> str:
    match = re.search(rf"^## {re.escape(name)}\n(.*?)(?=^## |\Z)", text, flags=re.S | re.M)
    return match.group(1).strip() if match else ""


def patent_rows() -> dict[str, str]:
    rows = {}
    for row in markdown_rows(read_text(PATENT_INDEX)):
        rows[row[0]] = row[3]
    return rows


def toxicity_index_rows() -> dict[str, dict[str, str]]:
    rows = {}
    for row in markdown_rows(read_text(TOXICITY_ROOT / "INDEX.md")):
        rows[row[0]] = {
            "tier_id": row[1],
            "citation_string": row[2],
            "file": row[3],
            "patent_citation_keys": row[4],
        }
    return rows


def spam_index_rows() -> dict[str, dict[str, str]]:
    rows = {}
    for row in markdown_rows(read_text(SPAM_ROOT / "INDEX.md")):
        rows[row[0]] = {
            "citation_string": row[1],
            "file": row[2],
            "signal_family": row[3],
        }
    return rows


# Prevents the root kit index from losing the toxicity-rules or spam-signals lookup, so an agent
# cannot find the rules it must apply. Accepts additional index rows.
def assert_root_index() -> None:
    root = read_text(KIT_ROOT / "INDEX.md")
    for row in [
        "| toxicity-rules | toxicity-rules/INDEX.md | toxicity_rule |",
        "| spam-signals | spam-signals/INDEX.md | spam_signal |",
    ]:
        if row not in root:
            fail(f"root kit index missing row: {row}")


# Prevents a required patent key from being missing, duplicated or unbound to toxicity-tiering,
# so a toxicity finding has no unique supporting reference. Accepts additional unrelated patent
# keys.
def assert_patent_bindings() -> None:
    rows = list(markdown_rows(read_text(PATENT_INDEX)))
    for key in {"us-8577893", "us-8407231", "us-7603345", "us-10235423"}:
        match = [row for row in rows if row[0] == key]
        if len(match) != 1:
            fail(f"patent key missing or duplicated: {key}")
        if "analysis/toxicity-tiering" not in match[0][5]:
            fail(f"patent key not bound to toxicity-tiering: {key}")


# Prevents tier files and their index from disagreeing on IDs, citations, patent bindings or
# required parameters, or losing the evaluation order, so an agent applies a different tier rule
# than its cited one. Accepts extra frontmatter fields and extra prose outside the required
# sections.
def assert_toxicity_rules() -> None:
    patents = patent_rows()
    rows = toxicity_index_rows()
    if set(rows) != set(REQUIRED_TIER_KEYS):
        fail(f"toxicity tier keys mismatch: {sorted(rows)}")
    order_text = read_text(TOXICITY_ROOT / "EVALUATION-ORDER.md")
    for expected in ["Tier 3", "free-text-stripping", "Tier 2", "Tier 1", "Tier 0", "Cluster lookup", "anchor-content-mass-spam"]:
        if expected not in order_text:
            fail(f"evaluation order missing: {expected}")
    for key, patent_keys in REQUIRED_TIER_KEYS.items():
        row = rows[key]
        path = TOXICITY_ROOT / row["file"]
        data, body = frontmatter(path)
        if data.get("citation_key") != key:
            fail(f"toxicity citation_key mismatch: {path}")
        if data.get("tier_id") != row["tier_id"]:
            fail(f"toxicity tier_id mismatch: {path}")
        if data.get("citation_string") != row["citation_string"]:
            fail(f"toxicity citation_string mismatch: {path}")
        if section(body, "Citation string") != row["citation_string"]:
            fail(f"toxicity body citation_string mismatch: {path}")
        actual_patent_keys = data.get("patent_citation_keys") or []
        if actual_patent_keys != patent_keys:
            fail(f"patent key list mismatch: {path}")
        if key == "toxicity-tier-0" and actual_patent_keys:
            fail("Tier 0 must not carry patent citations")
        for patent_key in patent_keys:
            expected_string = patents[patent_key]
            if expected_string not in body:
                fail(f"missing patent citation string in {path}: {patent_key}")
            if expected_string not in data.get("patent_citation_strings", []):
                fail(f"missing frontmatter patent citation string in {path}: {patent_key}")
        if key == "toxicity-tier-3":
            params = data.get("parameters") or {}
            if params.get("long_form_anchor_min_chars") != 80:
                fail(f"tier-3 missing parameters.long_form_anchor_min_chars: {path}")
            if "anchor-content" not in body:
                fail(f"tier-3 body missing anchor-content rule: {path}")
        if key == "toxicity-tier-2":
            params = data.get("parameters") or {}
            tokens = params.get("commercial_intent_tokens") or []
            if not isinstance(tokens, list) or not tokens:
                fail(f"tier-2 missing parameters.commercial_intent_tokens: {path}")


# Prevents spam entries from losing provenance or disagreeing with their index, and their README
# from dropping the site-vocabulary ownership boundary, so agents cite untraceable signals or
# treat site tokens as kit constants. Accepts extra frontmatter fields.
def assert_spam_signals() -> None:
    rows = spam_index_rows()
    if set(rows) != REQUIRED_SPAM_KEYS:
        fail(f"spam signal keys mismatch: {sorted(rows)}")
    readme = read_text(SPAM_ROOT / "README.md")
    for forbidden_owner in [
        "DOMAIN_TOKENS",
        "BRAND_TOKENS",
        "LOCATION_TOKENS",
        "SERVICE_TOKENS",
        "cluster_taxonomy",
        "competitor_domain_tokens",
        "body_scrape_sentinels",
    ]:
        if forbidden_owner not in readme:
            fail(f"spam README missing not-in-kit boundary: {forbidden_owner}")
    for key, row in rows.items():
        path = SPAM_ROOT / row["file"]
        data, body = frontmatter(path)
        if data.get("citation_key") != key:
            fail(f"spam citation_key mismatch: {path}")
        if data.get("source_type") != "spam_signal":
            fail(f"spam source_type mismatch: {path}")
        if data.get("citation_string") != row["citation_string"]:
            fail(f"spam citation_string mismatch: {path}")
        if not data.get("provenance"):
            fail(f"spam entry missing provenance frontmatter: {path}")
        if not section(body, "Provenance"):
            fail(f"spam entry missing provenance section: {path}")
        if section(body, "Citation string") != row["citation_string"]:
            fail(f"spam body citation_string mismatch: {path}")


# Prevents toxicity-tiering instructions from losing target-only scope, declared inputs,
# outputs, dependencies or builder references, or reintroducing vendor-score thresholds, so an
# agent classifies the wrong scope or writes incompatible artifacts. Accepts additional declared
# outputs and dependencies.
def assert_subroutine_contract() -> None:
    data, body = frontmatter(SUBROUTINE)
    if data.get("runs_in_scope") != "target-only":
        fail("toxicity subroutine missing target-only scope")
    inputs = {item["key"] for item in data.get("inputs", {}).get("required", [])}
    if inputs != {"run_root", "manifest_path", "backlink_pull"}:
        fail(f"toxicity subroutine inputs mismatch: {sorted(inputs)}")
    outputs_written = {item["path"] for item in data.get("outputs_written", [])}
    for expected in {
        "seo/[site_slug]/backlink-pulls/[run_id]/raw/toxic-links.csv",
        "seo/[site_slug]/backlink-pulls/[run_id]/raw/toxic-links-summary.json",
        "[manifest_path]",
    }:
        if expected not in outputs_written:
            fail(f"toxicity subroutine missing output path: {expected}")
    depends_on = set(data.get("depends_on", []))
    for expected in {"libraries/free-text-stripping", "kit/toxicity-rules", "kit/spam-signals", "kit/patent-reference"}:
        if expected not in depends_on:
            fail(f"toxicity subroutine missing dependency: {expected}")
    for expected in ["ToxicLinkRow", "ToxicLinkSummary", "WRONG_SCOPE", "KIT_RESOLUTION_MISS", "build-disavow.ts"]:
        if expected not in body:
            fail(f"toxicity subroutine body missing: {expected}")
    forbidden_score = "spam" + "_score_raw"
    if forbidden_score in body or "SS<30" in body:
        fail("toxicity subroutine contains forbidden vendor-score wording")


def read_csv_rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames != CSV_HEADER:
            fail(f"toxic CSV header mismatch: {reader.fieldnames}")
        return list(reader)


# Prevents committed toxicity CSV, summary and scenario declarations from contradicting each
# other or losing the tier, window, vocabulary and halt cases, so the replay claims coverage its
# seed no longer exercises. Accepts CSV rows in any order within equal tier and First seen sort
# keys.
def assert_fixture_outputs() -> None:
    fixture = json.loads(read_text(FIXTURE_ROOT / "toxicity-tiering-fixtures.json"))
    summary = json.loads(read_text(FIXTURE_ROOT / "raw" / "toxic-links-summary.json"))
    rows = read_csv_rows(FIXTURE_ROOT / "raw" / "toxic-links.csv")
    canonical = next(item for item in fixture["cases"] if item["case_id"] == "canonical-tier-spread")
    if canonical["manifest_toxicity_summary"] != summary:
        fail("manifest toxicity summary fixture does not equal JSON summary")
    if int(summary["total_in_window"]) != len(rows):
        fail("toxic CSV row count does not equal total_in_window")
    by_tier = {tier: 0 for tier in ["Tier 0", "Tier 1", "Tier 2", "Tier 3"]}
    by_cluster: dict[str, int] = {}
    by_reason: dict[str, int] = {}
    for row in rows:
        by_tier[row["Tier"]] += 1
        if row["Cluster"]:
            by_cluster[row["Cluster"]] = by_cluster.get(row["Cluster"], 0) + 1
        by_reason[row["Reason"]] = by_reason.get(row["Reason"], 0) + 1
    if by_tier != summary["by_tier"]:
        fail(f"by_tier mismatch: {by_tier}")
    if by_cluster != summary["by_cluster"]:
        fail(f"by_cluster mismatch: {by_cluster}")
    if by_reason != summary["by_reason"]:
        fail(f"by_reason mismatch: {by_reason}")
    expected_tier_order = {"Tier 1": 0, "Tier 2": 1, "Tier 3": 2, "Tier 0": 3}
    observed_sort = [(expected_tier_order[row["Tier"]], row["First seen"]) for row in rows]
    if observed_sort != sorted(observed_sort):
        fail("toxic CSV rows are not sorted by tier order then First seen")
    if any("old " in row["Anchor"] for row in rows):
        fail("off-window fixture row leaked into CSV")
    sponsored = [row for row in rows if row["Type"] == "sponsored" and row["Tier"] == "Tier 1"]
    if len(sponsored) != 1:
        fail("sponsored Tier 1 fixture row missing")
    long_form = next(item for item in fixture["cases"] if item["case_id"] == "long-form-body-sentinel")
    positive = [
        row
        for row in rows
        if row["Anchor"] == long_form["positive"]["anchor"]
        and row["Tier"] == long_form["positive"]["expected_tier"]
        and row["Reason"] == long_form["positive"]["expected_reason"]
    ]
    if len(positive) != 1 or len(positive[0]["Anchor"]) <= 80:
        fail("long-form body-sentinel Tier 3 positive fixture missing")
    negative = [
        row
        for row in rows
        if row["Anchor"] == long_form["negative"]["anchor"]
        and row["Tier"] == long_form["negative"]["expected_tier"]
        and row["Reason"] == long_form["negative"]["expected_reason"]
    ]
    if len(negative) != 1 or len(negative[0]["Anchor"]) <= 80:
        fail("long-form branded Tier 3 negative fixture missing")
    empty = next(item for item in fixture["cases"] if item["case_id"] == "empty-window")
    if not empty["expected_header_only"] or empty["expected_summary"]["total_in_window"] != 0:
        fail("empty-window fixture contract missing")
    missing = next(item for item in fixture["cases"] if item["case_id"] == "missing-required-tokens")
    if missing["expected_halt_owner"] != "prep/target-resolution" or missing["expected_halt"] != "EMPTY_TARGET_SITE_TOKENS":
        fail("missing-required-tokens fixture does not pin [04] HALT ownership")
    swap = next(item for item in fixture["cases"] if item["case_id"] == "vocabulary-swap-plumbing")
    if "competitor_domain_tokens" not in swap["expected_optional_noop_fields"]:
        fail("vocabulary swap does not exercise optional competitor token gating")
    explicit_empty = next(item for item in fixture["cases"] if item["case_id"] == "explicit-empty-cluster-taxonomy")
    if explicit_empty["tokens"]["cluster_taxonomy"] != {} or explicit_empty["expected_cluster"] is not None:
        fail("explicit empty cluster_taxonomy fixture does not pin Cluster: null")


def assert_builder_reproduces_fixture() -> None:
    """The deterministic builder must reproduce the committed canonical
    fixture outputs byte-for-byte (modulo generated_at)."""
    with tempfile.TemporaryDirectory(prefix="toxicity-builder-") as tmp:
        # The builder derives seo/<slug>/disavow/ from the manifest path, so
        # the fixture must sit at the real run shape seo/<slug>/backlink-pulls/<run>/.
        manifest_stub = json.loads((FIXTURE_ROOT / "manifest.json").read_text(encoding="utf-8"))
        dest = (
            Path(tmp)
            / "seo"
            / manifest_stub["site_slug"]
            / "backlink-pulls"
            / manifest_stub["run_id"]
        )
        shutil.copytree(FIXTURE_ROOT, dest, ignore=shutil.ignore_patterns("expected-normalised.json", "toxicity-tiering-fixtures.json", "INDEX.md", "serp-mocks"))
        proc = subprocess.run(
            ["bun", str(BUILDER), "--manifest", str(dest / "manifest.json")],
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            fail(f"builder refused the canonical fixture: {proc.stderr.strip()[:300]}")
        produced_csv = (dest / "raw" / "toxic-links.csv").read_text(encoding="utf-8")
        expected_csv = read_text(FIXTURE_ROOT / "raw" / "toxic-links.csv")
        if produced_csv != expected_csv:
            fail("builder output differs from committed raw/toxic-links.csv")
        produced_summary = json.loads((dest / "raw" / "toxic-links-summary.json").read_text(encoding="utf-8"))
        expected_summary = json.loads(read_text(FIXTURE_ROOT / "raw" / "toxic-links-summary.json"))
        produced_summary.pop("generated_at", None)
        expected_summary.pop("generated_at", None)
        if produced_summary != expected_summary:
            fail("builder summary differs from committed raw/toxic-links-summary.json")
        if "flagged_hosts" not in produced_summary:
            fail("builder summary missing flagged_hosts")


# Prevents a tier used by the committed toxicity CSV from lacking its indexed patent reference,
# or a required tier having no sample row, so citation replay cannot exercise that tier. Accepts
# multiple sample rows per tier.
def assert_citation_resolution() -> None:
    rows = toxicity_index_rows()
    csv_rows = read_csv_rows(FIXTURE_ROOT / "raw" / "toxic-links.csv")
    for tier in {"Tier 1", "Tier 2", "Tier 3"}:
        key = f"toxicity-tier-{tier.rsplit(' ', 1)[1]}"
        if key not in rows:
            fail(f"runtime tier key did not resolve: {key}")
        if not rows[key]["patent_citation_keys"]:
            fail(f"runtime tier key lacks patent citations: {key}")
        if not any(row["Tier"] == tier for row in csv_rows):
            fail(f"runtime tier fixture has no sample row: {tier}")


# Prevents SKILL.md from dropping the toxicity subroutine, result types or output paths, so the
# agent never dispatches the analysis or cannot find its results. Accepts other wording around
# the required references.
def assert_skill_registration() -> None:
    skill = read_text(SKILL_ROOT / "SKILL.md")
    required = [
        "`analysis/toxicity-tiering`",
        "ToxicLinkRow[]",
        "ToxicLinkSummary",
        "raw/toxic-links.csv",
        "raw/toxic-links-summary.json",
    ]
    for item in required:
        if item not in skill:
            fail(f"SKILL.md registration missing: {item}")


def main() -> None:
    assert_root_index()
    assert_patent_bindings()
    assert_toxicity_rules()
    assert_spam_signals()
    assert_subroutine_contract()
    assert_fixture_outputs()
    assert_builder_reproduces_fixture()
    assert_citation_resolution()
    assert_skill_registration()
    print("toxicity and spam-signal kits verified")


if __name__ == "__main__":
    main()
