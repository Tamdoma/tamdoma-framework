# Issue: topical-page-planning

- [page-records](page-records/brief.md): research freezes one record per page (subject, title, slug, section) and the sitemap files every page from its record, each record used once per network.
- [appended-page-records](appended-page-records/brief.md): articles added in later cycles carry the same record and join a matching existing section, or are reported unplaceable.

#78 closes by design under QM-O1: only the client-link item on a top-N list links. `client-link-footprint` delivers that behavior. Its `readable-outbound-links` leaf still says "root top-N page" and needs the QK-O1 wording ("the planned top-N page").
