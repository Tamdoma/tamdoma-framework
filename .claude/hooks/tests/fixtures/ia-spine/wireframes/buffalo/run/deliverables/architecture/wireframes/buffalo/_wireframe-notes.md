# Wireframe Notes

## Stems

- home (HOME): 1 route, evidence read
- location (LOCATION): 17 routes, evidence read (16 geo pages borrow the /locations/buffalo-ny read)
- service (SERVICE): 12 routes, evidence read (10 pages), facts-only (2 pages)
- service-location (SERVICE-LOCATION): 12 routes, evidence read (10 pages), facts-only (2 pages)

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
- Facts-only pages: /flies: unread
- Facts-only pages: /flies/buffalo-ny: unread
- Facts-only pages: /ticks: unread
- Facts-only pages: /ticks/buffalo-ny: unread
- Locks not offered: /locations/buffalo-ny: Termite control service
- Borrowed bans: none (borrow-candidates.ts printed 0 candidates)

## Custom Patterns

- service, service-location > pest-signs: signs, hiding spots, entry routes and risk of one pest; no library id covers pest diagnosis
- service, service-location > pest-identification: species and biology of one pest; no library id covers identification
- service, service-location > treatment-options: comparison of treatment methods and DIY versus professional; `service-benefits` covers benefits only, not method choice
- service, service-location > treatment-safety: household safety and preparation before a visit; no library id covers it
- service, service-location > service-cost: cost drivers and offers; the local library has no pricing id
- home, location, service, service-location > seasonal-pests: how Buffalo seasons drive pest activity; no library id covers it
- home, location, service, service-location > service-plans: one-time versus recurring plans; the local library has no plan or pricing id
- home, location, service, service-location > commercial-services: property types served beyond homes; no library id covers it

## Omission Waivers

- LOCATION > services-grid: client_fact Termite control service: The business records list no termite service, so the office page does not offer termite control.
