import { Decimal } from "decimal.js";
import { z } from "zod";
import data from "./foods.json" with { type: "json" };
export const { foods, keys } = data;
export type Food = (typeof foods)[number];
export type Key = keyof typeof keys;
export const nutrients = Object.keys(keys) as Key[];
export const occasions = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snack",
  "Drink",
  "Other",
] as const;
export const foodFor = (id: number) => foods.find((f) => f.id === id)!;
export const measures = (f: Food) => [
  ...f.units,
  { label: "g", grams: 1, count: 1, pid: 0 },
];
export function grams(f: Food, label: string, qty: Decimal.Value) {
  const m = measures(f).find((m) => m.label === label)!;
  return new Decimal(qty).mul(m.grams).div(m.count);
}
export function amount(f: Food, key: Key, g: Decimal.Value) {
  return new Decimal(g).mul(f.per100[key]).div(100);
}
export function fmt(value: Decimal.Value) {
  const n = new Decimal(value);
  return n.gt(0) && n.lt(0.005) ? "<0.01" : n.toDecimalPlaces(2).toString();
}
export function portion(label: string, q: number) {
  const plural: Record<string, string> = {
    "walnut half": "walnut halves",
    leaf: "leaves",
    tsp: "tsp",
    tbsp: "tbsp",
    g: "g",
  };
  return fmt(q) + " " + (q === 1 ? label : (plural[label] ?? label + "s"));
}
export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}
export function shift(date: string, n: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return localDate(d);
}
export function week(date: string) {
  const offset = (new Date(date + "T12:00:00").getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => shift(date, i - offset));
}
const date = z.iso
  .date()
  .min(10)
  .refine((d) => d >= "1900-01-01" && d <= "9999-12-31");
const entry = z
  .strictObject({
    id: z.uuid(),
    food: z.int(),
    day: date,
    meal: z.enum(occasions),
    unit: z.string(),
    qty: z.number().positive().max(1e7),
  })
  .refine((e) => {
    const f = foodFor(e.food);
    return f && measures(f).some((m) => m.label === e.unit);
  });
export const planSchema = z
  .strictObject({
    version: z.literal(1),
    catalog: z.literal("sr-2018-v1"),
    entries: z.array(entry),
    complete: z.array(date),
  })
  .refine(
    (p) =>
      new Set(p.entries.map((e) => e.id)).size === p.entries.length &&
      new Set(p.complete).size === p.complete.length,
  );
export type Plan = z.infer<typeof planSchema>;
export type Entry = z.infer<typeof entry>;
export const empty: Plan = {
  version: 1,
  catalog: "sr-2018-v1",
  entries: [],
  complete: [],
};
export const weight = (e: Entry) => grams(foodFor(e.food), e.unit, e.qty);
export function total(entries: Entry[], key: Key) {
  return entries.reduce(
    (s, e) => s.add(amount(foodFor(e.food), key, weight(e))),
    new Decimal(0),
  );
}
export function report(p: Plan, days: string[], key: Key) {
  const entries = p.entries.filter((e) => days.includes(e.day));
  const done = days.filter((day) => p.complete.includes(day));
  const average = done.length
    ? total(
        entries.filter((e) => done.includes(e.day)),
        key,
      ).div(done.length)
    : null;
  return { sum: total(entries, key), average, done: done.length };
}
