# Schema recommendations

Page emits two ld+json blocks; packaging is review-only, content still checked.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "fixture-double-jsonld@1",
  "tokens": ["site-url"],
  "templates": {
    "HOME": {
      "@type": ["Organization"],
      "ids": {"organization": "[site-url]#organization"},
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
