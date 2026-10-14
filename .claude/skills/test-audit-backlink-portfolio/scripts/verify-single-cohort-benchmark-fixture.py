import importlib.util
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True

SKILL_ROOT = Path(__file__).resolve().parents[1]
FIXTURE_ROOT = SKILL_ROOT / "kit" / "fixtures" / "single-cohort-benchmark" / "legacy-golden"
CANONICAL_PULL_VERIFIER = SKILL_ROOT / "scripts" / "verify-canonical-pull-fixture.py"

PAIRS = [
    (
        SKILL_ROOT / "kit" / "fixtures" / "canonical-pull" / "manifest.json",
        FIXTURE_ROOT / "manifest.json",
    ),
    (
        SKILL_ROOT / "kit" / "fixtures" / "diff-vs-prior-run" / "01-baseline-no-prior-pack" / "current-run" / "competitor-benchmark.csv",
        FIXTURE_ROOT / "competitor-benchmark.csv",
    ),
]


def fail(message):
    print(message)
    sys.exit(1)


def normalised_bytes(path):
    return path.read_bytes().replace(b"\r\n", b"\n")


def canonical_pull_module():
    spec = importlib.util.spec_from_file_location("canonical_pull_fixture", CANONICAL_PULL_VERIFIER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def canonical_json(value):
    return json.dumps(value, indent=2, sort_keys=True) + "\n"


def generated_legacy_benchmark():
    canonical = canonical_pull_module()
    result = canonical.normalise_result()
    target_clustered_anchors = [
        {**row, "cluster_id": row["extra"].get("source_cluster")}
        for row in result["target"]["anchors"]
    ]
    return {
        "target_slug": result["target"]["manifest"]["site_slug"],
        "target": canonical.bucket_distribution({"manifest": result["target"]["manifest"], "anchors": target_clustered_anchors}),
        "competitors": {
            slug: canonical.bucket_distribution(pull)
            for slug, pull in result["competitors"].items()
        },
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


def main():
    failures = 0
    for current, golden in PAIRS:
        if normalised_bytes(current) != normalised_bytes(golden):
            failures += 1
            print(f"FAIL {current.relative_to(SKILL_ROOT)}: single-cohort legacy bytes changed", file=sys.stderr)
    actual_benchmark = canonical_json(generated_legacy_benchmark())
    expected_benchmark = (FIXTURE_ROOT / "analysis" / "competitor-benchmark.json").read_text(encoding="utf-8").replace("\r\n", "\n")
    if actual_benchmark != expected_benchmark:
        failures += 1
        print("FAIL analysis/competitor-benchmark.json: single-cohort legacy bytes changed", file=sys.stderr)
    if failures:
        sys.exit(1)
    print("single-cohort legacy byte fixture verification passed")


if __name__ == "__main__":
    main()
