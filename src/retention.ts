import type { Key } from "./domain.ts";
// USDA Release 6, printed table for greens, PDF page 10. Percent of the
// original batch remaining, in code order below. Recipe calculations apply these only to selected raw spinach methods.
export const methods = [
  [3001, "Bake"],
  [3004, "Boil in little water, drain"],
  [3005, "Boil covered by water, drain"],
  [3006, "Boil and use the liquid"],
  [3015, "Stir-fry"],
] as const;
type Rates = readonly [number, number, number, number, number];
const mineral = [100, 95, 95, 100, 100] as const;
const greens: Partial<Record<Key, Rates>> = {
  calcium: mineral,
  iron: mineral,
  magnesium: mineral,
  phosphorus: [100, 90, 85, 100, 100],
  potassium: [100, 90, 85, 100, 100],
  sodium: mineral,
  zinc: mineral,
  copper: mineral,
  vitc: [70, 60, 55, 70, 85],
  b1: [90, 85, 80, 90, 90],
  b2: [95, 95, 90, 95, 95],
  b3: [95, 90, 85, 95, 95],
  b6: [95, 90, 85, 95, 95],
  b9: [75, 65, 60, 75, 85],
  choline: [95, 95, 95, 95, 90],
  carotene: [95, 95, 95, 95, 90],
};
export const ratesFor = (key: Key) => greens[key];
