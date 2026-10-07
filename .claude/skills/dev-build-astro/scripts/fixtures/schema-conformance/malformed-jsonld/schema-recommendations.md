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
      "@type": ["Organization"],
      "ids": {},
      "required_entities": ["Organization"],
      "required_properties": {},
      "required_relationships": []
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}}
  }
}
```
