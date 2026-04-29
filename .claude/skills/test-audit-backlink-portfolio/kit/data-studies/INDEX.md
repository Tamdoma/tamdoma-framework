# Data Studies Index

## Citation string format

`<publisher>, <study_name>, <sample_size_with_commas> web pages studied, <published date ISO>`

- Preserve the publisher and study name from the original source.
- Keep the sample size comma-formatted in the citation string.
- Keep the string byte-for-byte identical across frontmatter, the entry's `## Citation string` section, and this index.

## Studies

| citation_key | study_name | published | sample_size | citation_string | file | binds_to_subroutines |
|---|---|---|---|---|---|---|
| ahrefs-anchor-study-2020-04-03 | Anchor Text: A Data-Driven Guide | 2020-04-03 | 384614 | Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03 | ahrefs-anchor-study-2020-04-03.md | report/render-team-report, report/render-client-report |

## Runtime lookup contract

Validators and renderers resolve data-study citation keys against this index. A missing key is a hard fail: the validator must refuse the report.
