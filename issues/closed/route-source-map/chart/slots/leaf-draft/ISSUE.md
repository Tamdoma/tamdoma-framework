# Issue: route-source-map

- [page-map](page-map/brief.md): the website build writes one page map, and paragraph coverage pairs pages through it and reads all rendered copy.
- [changelog-links](changelog-links/brief.md): the changelog honours an explicit canonical domain and proves links through the page map.

`changelog-links` waits on `page-map` for the map.
