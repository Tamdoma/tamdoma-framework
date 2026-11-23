# Wireframe Notes

## Stems

- home (HOME): 1 routes, evidence read
- location (LOCATION): 1 routes, evidence read
- service (SERVICE): 12 routes, evidence read (2 facts-only)
- service-location (SERVICE-LOCATION): 12 routes, evidence read (2 facts-only)
- service-area (SERVICE-AREA): 16 routes, evidence facts-only

## Evidence

- Units: 11 reads carded
- Read notes: /: buffalo-new-york-united-states--pest-control usable_page1 5
- Read notes: /ants: buffalo-new-york-united-states--ant-exterminator usable_page1 4
- Read notes: /ants/buffalo-ny: buffalo-new-york-united-states--ant-exterminator usable_page1 4
- Read notes: /bed-bugs: buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
- Read notes: /bed-bugs/buffalo-ny: buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
- Read notes: /bees: buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
- Read notes: /bees/buffalo-ny: buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
- Read notes: /cockroaches: buffalo-new-york-united-states--cockroach-exterminator usable_page1 4
- Read notes: /cockroaches/buffalo-ny: buffalo-new-york-united-states--cockroach-exterminator usable_page1 4
- Read notes: /fleas: buffalo-new-york-united-states--flea-exterminator usable_page1 3
- Read notes: /fleas/buffalo-ny: buffalo-new-york-united-states--flea-exterminator usable_page1 3
- Read notes: /locations/buffalo-ny: buffalo-new-york-united-states--pest-control usable_page1 5
- Read notes: /mice: buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
- Read notes: /mice/buffalo-ny: buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
- Read notes: /mosquitoes: buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
- Read notes: /mosquitoes/buffalo-ny: buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
- Read notes: /rats: buffalo-new-york-united-states--rat-exterminator usable_page1 3
- Read notes: /rats/buffalo-ny: buffalo-new-york-united-states--rat-exterminator usable_page1 3
- Read notes: /rodents: buffalo-new-york-united-states--rodent-exterminator usable_page1 4
- Read notes: /rodents/buffalo-ny: buffalo-new-york-united-states--rodent-exterminator usable_page1 4
- Read notes: /wasps: buffalo-new-york-united-states--wasp-exterminator usable_page1 3
- Read notes: /wasps/buffalo-ny: buffalo-new-york-united-states--wasp-exterminator usable_page1 3
- Facts-only pages: /locations/buffalo-ny/alden: no_read
- Facts-only pages: /locations/buffalo-ny/amherst: no_read
- Facts-only pages: /locations/buffalo-ny/cheektowaga: no_read
- Facts-only pages: /locations/buffalo-ny/clarence: no_read
- Facts-only pages: /locations/buffalo-ny/depew: no_read
- Facts-only pages: /locations/buffalo-ny/east-aurora: no_read
- Facts-only pages: /locations/buffalo-ny/eden: no_read
- Facts-only pages: /locations/buffalo-ny/hamburg: no_read
- Facts-only pages: /locations/buffalo-ny/kaisertown: no_read
- Facts-only pages: /locations/buffalo-ny/kenmore: no_read
- Facts-only pages: /locations/buffalo-ny/lackawanna: no_read
- Facts-only pages: /locations/buffalo-ny/lancaster: no_read
- Facts-only pages: /locations/buffalo-ny/north-buffalo: no_read
- Facts-only pages: /locations/buffalo-ny/orchard-park: no_read
- Facts-only pages: /locations/buffalo-ny/west-seneca: no_read
- Facts-only pages: /locations/buffalo-ny/williamsville: no_read
- Facts-only pages: /flies/buffalo-ny: unread
- Facts-only pages: /ticks/buffalo-ny: unread
- Facts-only pages: /flies: unread
- Facts-only pages: /ticks: unread
- Locks not offered: /locations/buffalo-ny: Termite control service
- Borrowed bans: none (borrow-candidates.ts printed 0 candidates)
- Punished bans: none (counts.yaml marks no topic punished)

## Custom Patterns

- service, service-location > pest-identification: no library id covers telling pest species apart.
- service, service-location > signs-and-risks: no library id covers infestation signs, hiding spots and health or sting risk.
- home, location, service, service-location > local-conditions: no library id covers local seasons, weather and housing that drive pest activity. local-area is reserved for towns and neighbourhoods from client facts.
- service, service-location > treatment-safety: no library id covers child and pet safety of treatments.
- service, service-location > pest-prevention: no library id covers homeowner prevention and entry-point sealing.
- home, location, service, service-location > property-types: no library id covers how the service adapts to rentals, multi-unit and commercial properties.
- home, location, service, service-location > pricing-plans: no library id covers cost drivers, plans, offers and guarantees together.

## Omission Waivers

- LOCATION > services-grid: client_fact Termite control service: No service record under services/ offers termite control, so the Buffalo landing page does not list it.
