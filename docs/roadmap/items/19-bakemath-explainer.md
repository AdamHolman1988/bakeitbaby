# Item #19: BakeMath: Sourced Maths, Chemistry & Physics

- Status: ✅ shipped
- Priority: P2
- ADR: [ADR 0008](../../adr/0008-fermentation-model-and-bake-tools.md)
- Verified: `next build`; manual screenshot of `/bakemath` (cs/en).

## Summary

A menu item explaining every formula the app uses, split into short sections: baker's percentages, yeast forms, fermentation chemistry, gas physics, temperature, flour (W, P/L, absorption), gluten maturity, how the model runs (parameter table marking measured vs calibrated values), and sources.

## Acceptance Criteria

1. Worked examples are computed from the model's exported constants.
2. Each parameter is labelled measured, rule of thumb, or calibrated.
3. Sources link to Hibberd & Parker 1976, Oyeyinka & Bassey 2025, Salvadó et al. 2011, Rosso et al. 1993, Hamelman, JayArr Bread and Jago 1911.
4. Czech and English texts have identical keys.
