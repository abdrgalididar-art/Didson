# EGO Genesis 32.1

## The first hearth

On a new clearing, residents can use their observations of metal and stone to discover an alternative to the lantern. The builders collect stone and a metal sample, visit a separate source of dry fibre and work at the building site together. The spark route needs the stone delivery and active work on site. A real lantern bypasses this work. Sources follow the settlement's reusable material sampling rules. No lamp or extra inventory is spawned. Ongoing work and the choice of ignition survive a reload.

Gatherers with low needs may reserve real fruit for planting if soil and water are available. The ordinary carry, planting, watering and growth rules still apply. A cook can use a free loaf that was baked at the hearth during preparation. An occupied loaf, missing bread or bread left elsewhere does not count. The relationship panel reports the ignition method, bread and meals.

## Group history

A group keeps its ID and formation time while at least two of its members stay together. The largest continuing core inherits the ID, with age and ID as deterministic tie breakers. Arrivals, departures, splits, mergers and full dissolutions have distinct records. Read the group numbers on the map and the direction of help and lessons in the relationship panel. Older records lacking directional information are displayed without an inferred giver or teacher.

Existing settlements start a separate contact record at the current tick. They retain their residents and scenario. An older two-founder world never gets a second introduction. Existing origin worlds keep their history and valid group IDs. The UI marks pre-upgrade membership records as archival. No retrospective counter reconstruction is attempted.

## Reproduction and limits

The fresh start comparison uses the actual origin bootstrap (not the classic world in the test harness), with seeds 1 through 9, 42, 98765 and 305419896. Run 6360 active ticks at each seed. The paired variant places a lantern at (130, 152) before the first tick. Check the actual hearth contributions, finished bread, mature fruit picked and finished life plans. These are sample results, not guaranteed outcomes.

| Series | Worlds with a hearth and bread | Loaves | Harvests | Completed plans | Pies |
| --- | ---: | ---: | ---: | ---: | ---: |
| 32.0 without gifts | 0/12 | 0 | 82 | 57 | 0 |
| 32.1 without gifts | 12/12 | 66 | 100 | 60 | 0 |
| 32.0 with lantern | 12/12 | 86 | 48 | 57 | 0 |
| 32.1 with lantern | 12/12 | 91 | 78 | 63 | 1 |

The gift-free runs completed 23 outposts compared with 24 previously. Stopped or abandoned plans rose from 9 to 11. Pies remain rare. Group identity tracks real contacts and membership. Group-specific occupations and multiplayer are outside this patch. Export the current world before installing. Mobile Chrome coverage is separate from physical-device testing.
