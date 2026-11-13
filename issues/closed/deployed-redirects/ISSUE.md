# Issue: deployed-redirects

- [exact-final-urls](exact-final-urls/brief.md): redirect maps point only at exact final URLs judged from the built `dist/`, so no old URL answers a temporary slash hop (#601)
- [deployed-redirect-check](deployed-redirect-check/brief.md): go-live and a standalone command request every old URL and the http and www/apex forms on the canonical host and require one permanent hop to a page that answers 200 (#601)
