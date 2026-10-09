# prep/discover-pitch-sources

Discover the cross-workspace artifacts needed for an audit pitch.

Read brand tokens, audit findings, screenshots, site URLs, and operator-uploaded pitch assets from `.spec/` paths supplied in the handoff or workspace state. Write a source manifest for later composition subroutines.

Prospect material (discovery notes, the prospect's own business records, audit findings, screenshots, site URLs, operator uploads) enters only through this source manifest. `business_data_path` is the pitching agency's folder. Never read or list it as the prospect.
