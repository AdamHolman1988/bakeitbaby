# Item #17: BakeLab: Fermentation, Water Absorption & Gluten Curves

- Status: ✅ shipped
- Priority: P1
- ADR: [ADR 0008](../../adr/0008-fermentation-model-and-bake-tools.md)
- Verified: `tests/fermentation-model.test.ts` (model anchors, preferment carry-over); `next build`; manual screenshot of `/bakelab`.

## Summary

A menu item that plots how a dough behaves over time: rise since last degassing, total gas, gluten structure (maturity and breakdown) and water absorption. Up to three setups are overlaid so direct, biga, poolish and biga + poolish with a fresh flour portion can be compared.

## Acceptance Criteria

1. Setups take flour (from the flour table), hydration, yeast type and dose, method with preferment share/hydration/yeast/time/temperature, and a room → fridge → room schedule.
2. Charts show fridge periods, a "ready" marker and a "degraded" marker/threshold.
3. "Fit to schedule" solves the final-mix yeast with the shared model.
4. Preferment flour carries its maturity and grown yeast into the final dough.
5. No database or API changes.
