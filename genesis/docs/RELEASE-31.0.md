# Genesis 31.0

The new **Цели жителей** panel appears in the settlement view. It follows each descendant's current project, completed steps, interruptions and recent decisions. Founders continue to use their own plans. The observer can give items and inspect what happens.

Residents now weigh their own experience, available facilities, local needs and competing projects. Unavailable actions have separate waiting states. A brief interruption for survival or crop growth can extend a stage within a fixed budget. Stalled residents try a prerequisite or change projects. Repeated failures discourage an immediate return to the same goal. A new specialty needs sustained practice to replace an established one.

New projects include stocking the community, gathering grain through baking bread, and surveying through inspecting a new outpost. Only personal results advance a stage. Grain and flour have a short priority window for their producer. Surveyed construction sites can request real stock from a source. Builders can reclaim a redundant, idle tool at physical contact. They still have to carry and assemble the materials. A courier who finds an empty outpost can take a fresh local report home. Sharing knowledge requires an encounter.

Version 31.0 uses the existing Android package and save format. The map limit is still 52 objects, including up to six food supply slots. The existing limit of two outposts remains in effect. Progress depends on timing, geography, needs, population and available materials. Unfinished projects remain possible.

## Verification

Run `node --test genesis/tests/*.test.cjs` and `node genesis/tests/browser-smoke.cjs` from the repository root. The autonomy tests cover interruption, two distinct actors, import, changing professions, part reuse, face-to-face learning and a fresh autonomous world. The release workflow checks the Android signature, package, version and bundled assets.
