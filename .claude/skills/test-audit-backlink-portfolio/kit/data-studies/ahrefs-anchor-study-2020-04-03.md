---
source_type: data_study
citation_key: ahrefs-anchor-study-2020-04-03
study_name: "Anchor Text: A Data-Driven Guide"
publisher: Ahrefs
published: 2020-04-03
sample_size: 384614
citation_string: "Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03"
source_url: "https://ahrefs.com/blog/anchor-text/"
binds_to_subroutines:
  - report/render-team-report
  - report/render-client-report
---

## Study summary
Ahrefs studied backlinks to 384,614 web pages drawn from top search results across 19,840 keywords, then reported Spearman correlations between ranking position and several anchor-text or surrounding-text measurements. The article was updated on 2020-04-03 and remains the original source for this kit entry. The useful audit takeaway is conservative: the reported correlations are weak or close to zero, so the study can support rejecting rigid anchor-percentage prescriptions, but it cannot support replacing them with new fixed targets.

## Findings

| Source measurement | Source value |
|---|---|
| Spearman correlation (average), exact-match anchors | 0.1436 |
| Spearman correlation (median), exact-match anchors | 0.1869 |
| Spearman correlation (average), phrase-match anchors | 0.1057 |
| Spearman correlation (median), phrase-match anchors | 0.1393 |
| Spearman correlation (average), partial-match anchors | 0.1076 |
| Spearman correlation (median), partial-match anchors | 0.1393 |
| Spearman correlation (average), random anchors | 0.0161 |
| Spearman correlation (median), random anchors | 0.0130 |
| Spearman correlation (average), exact-match keyword in surrounding link text | 0.0640 |
| Spearman correlation (average), partial-match keyword in surrounding link text | 0.0205 |
| Spearman correlation (average), 1+ words from the target query in surrounding link text | -0.0701 |

## Caveats
This study reports observed correlations, not anchor-distribution prescriptions. The validator at [13] must reject any percentage target range that quotes this study as authority. Ahrefs' article itself warns that study design limitations make direct causal interpretation unsafe.

## Access record
Source URL pinned at: https://ahrefs.com/blog/anchor-text/
Access date: 2026-04-29
QA recheck date: 2026-04-29
Observed page title on QA recheck: "What Is Anchor Text? Everything You Need to Know (No Jargon!)".
Observed source text on QA recheck still states that the study analyzed 384,614 web pages.
The source page exposes the Spearman values as individual text statements rather than one literal HTML table; the `## Findings` table preserves the source labels and values without rounding.
Published date preserved in frontmatter as the source's updated date: 2020-04-03.

## Citation string
Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

## Source
https://ahrefs.com/blog/anchor-text/
