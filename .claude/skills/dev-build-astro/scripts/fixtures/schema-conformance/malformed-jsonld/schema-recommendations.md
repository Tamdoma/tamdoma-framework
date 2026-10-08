# Schema recommendations

Page carries unparseable JSON-LD.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "fixture-malformed-jsonld@1",
  "tokens": ["site-url"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "National Brand"}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}}
  }
}
```
