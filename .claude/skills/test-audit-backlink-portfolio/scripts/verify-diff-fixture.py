import csv
import json
import math
import sys
from datetime import date
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parents[1]
FIXTURE_ROOT = SKILL_ROOT / "kit" / "fixtures" / "diff-vs-prior-run"
EXPECTED_SCHEMA_VERSION = 1
BUCKETS = ["branded", "naked_url", "exact_match", "generic", "other_spam"]
CURRENT_REQUIRED = ["findings.json", "classification.csv", "cluster.csv", "competitor-benchmark.csv"]
PRIOR_REQUIRED = [*CURRENT_REQUIRED, "diff.json"]


class CaseFailure(Exception):
    pass


def fail(message):
    raise CaseFailure(message)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_csv(path):
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def csv_headers(path):
    with path.open(newline="", encoding="utf-8") as handle:
        return next(csv.reader(handle))


def canonical_json(value):
    return json.dumps(value, indent=2, sort_keys=True) + "\n"


def bucket_distribution(path):
    counts = {bucket: 0 for bucket in BUCKETS}
    for row in read_csv(path):
        counts[row["bucket"]] += int(row["count"])
    counts["total"] = sum(counts[bucket] for bucket in BUCKETS)
    return counts


def bucket_delta(current, prior):
    return {bucket: current[bucket] - prior[bucket] for bucket in BUCKETS}


def cluster_counts(path):
    return {row["cluster_signature"]: int(row["link_count"]) for row in read_csv(path)}


def iso_week(value):
    parsed = date.fromisoformat(value)
    year, week, _ = parsed.isocalendar()
    return f"{year}-W{week:02d}"


def surge_signature(finding):
    metrics = finding["evidence"]["metrics"]
    if "surge_id" in metrics:
        return metrics["surge_id"]
    anchor_count_tier = int(math.floor(math.log2(int(metrics["window_link_count"]))))
    return f"{iso_week(metrics['window_start'])}|{anchor_count_tier}"


def surge_findings(findings):
    return {
        surge_signature(finding): finding
        for finding in findings.get("patent_findings", [])
        if finding["detector_id"] == "patent-surge-detection"
    }


def flagged_domains(findings):
    domains = set()
    for finding in findings.get("patent_findings", []):
        if finding["detector_id"] == "patent-source-topicality":
            domains.update(finding["evidence"]["metrics"]["flagged_referring_domains"])
    return domains


def coverage_states(findings):
    return {
        item["cluster_signature"]: item["coverage_status"]
        for item in findings.get("coverage_findings", [])
    }


def sorted_values(mapping, keys):
    return [mapping[key] for key in sorted(keys)]


def build_baseline(current):
    current_buckets = bucket_distribution(current / "classification.csv")
    zero_buckets = {bucket: 0 for bucket in BUCKETS}
    zero_buckets["total"] = 0
    findings = read_json(current / "findings.json")
    return {
        "baseline": True,
        "brand_share": {
            "current": findings["brand_share"],
            "delta": findings["brand_share"],
            "prior": 0,
        },
        "bucket_distribution": {
            "target": {
                "current": current_buckets,
                "delta": bucket_delta(current_buckets, zero_buckets),
                "prior": zero_buckets,
            }
        },
        "cluster_shape": {
            "added_clusters": [],
            "per_cluster": {},
            "removed_clusters": [],
        },
        "current_run_id": findings["run_id"],
        "prior_run_id": None,
        "service_page_coverage": {},
        "surge_clusters": {
            "new_surges": [],
            "persisting_surges": [],
            "resolved_surges": [],
        },
        "toxic_tail": {
            "new_flagged_domains": [],
            "no_longer_flagged": [],
            "persistent": [],
        },
    }


def benchmark_is_segmented(path):
    return "cluster_id" in csv_headers(path)


def build_migration_baseline(current):
    baseline = build_baseline(current)
    baseline["migration_baseline"] = {
        "reason": "prior competitor-benchmark.csv is blended and current run is segmented"
    }
    return baseline


def verify_current(current):
    missing = [artifact for artifact in CURRENT_REQUIRED if not (current / artifact).exists()]
    if missing:
        raise ValueError(f"current run incomplete; missing {missing[0]}")
    findings = read_json(current / "findings.json")
    if "run_id" not in findings:
        raise ValueError("current findings.json missing run_id")
    return findings


def verify_prior_artifacts(prior):
    for artifact in PRIOR_REQUIRED:
        if not (prior / artifact).exists():
            raise ValueError(f"prior pack incomplete; missing {artifact}")


def verify_prior(prior):
    verify_prior_artifacts(prior)
    findings = read_json(prior / "findings.json")
    schema_version = findings.get("schema_version", 0)
    if schema_version != EXPECTED_SCHEMA_VERSION:
        raise ValueError(f"prior findings.json schema_version={schema_version}, expected {EXPECTED_SCHEMA_VERSION}")
    return findings


