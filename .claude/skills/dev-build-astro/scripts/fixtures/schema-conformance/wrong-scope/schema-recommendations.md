# Schema recommendations

National page emitting a local-scope business type under the plan's declared @id.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "fixture-wrong-scope@1",
  "tokens": ["site-url"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "Northstar SaaS"}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}}
  }
}
```
