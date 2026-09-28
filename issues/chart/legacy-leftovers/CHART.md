# Chart: v1 leftovers are removed and v1-only reports close when v1 retires

## Destination
The unused `admin-bootstrap-operator-ds` skill and its runbook line are deleted after remove-legacy-route lands. #87, #89 and #99 close when remove-legacy-route lands.

## Forks taken
- [Delete or repair the unused operator bootstrap skill](forks/bootstrap-disposition.md): 5a (round 1): delete it after remove-legacy-route lands.
- [When to close fixed and v1-only reports](forks/closures.md): 7a (round 1): #91 and #103 closed 2026-09-28, #87 #89 #99 close when remove-legacy-route lands.

## Open forks
None.

## Fog
None.

## Off route
- #87, #89, #99: v1 only. Run `akrogon close Tamdoma/tamdoma-framework#<n> --by "legacy-route-retirement/remove-legacy-route <commit>"` for each when remove-legacy-route lands.
- #91 and #103: closed 2026-09-28 (0f722250f, 400609680).

Handed off 2026-09-28