def build_diff(current, prior):
    current_findings = verify_current(current)
    if not prior.exists():
        return build_baseline(current)

    verify_prior_artifacts(prior)
    if benchmark_is_segmented(current / "competitor-benchmark.csv") and not benchmark_is_segmented(prior / "competitor-benchmark.csv"):
        return build_migration_baseline(current)

    prior_findings = verify_prior(prior)
    current_buckets = bucket_distribution(current / "classification.csv")
    prior_buckets = bucket_distribution(prior / "classification.csv")
    current_clusters = cluster_counts(current / "cluster.csv")
    prior_clusters = cluster_counts(prior / "cluster.csv")
    all_clusters = sorted(set(current_clusters) | set(prior_clusters))
    current_surges = surge_findings(current_findings)
    prior_surges = surge_findings(prior_findings)
    current_coverage = coverage_states(current_findings)
    prior_coverage = coverage_states(prior_findings)
    all_coverage = sorted(set(current_coverage) | set(prior_coverage))
    current_toxic = flagged_domains(current_findings)
    prior_toxic = flagged_domains(prior_findings)

    return {
        "baseline": False,
        "brand_share": {
            "current": current_findings["brand_share"],
            "delta": current_findings["brand_share"] - prior_findings["brand_share"],
            "prior": prior_findings["brand_share"],
        },
        "bucket_distribution": {
            "target": {
                "current": current_buckets,
                "delta": bucket_delta(current_buckets, prior_buckets),
                "prior": prior_buckets,
            }
        },
        "cluster_shape": {
            "added_clusters": sorted(set(current_clusters) - set(prior_clusters)),
            "per_cluster": {
                key: {
                    "current_count": current_clusters.get(key, 0),
                    "delta": current_clusters.get(key, 0) - prior_clusters.get(key, 0),
                    "prior_count": prior_clusters.get(key, 0),
                }
                for key in all_clusters
            },
            "removed_clusters": sorted(set(prior_clusters) - set(current_clusters)),
        },
        "current_run_id": current_findings["run_id"],
        "prior_run_id": prior_findings["run_id"],
        "service_page_coverage": {
            key: {
                "changed": (
                    current_coverage.get(key, "unavailable") != prior_coverage.get(key, "unavailable")
                    and "unavailable" not in (current_coverage.get(key, "unavailable"), prior_coverage.get(key, "unavailable"))
                ),
                "current_state": current_coverage.get(key, "unavailable"),
                "prior_state": prior_coverage.get(key, "unavailable"),
            }
            for key in all_coverage
        },
        "surge_clusters": {
            "new_surges": sorted_values(current_surges, set(current_surges) - set(prior_surges)),
            "persisting_surges": sorted_values(current_surges, set(current_surges) & set(prior_surges)),
            "resolved_surges": sorted_values(prior_surges, set(prior_surges) - set(current_surges)),
        },
        "toxic_tail": {
            "new_flagged_domains": sorted(current_toxic - prior_toxic),
            "no_longer_flagged": sorted(prior_toxic - current_toxic),
            "persistent": sorted(current_toxic & prior_toxic),
        },
    }


def verify_case(case_dir):
    current = case_dir / "current-run"
    prior = case_dir / "prior-pack"
    expected_diff = case_dir / "expected-diff.json"
    expected_error = case_dir / "expected-error.txt"
    try:
        actual = build_diff(current, prior)
    except ValueError as error:
        if not expected_error.exists():
            raise
        expected = expected_error.read_text(encoding="utf-8").strip()
        if str(error) != expected:
            fail(f"{case_dir.name}: expected {expected!r}, got {str(error)!r}")
        return

    if expected_error.exists():
        fail(f"{case_dir.name}: expected error but diff succeeded")
    expected = expected_diff.read_text(encoding="utf-8").replace("\r\n", "\n")
    if canonical_json(actual) != expected:
        fail(f"{case_dir.name}: expected-diff.json does not match generated diff")
    if canonical_json(build_diff(current, prior)) != canonical_json(actual):
        fail(f"{case_dir.name}: generated diff is not deterministic")


def main():
    cases = [path for path in sorted(FIXTURE_ROOT.iterdir()) if path.is_dir()]
    if len(cases) != 10:
        print(f"FAIL fixture-set: expected ten diff fixture cases, found {len(cases)}", file=sys.stderr)
        return 1
    failures = 0
    for case_dir in cases:
        try:
            verify_case(case_dir)
        except Exception as error:
            failures += 1
            print(f"FAIL {case_dir.name}: {error}", file=sys.stderr)
    if failures:
        print(f"diff-vs-prior-run fixture verification failed: {failures} case(s)", file=sys.stderr)
        return 1
    print("diff-vs-prior-run fixture verification passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
