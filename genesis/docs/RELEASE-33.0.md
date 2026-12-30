# EGO Genesis 33.0 · Живая поляна

## Starting a world

The default origin still has one resident and nine objects. The first screen puts the map above a five-item tray. The settlement report opens under «Жизнь поселения». Returning players keep their residents, groups and current world. Choose «Начало жизни · один житель» only to start another world. Export a backup before switching.

## Placement

Drag a gift to the clearing, or tap a gift and then the destination. The full catalogue also waits for a location, including after another resident arrives. Drag a free object or tap it and choose «Переместить на поляне». Drops outside the map and interrupted drags leave the world unchanged. Use Back to cancel a pending placement.

A gold label identifies the resident using or carrying an object. A diamond indicates communal work. A move checks current reservations and object identity again on release. It changes only the coordinates of the existing item. The standard inventory limits, gift history and autosave still apply.

## Sound and graphics

The original instrumental loop is bundled locally as Ogg Vorbis. Playback starts on a user gesture. The speaker button retains its setting on the device independently of world exports. The dawn effect and fireflies respect reduced motion. Map decorations use a separate deterministic generator.

## Verification

Run the Node test suite from the repository root with `node --test genesis/tests/*.test.cjs`. Run `node genesis/tests/browser-smoke.cjs` for a real arrival and the legacy settlement, then `node genesis/tests/touch-screen.cjs` for Chrome touch input, audio and reload at phone widths. The tests use temporary profiles.

At seeds 1–9, 42, 98765 and 305419896, each origin ran 6,360 active ticks without gifts. All twelve lit a hearth and baked bread. The 66 loaves, 100 harvests and 60 completed plans matched 32.1. Neither run produced a pie. Physical Android checks remain separate from Chrome and signing verification.
