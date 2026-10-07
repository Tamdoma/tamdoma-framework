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
      "@type": ["Organization"],
      "ids": {
        "organization": "[site-url]#organization",
        "missing": "[site-url]#missing"
      },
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
