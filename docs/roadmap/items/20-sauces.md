# Item #20: Sauces

- Status: ✅ shipped
- Priority: P1
- ADR: [ADR 0006](../../adr/0006-postgresql-data-model-and-persistence.md)
- Verified: PHPUnit `SauceControllerTest`; Vitest `sauces.test.tsx`; manual screenshot of `/sauces` (cs).

## Summary

A menu item under Recipes listing pizza sauces, grouped by base (tomato, cream, herb, vegetable). Six presets are seeded: Neapolitan pomodoro crudo, Sicilian sfincione sauce, New York pizza sauce, vodka sauce, pesto alla genovese and a roasted squash, butter and sage cream. Users can add, edit and delete their own sauces.

## Acceptance Criteria

1. `sauces` table with `/api/sauces` CRUD, `?base=` filter, `?search=` and `?locale=en` like recipes.
2. `app:seed:sauces` seeds the presets with English translations from the shared seed dictionary; it runs in `scripts/dev.sh` and CI.
3. The web page falls back to the presets and localStorage when the API is offline.
4. Czech and English texts have identical keys.
