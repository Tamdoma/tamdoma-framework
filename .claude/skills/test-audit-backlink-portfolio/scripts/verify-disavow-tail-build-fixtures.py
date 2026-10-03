import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "kit" / "fixtures" / "disavow-tail-build"

EXPECTED = {
    "01-per-domain": "fixture.json",
    "02-tld-aggressive": "fixture.json",
    "03-cumulative-dedup": "fixture.json",
    "04-prior-override": "fixture.json",
    "05-failure-modes": "fixture.json",
    "06-banner-limits": "fixture.json",
    "07-empty-tail": "fixture.json",
}

REQUIRED_FAILURES = {
    "rules-not-found",
    "rules-yaml-malformed",
    "prior-disavow-malformed",
    "prior-disavow-not-found-and-not-baseline",
    "prior-run-ambiguous",
    "per-url-line-length-exceeded",
}


class CaseFailure(Exception):
    pass


def fail(message: str) -> None:
    raise CaseFailure(message)


def load(case_id: str) -> dict:
    path = ROOT / case_id / EXPECTED[case_id]
    if not path.exists():
        fail(f"missing fixture: {path}")
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if data.get("case_id") != case_id:
        fail(f"case_id mismatch: {path}")
    return data


def verify_per_domain() -> None:
    per_domain = load("01-per-domain")
    contains = set(per_domain["expected"]["disavow_txt_contains"])
    excludes = set(per_domain["expected"]["disavow_txt_excludes"])
    single_detector = set(per_domain["expected"]["single_detector_candidates"])
    if "domain:solo-tier-three.test" not in excludes:
        fail("per-domain fixture does not prove Tier 3 needs a second detector")
    if "domain:three-hit.test" not in contains:
        fail("per-domain fixture does not prove [15] high findings enter the consensus pool")
    if "domain:ugc-corroborated.test" not in contains:
        fail("per-domain fixture does not prove sponsored/UGC findings can render with stricter corroboration")
    if "domain:sponsored.test" not in single_detector or "domain:sponsored.test" not in excludes:
        fail("per-domain fixture does not prove sponsored/UGC withholding without stricter corroboration")
    if "domain:competitor-only.test" not in excludes:
        fail("per-domain fixture does not prove competitor-scope [15] exclusion")
    if "domain:competitor-only.test" in single_detector:
        fail("per-domain fixture allows competitor-scope [15] into the single-detector pool")
    for entry, detector_ids in per_domain["expected"]["rendered_candidate_detector_ids"].items():
        if len(set(detector_ids)) < 2:
            fail(f"rendered fixture candidate lacks two detector families: {entry}")
    if "domain:solo-tier-three.test" not in single_detector:
        fail("per-domain fixture does not preserve single-detector candidates for review")
    source_breakdown = per_domain["expected"]["source_breakdown"]
    if "link_grade_high" not in source_breakdown or "topicality" not in source_breakdown:
        fail("per-domain fixture still uses the old link-grade/topicality source breakdown contract")


def verify_tld() -> None:
    tld = load("02-tld-aggressive")
    if "domain:test-pbn" not in tld["expected"]["disavow_tld_aggressive_contains"]:
        fail("TLD fixture does not prove pinned domain token")
    if "domain:test-pbn" not in tld["expected"]["disavow_cumulative_excludes"]:
        fail("TLD fixture does not prove cumulative isolation")
    fallback = tld["expected"]["reviewer_only_fallback"]
    if fallback["manifest"]["tld_syntax_status"] != "reviewer-only-fallback":
        fail("TLD fixture does not prove reviewer-only fallback manifest status")
    if "domain:test-pbn" not in fallback["disavow_tld_aggressive_excludes"]:
        fail("TLD fixture does not prove reviewer-only fallback omits domain token")


def verify_cumulative() -> None:
    cumulative = load("03-cumulative-dedup")
    prior_source = cumulative["expected"]["prior_source"]
    if ".spec/shared/deliverables" in prior_source or "backlink-pulls" not in prior_source:
        fail("cumulative fixture prior source is not raw-run scoped")
    if "domain:Bad-Example.com" not in cumulative["expected"]["cumulative_contains"]:
        fail("cumulative fixture does not preserve first-seen rendered line")


def verify_prior_override() -> None:
    prior_override = load("04-prior-override")
    if prior_override["expected"]["line_form_validation"] != "pass":
        fail("prior override fixture does not assert line-form validation")


def verify_failure_modes() -> None:
    failures = load("05-failure-modes")
    observed = {case["expected_halt"] for case in failures["cases"]}
    missing = REQUIRED_FAILURES - observed
    if missing:
        fail(f"missing failure fixtures: {', '.join(sorted(missing))}")


def verify_banner() -> None:
    banner = load("06-banner-limits")
    if not banner["expected"]["all_outputs_contain_banner"]:
        fail("banner fixture does not cover all outputs")
    if banner["expected"]["line_limit_halt"] != "cumulative-line-limit-exceeded":
        fail("banner fixture does not cover cumulative line limit")
    if banner["expected"]["byte_limit_halt"] != "cumulative-file-size-exceeded":
        fail("banner fixture does not cover cumulative byte limit")


def verify_empty_tail() -> None:
    empty_tail = load("07-empty-tail")
    if not empty_tail["expected"]["non_blocking"]:
        fail("empty-tail fixture does not assert non-blocking behavior")
    if set(empty_tail["expected"]["files"]) != {"disavow.txt", "disavow-tld-aggressive.txt", "disavow-cumulative.txt"}:
        fail("empty-tail fixture does not cover all three outputs")
    if set(empty_tail["expected"]["render_mode"].values()) != {"header-only"}:
        fail("empty-tail fixture does not assert header-only rendering")

CASES = {
    "01-per-domain": verify_per_domain,
    "02-tld-aggressive": verify_tld,
    "03-cumulative-dedup": verify_cumulative,
    "04-prior-override": verify_prior_override,
    "05-failure-modes": verify_failure_modes,
    "06-banner-limits": verify_banner,
    "07-empty-tail": verify_empty_tail,
}


def main() -> int:
    if not (ROOT / "INDEX.md").exists():
        print("FAIL fixture-set: missing disavow fixture index", file=sys.stderr)
        return 1
    failures = 0
    for case_id, check in CASES.items():
        try:
            check()
        except Exception as error:
            failures += 1
            print(f"FAIL {case_id}: {error}", file=sys.stderr)
    if failures:
        print(f"disavow-tail-build fixture verification failed: {failures} case(s)", file=sys.stderr)
        return 1
    print("disavow-tail-build fixtures verified")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
