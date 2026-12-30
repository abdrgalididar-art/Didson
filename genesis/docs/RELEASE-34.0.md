# EGO Genesis 34.0 · Характер в поступках

## What to watch

Start a clearing and follow the small gold thought beside A. A mint outline marks the result. Tap the row below the clearing to review the last 40 completed actions with the resident and day. The row and its animation are read-only. The five quick gifts, their placement and the world clock work as in 33.0.

With no gifts, watch A lift the spoon and toss the ball. Later the same ball can roll to a different free spot. Reading a second time lets A repeat the gesture in the book. A first attempt at holding the pan may produce a metallic clink. Repeated attempts turn into practice. The sound uses the same switch as the existing music. Reduced motion keeps the action visible as a still pose.

## Apple decisions

An urgent need for food outweighs a preference for cooking or gardening. A satiated founder can toss and catch a lone offered apple. A surplus can lead to an early trip to the grove. A gardener carries an apple to free soil and may immediately fetch water if rested. The tree needs real water and time to produce fruit.

The cook brings a real apple and water to a hearth. A loaf makes a pie possible. A missing loaf leaves a stewed apple as a fallback. A new, free loaf near the hearth can change the recipe before the ingredients are committed. The reserved ingredients can only enter one meal. The dish appears after cooking finishes and the map has a free slot.

Practice belongs to each resident. Approaching an object, watching the animation and reopening the journal cannot produce an item or change a skill. The simulation runs locally. The optional GGUF integration is unchanged.

## Update and verification

On Android, use «Мир и данные» → «Экспорт мира» before updating the existing installation. A previous world keeps its residents and progress. Its action history starts with new observations. Use «Импорт мира» to restore an exported JSON file.

Run the following commands from the repository root.

- `node --test genesis/tests/*.test.cjs` includes the same-map decision tests, interruptions, idempotent cooking, personal memory and save recovery.
- `node genesis/tests/browser-smoke.cjs` exercises the first observation, its journal, arrival and the established settlement in Chrome.
- `node genesis/tests/touch-screen.cjs` checks file-based loading, narrow layouts, touch, local audio, the ball and the action sheet.
