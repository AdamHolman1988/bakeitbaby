# ADR 0008: Shared Fermentation Model for BakeLab, BakeMySchedule and the Calculator

- Status: Accepted
- Date: 2026-10-25
- Deciders: adamu, Claude
- Roadmap: `#17`, `#18`, `#19`

## Context

BakeLab (curves over time), BakeMySchedule (time window → suitable flours and yeast) and the
main calculator all need to answer the same question: what happens to a dough with a
given flour, hydration, yeast and temperature schedule. The calculator used a fixed
yeast step table (0.5 % fresh for anything ≤ 4 h), which disagreed with any time- and
temperature-aware answer. The flour table already holds W, P/L, protein and hydration
range; nothing else is printed on retail packs.

## Decision

1. One client-side model, `apps/web/src/domain/fermentation-model.ts`, simulates a gram
   of dough in 3-minute steps. BakeLab, BakeMySchedule and `calculateDough` (direct method,
   no explicit yeast) all use it; no tool may carry its own yeast or tolerance rule.
2. Every constant is either measured (with its source in a doc comment) or marked
   `CALIBRATED`. Anchors: Hibberd & Parker 1976 (CO2 rate, CO2 solubility, diastatic
   activity), Salvadó et al. 2011 (yeast cardinal temperatures), Hamelman (×3 per 9 °C),
   Oyeyinka & Bassey 2025 (absorption follows P/L, not protein).
3. Flour tolerance is calibrated so the existing W matrix (ADR 0004) comes out of the
   model; flours are judged by W, not protein.
4. No new database columns or API endpoints. Inputs the packs do not print (falling
   number, gluten index) are not asked for.
5. BakeMath renders its worked examples from the model's exported constants, so the
   explanation cannot drift from the computation.

## Consequences

Curves are estimates and are labelled as such in the UI. Changing a constant moves the
calculator, BakeLab and BakeMySchedule together: `tests/fermentation-model.test.ts` pins the
practice anchors (2 h at 24 °C ≈ 1–3 % fresh yeast; 24 h cold ≈ 0.08–0.25 % instant).
BakeMySchedule plans direct doughs only; preferments are compared in BakeLab. Sourdough and
gluten-free flours are outside the model.
