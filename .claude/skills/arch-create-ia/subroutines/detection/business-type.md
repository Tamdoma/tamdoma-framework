# Subroutine: detection/business-type

## Purpose

Detect whether business is Physical Location (PLB) or Service Area (SAB) type.

## When to Use

Invoke after detection/business-scope returns `scope = LOCAL`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_description` | string | Yes | Description of the business |

## Process

### Physical Location Business (PLB) Examples

Customers visit the business:
- Med spas, day spas, wellness centers
- Dental clinics, dental offices, orthodontists
- Restaurants, cafes, bakeries, bars
- Retail stores, boutiques, showrooms
- Gyms, fitness studios, yoga studios
- Salons, barbershops, nail salons
- Hotels, motels, bed & breakfasts
- Auto dealerships, car washes
- Banks, credit unions
- Urgent care, clinics, medical offices

### Service Area Business (SAB) Examples

Business travels to customers:
- Plumbers, electricians, HVAC technicians
- Landscapers, lawn care, tree services
- Roofers, painters, general contractors
- Carpet cleaners, house cleaners, maids
- Specialty field services
- Locksmiths, garage door repair
- Pool cleaning, pool maintenance
- Moving companies, junk removal
- Mobile pet grooming, mobile car detailing
- Home inspectors, appraisers

### Ambiguous Cases (Ask User)

- Catering (venue-based or mobile?)
- Photography (studio or on-location?)
- Tutoring (center or in-home?)
- Personal training (gym-based or mobile?)
- Florists (storefront or delivery-only?)

### Detection Flow

1. Extract business type from user input
2. Match against PLB and SAB lists
3. If clear match → auto-select and proceed
4. If ambiguous → ask: "Does your business have a physical location customers visit, or do you travel to customers?"

### Detection Keywords

**PLB Keywords:** store, shop, office, clinic, studio, spa, salon, restaurant, gym

**SAB Keywords:** repair, service, cleaning, installation, mobile, contractor, technician

## Output

Returns:
- `business_type`: "PLB" or "SAB"
- `confidence`: "high" or "ambiguous"
- `clarification_needed`: boolean

## Validation

- [ ] Business description analyzed
- [ ] Keywords checked against lists
- [ ] Type determined or flagged ambiguous
- [ ] User asked if ambiguous
- [ ] Final type confirmed
