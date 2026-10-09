---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: sports-injury
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
    findings: []
  - unit_id: summit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
    findings: []
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
---

# Write batch log: website-writing-r2-b1

Both pages were rewritten from their re-specced unit specs.

- sports-injury: now names the Maple Street Run Lab, the return-to-run program (graded treadmill runs and a video gait review before discharge).
- summit: the Saturday hours now include the Saturday Walk-in Screening (8:00 to 10:00 am, free 15-minute injury screens, no appointment needed).

Voice came from `/.spec/shared/business/brand/voice.md` (approved by Dana Kessler, voice description, no exact wording). No approved text was present on either page, so there are no approved-text conflicts.

## Rewritten units

### sports-injury
- spec_path: /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
- paths read:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/shared/business/brand/voice.md
- siblings:

pelvic-floor hero text:

```
# Pelvic Floor Therapy

Pelvic floor care in a private room, with the same therapist at every visit.

In Summit, Maya Ortiz, PT, DPT, helps with postpartum recovery, incontinence, pelvic pain and recovery after prostate surgery.

[Book a one-on-one visit](/contact/)
```

post-surgical-rehab hero text:

```
# Post-Surgical Rehabilitation

Get back on your feet after surgery, working from your surgeon's plan.

In Summit, we help you recover after joint replacement, ACL reconstruction, rotator cuff repair and spinal surgery, with the same therapist from evaluation to discharge.

[Book a one-on-one visit](/contact/)
```

### summit
- spec_path: /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
- paths read:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/shared/business/brand/voice.md
- siblings: none (sibling_heroes is empty)
