# Issue: merge-speed

- [rest-lanes](rest-lanes/brief.md): the rest work runs in four balanced sequential lanes inside core and the mocked index-urls retries stop sleeping for real, so core's slowest lane shrinks.
- [selftest-in-core](selftest-in-core/brief.md): hooks:selftest runs inside core beside the other members, so only cheap runs before core.
