# Wireframe Notes

## Stems

- home (HOME): 1 route, evidence read
- service (SERVICE): 12 routes, evidence read (10) and facts-only (2)
- service-location (SERVICE-LOCATION): 12 routes, evidence read (10) and facts-only (2)
- location (LOCATION): 17 routes, evidence read (1 landing page, 16 geo pages borrowing its read)

## Evidence

- Units: 11 reads carded, all with a `sections` call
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
- Facts-only pages: /flies: unread
- Facts-only pages: /flies/buffalo-ny: unread
- Facts-only pages: /ticks: unread
- Facts-only pages: /ticks/buffalo-ny: unread
- Locks not offered: /locations/buffalo-ny: Termite control service
- Borrowed bans: none (borrow-candidates.ts printed 0 candidates)

## Custom Patterns

- service, service-location > signs-of-infestation: no library id covers the signs that tell a homeowner to call
- service, service-location, home, location > pest-causes: no library id covers why, where and when a pest shows up locally
- service, service-location > pest-risks: no library id covers health and damage risk or why DIY falls short
- service, service-location, home, location > treatment-options: no library id compares treatment choices or plan types on a local site
- service, service-location > treatment-safety: no library id covers child, pet and plant safety of treatment
- service, service-location > prevention: no library id covers stopping a pest from returning
- service, service-location > service-cost: `pricing-tiers` is a national pattern for plan pricing; local pest cost depends on inspection
- service, service-location, home, location > commercial-service: no library id covers service for rentals and businesses

## Omission Waivers

- LOCATION > services-grid: client_fact Termite control service: No service record under services/ offers termite control, so the location page does not promise it.
