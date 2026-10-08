# Schema recommendations

Service page referencing an organization @id the page does not define.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-dangling-id@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "SERVICE": {
      "graph": [
        {"@type": "Service", "@id": "[page-url]#service", "name": "Repair", "provider": {"@id": "[site-url]#organization"}},
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "Austin Pipe Co"}
      ]
    }
  },
  "routes": {
    "/": {"template": "SERVICE", "tokens": {"site-url": "https://local.example/", "page-url": "https://local.example/"}}
  }
}
```
