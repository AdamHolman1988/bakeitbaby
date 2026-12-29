# Item #18: BakeMySchedule: Time Window → Suitable Flours & Yeast

- Status: ✅ shipped
- Priority: P1
- ADR: [ADR 0008](../../adr/0008-fermentation-model-and-bake-tools.md)
- Verified: planner tests in `tests/fermentation-model.test.ts` (2 h RT offers only W ≤ 220; gluten-free rejected); `next build`; manual screenshot of `/bakemyschedule`.

## Summary

The inverse of BakeLab. The user enters the time they have (room temperature before the fridge, fridge, room temperature after) and both temperatures; BakeMySchedule lists the flours that are *suitable* for that window, not a ranking, with the yeast dose for the chosen yeast type, batch grams, and the reason every other flour was rejected. A second tab estimates how long leftover dough stays good in the fridge or at room temperature.

## Acceptance Criteria

1. Only flours shown in the calculator are considered.
2. A flour is suitable when the solved yeast is within 0.01–5 % fresh, gluten maturity ends between 25 % and the degradation threshold, and hydration fits its range.
3. Rejections are explained (under-matured, degraded, too little time, hydration, no W).
4. The main calculator uses the same solver for direct doughs, so the two never disagree.
5. Leftovers: remaining hours in fridge and at room temperature plus a gluten outlook chart.
