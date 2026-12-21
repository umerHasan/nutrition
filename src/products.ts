import { z } from "zod";
import { Decimal } from "decimal.js";
import type { Plan, Key } from "./domain.ts";
export const actives = [
  "magnesium",
  "d",
  "iron",
  "b12",
  "vitc",
  "calcium",
  "zinc",
  "a",
  "b1",
  "b2",
  "b3",
  "b5",
  "b6",
  "b9",
  "e",
  "k",
  "selenium",
  "copper",
  "potassium",
  "phosphorus",
  "choline",
  "manganese",
  "sodium",
  "epa",
  "dha",
] as const;
export type Active = (typeof actives)[number];
const component = z.strictObject({
  key: z.enum(actives),
  form: z.string().trim().max(120),
  amount: z.number().positive().max(1e9).nullable(),
});
export const productSchema = z
  .strictObject({
    id: z.uuid(),
    name: z.string().trim().min(1).max(100),
    brand: z.string().trim().max(100),
    serving: z.number().positive().max(1000),
    unit: z.enum([
      "tablet",
      "capsule",
      "gummy",
      "drop",
      "mL",
      "scoop",
      "g",
      "sachet",
    ]),
    reason: z.string().max(300),
    notes: z.string().max(500),
    source: z.string().max(300),
    archived: z.boolean(),
    components: z.array(component).min(1).max(actives.length),
  })
  .refine(
    (p) => new Set(p.components.map((c) => c.key)).size === p.components.length,
  );
export type Product = z.infer<typeof productSchema>;
export const doseSchema = z.strictObject({
  id: z.uuid(),
  product: z.uuid(),
  day: z.iso.date(),
  mode: z.enum(["Planned", "Eaten"]),
  qty: z.number().positive().max(1e6),
  occasion: z.string().max(80),
});
export type Dose = z.infer<typeof doseSchema>;
export function revise(plan: Plan, product: Product, previous?: string): Plan {
  return {
    ...plan,
    products: [
      product,
      ...(plan.products ?? []).map((p) =>
        p.id === previous ? { ...p, archived: true } : p,
      ),
    ],
  };
}
export function record(plan: Plan, items: Dose[], remove?: string): Plan {
  const changed = new Set(items.map((d) => d.id));
  if (remove) changed.add(remove);
  const old = plan.doses ?? [];
  const touched = [...old.filter((d) => changed.has(d.id)), ...items];
  const untouched = (mode: Dose["mode"], day: string) =>
    !touched.some((d) => d.day === day && d.mode === mode);
  return {
    ...plan,
    doses: [...old.filter((d) => !changed.has(d.id)), ...items],
    complete: plan.complete.filter((day) => untouched("Planned", day)),
    eatenComplete: plan.eatenComplete.filter((day) => untouched("Eaten", day)),
  };
}
export function supplements(
  plan: Plan,
  days: string[],
  mode: Dose["mode"],
  key: Key,
) {
  let sum = new Decimal(0),
    known = 0;
  const names = new Map<string, string>(),
    unknown = new Set<string>();
  for (const d of plan.doses ?? []) {
    if (!days.includes(d.day) || d.mode !== mode) continue;
    const p = plan.products!.find((p) => p.id === d.product)!;
    const c = p.components.find((c) => c.key === key);
    if (!c) continue;
    names.set(p.id, p.name);
    if (c.amount === null) {
      unknown.add(p.name);
      continue;
    }
    sum = sum.add(new Decimal(c.amount).mul(d.qty).div(p.serving));
    known++;
  }
  return { sum, known, names: [...names.values()], unknown: [...unknown] };
}
// US adult ULs. See NIH ODS consumer sheets linked by the reference pages.
export const limits = { magnesium: 350, d: 100, iron: 45 };
export function above(key: Active, food: Decimal, supp: Decimal) {
  if (key !== "magnesium" && key !== "d" && key !== "iron") return false;
  return (key === "magnesium" ? supp : supp.add(food)).gt(limits[key]);
}
