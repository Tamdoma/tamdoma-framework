# Wireframe Notes

## Stems

- home (HOME): 1 route, evidence read
- location (LOCATION): 1 route, evidence read
- service (SERVICE): 12 routes, evidence read (/flies, /ticks facts-only)
- service-location (SERVICE-LOCATION): 12 routes, evidence read (/flies/buffalo-ny, /ticks/buffalo-ny facts-only)
- service-area (SERVICE-AREA): 16 routes, evidence facts-only (default sections)

## Evidence

- Units: 11 reads carded
- Read notes: /: buffalo-new-york-united-states--pest-control usable_page1 5
- Read notes: /locations/buffalo-ny: buffalo-new-york-united-states--pest-control usable_page1 5
- Read notes: /ants, /ants/buffalo-ny: buffalo-new-york-united-states--ant-exterminator usable_page1 4
- Read notes: /bed-bugs, /bed-bugs/buffalo-ny: buffalo-new-york-united-states--bed-bug-exterminator usable_page1 2
- Read notes: /bees, /bees/buffalo-ny: buffalo-new-york-united-states--bee-removal-near-me usable_page1 5
- Read notes: /cockroaches, /cockroaches/buffalo-ny: buffalo-new-york-united-states--cockroach-exterminator usable_page1 4
- Read notes: /fleas, /fleas/buffalo-ny: buffalo-new-york-united-states--flea-exterminator usable_page1 3
- Read notes: /mice, /mice/buffalo-ny: buffalo-new-york-united-states--mouse-exterminator-near-me usable_page1 4
- Read notes: /mosquitoes, /mosquitoes/buffalo-ny: buffalo-new-york-united-states--mosquito-control-near-me usable_page1 5
- Read notes: /rats, /rats/buffalo-ny: buffalo-new-york-united-states--rat-exterminator usable_page1 3
- Read notes: /rodents, /rodents/buffalo-ny: buffalo-new-york-united-states--rodent-exterminator usable_page1 4
- Read notes: /wasps, /wasps/buffalo-ny: buffalo-new-york-united-states--wasp-exterminator usable_page1 3
- Facts-only pages: /flies, /flies/buffalo-ny, /ticks, /ticks/buffalo-ny: unread
- Facts-only pages: /locations/buffalo-ny/* (16 geo pages): no_read
- Locks not offered: /locations/buffalo-ny: Termite control service
- Borrowed bans: none (0 borrow candidates)
- Punished bans: none (no counts row marked punished)

## Custom Patterns

- service, service-location > pest-signs: no library id covers the signs of an infestation and when to call
- service, service-location > pest-identification: no library id covers species, entry causes and hiding places
- service, service-location, home, location > pest-season: no library id covers seasonal pest activity in Buffalo
- service, service-location > treatment-safety: no library id covers pest health risks and treatment safety for people and pets
- service, service-location > treatment-options: no library id covers treatment methods against do-it-yourself fixes
- service, service-location > prepare-prevent: no library id covers preparing for a visit and preventing a return
- service, service-location, home, location > pricing-plans: no local library id covers cost drivers and protection plans
- service, service-location, home, location > commercial-service: no library id covers rentals and commercial property types

## Omission Waivers

- LOCATION > services-grid: client_fact Termite control service: No termite offering exists in the services records, so the office page must not promise termite work.
