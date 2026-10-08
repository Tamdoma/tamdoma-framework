# Schema recommendations

Plan declares an id the built page does not define.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "fixture-missing-id@1",
  "tokens": ["site-url"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "National Brand"},
        {"@type": "Organization", "@id": "[site-url]#missing"}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}}
  }
}
```
