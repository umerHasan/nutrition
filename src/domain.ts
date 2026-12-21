import {productSchema,doseSchema} from "./products.ts";
import { Decimal } from "decimal.js";
import { z } from "zod";
import data from "./foods.json" with { type: "json" };
import catalog from "./catalog.json" with { type: "json" };
import rawDishes from "./dishes.json" with { type: "json" };
import { ratesFor, methods } from "./retention.ts";
export const { keys } = data;
export type Food = Omit<(typeof data.foods)[number], "per100"> & {
  group?: string;
  per100: Partial<Record<Key, number>>;
  label?: Label;
  recipe?: Recipe;
};
export const foods: Food[] = [...data.foods, ...catalog];
const baseGroups = [
  "Fruit",
  "Nuts & seeds",
  "Spices & pantry",
  "Fruit",
  "Fruit",
  "Dairy & eggs",
  "Pulses & soy",
  "Grains & breads",
  "Dairy & eggs",
  "Dairy & eggs",
  "Vegetables",
  "Vegetables",
];
export const foodGroup = (f: Food) =>
  f.group ?? baseGroups[data.foods.findIndex((x) => x.id === f.id)];
export const categories = [...new Set(foods.map(foodGroup))].sort();
const builtins = new Map(foods.map((f) => [f.id, f]));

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
const text = z.string().trim().min(1).max(80);
const recipeSchema = z.strictObject({
  category: z.string().max(80),
  steps: z.string().max(4000),
  yieldGrams: z.number().positive().max(100000),
  servings: z.int().positive().max(1000),
  ingredients: z.array(z.strictObject({
    food: z.int(), unit: z.string().min(1), qty: z.number().positive().max(1e6),
    method: z.int().min(0).max(methods.length - 1).optional(),
  })).min(1).max(80),
});
export type Recipe = z.infer<typeof recipeSchema>;
export const labelSchema = z.strictObject({
  recipe: recipeSchema.optional(),
  id: z.int().negative(),
  name: text,
  brand: z.string().trim().max(80),
  source: z.string().trim().max(500),
  date: z.iso.date(),
  unit: text.refine((s) => !["g", "gram", "grams"].includes(s.toLowerCase())),
  grams: z.number().min(0.001).max(100000),
  basis: z.enum(["serving", "100g"]),
  values: z
    .partialRecord(z.enum(nutrients), z.number().min(0).max(1e9))
    .refine((v) => Object.keys(v).length > 0),
  archived: z.boolean(),
});
export type Label = z.infer<typeof labelSchema>;
export function fromLabel(label: Label): Food {
  const { id, name, brand, unit, grams, values, basis } = label;
  return {
    id,
    name,
    recipe: label.recipe,
    group: label.recipe ? "Dishes" : "My foods",
    description: brand || "Personal food",
    aliases: brand,
    units: [{ pid: 0, label: unit, grams, count: 1 }],
    label,
    per100: Object.fromEntries(
      Object.entries(values).map(([k, v]) => [
        k,
        basis === "100g" ? v : new Decimal(v!).mul(100).div(grams).toNumber(),
      ]),
    ),
  };
}
export const foodFor = (id: number, labels: Label[] = []) =>
  id < 0 ? fromLabel(labels.find((x) => x.id === id)!) : builtins.get(id)!;
export function searchFoods(list: Food[], query: string, group = "") {
  const q = query.trim().toLowerCase();
  return list
    .filter(
      (f) =>
        (!group || foodGroup(f) === group) &&
        q
          .split(/\s+/)
          .every((t) =>
            (f.name + " " + f.aliases + " " + f.description)
              .toLowerCase()
              .includes(t),
          ),
    )
    .sort(
      (a, b) =>
        Number(b.name.toLowerCase().startsWith(q)) -
        Number(a.name.toLowerCase().startsWith(q)),
    );
}
export function sameSizeFamily(a: string, b: string) {
  const base = (s: string) => s.replace(/^(small|large|medium) /, "");
  return base(a) === base(b) && a !== b;
}

export const measures = (f: Food) => [
  ...f.units,
  { label: "g", grams: 1, count: 1, pid: 0 },
];
export function grams(f: Food, label: string, qty: Decimal.Value) {
  const m = measures(f).find((m) => m.label === label)!;
  return new Decimal(qty).mul(m.grams).div(m.count);
}
export function amount(f: Food, key: Key, g: Decimal.Value) {
  const value = f.label ? f.label.values[key] : f.per100[key];
  if (value === undefined) throw Error("No recorded value for " + key);
  return new Decimal(value)
    .mul(g)
    .div(f.label?.basis === "serving" ? f.label.grams : 100);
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
  const [head, ...rest] = label.split(" ");
  const names: Record<string, string> = {
    ...plural,
    "pecan half": "pecan halves",
    oz: "oz",
    "fl oz": "fl oz",
    strawberry: "strawberries",
    blueberry: "blueberries",
    cherry: "cherries",
    mulberry: "mulberries",
    raspberry: "raspberries",
    potato: "potatoes",
    tomato: "tomatoes",
    peach: "peaches",
    radish: "radishes",
  };
  const noun = label.split(" ").at(-1)!;
  const many = /^(cup|tsp|tbsp) /.test(label)
    ? [head === "cup" ? "cups" : head, ...rest].join(" ")
    : Object.hasOwn(names, label)
      ? names[label]
      : Object.hasOwn(names, noun)
        ? label.slice(0, -noun.length) + names[noun]
        : label.endsWith("s")
          ? label
          : label + "s";
  return fmt(q) + " " + (q === 1 ? label : many);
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
const entry = z.strictObject({
  id: z.uuid(),
  food: z.int(),
  day: date,
  meal: z.enum(occasions),
  unit: z.string(),
  qty: z.number().positive().max(1e7),
});
const common = { entries: z.array(entry), complete: z.array(date) };
const old = z.strictObject({
  ...common,
  version: z.literal(1),
  catalog: z.literal("sr-2018-v1"),
});
const current = z.strictObject({
  ...common,
  version: z.literal(2),
  catalog: z.literal("sr-2018-v2"),
  labels: z.array(labelSchema),
});

const item = entry.extend({
  series: z.uuid().optional(),
  planId: z.uuid().optional(),
  occasion: z.string().trim().min(1).max(60).optional(),
});
const additional = {
  eaten: [] as z.infer<typeof item>[],
  eatenComplete: [] as string[],
  skipped: [] as string[],
};
const v3 = current.extend({
  products:z.array(productSchema).optional(),
  doses:z.array(doseSchema).optional(),
  version: z.literal(3),
  entries: z.array(item),
  eaten: z.array(item),
  eatenComplete: z.array(date),
  skipped: z.array(z.uuid()),
});
export const planSchema = z
  .union([
    v3,
    current.transform((p) => ({ ...p, ...additional, version: 3 as const })),
    old.transform((p) => ({
      ...p,
      ...additional,
      version: 3 as const,
      catalog: "sr-2018-v2" as const,
      labels: [] as Label[],
    })),
  ])
  .pipe(v3)
  .refine((p) => {
    const ids = new Map(p.labels.map((l) => [l.id, l]));
    const planned = new Set(p.entries.map((e) => e.id));
    const all = [...p.entries, ...p.eaten];
    const unique = (values: string[]) => new Set(values).size === values.length;
    const linked = p.eaten.flatMap((e) => (e.planId ? [e.planId] : []));
    return (
      unique((p.products??[]).map(x=>x.id)) &&
      unique((p.doses??[]).map(x=>x.id)) &&
      (p.doses??[]).every(d=>p.products?.some(x=>x.id===d.product)) &&
      ids.size === p.labels.length &&
      p.labels.every(l => validRecipe(l, p.labels)) &&
      unique(all.map((e) => e.id)) &&
      unique(p.complete) &&
      unique(p.eatenComplete) &&
      unique([...linked, ...p.skipped]) &&
      [...linked, ...p.skipped].every((id) => planned.has(id)) &&
      !p.entries.some((e) => e.planId) &&
      !p.eaten.some((e) => e.series) &&
      unique(p.entries.flatMap((e) => (e.series ? [e.series + e.day] : []))) &&
      all.every((e) => {
        if (e.food < 0) {
          const l = ids.get(e.food);
          return l && (e.unit === "g" || e.unit === l.unit);
        }
        const f = builtins.get(e.food);
        return f && measures(f).some((m) => m.label === e.unit);
      })
    );
  });
export type Plan = z.infer<typeof planSchema>;
export type Entry = z.infer<typeof item>;
export const empty: Plan = {
  version: 3,
  catalog: "sr-2018-v2",
  labels: [],
  entries: [],
  complete: [],
  ...additional,
};
export function updateLabel(plan: Plan, input: Label, previous?: number) {
  const id = plan.labels.reduce((min, l) => Math.min(min, l.id), 0) - 1;
  const label = labelSchema.parse({ ...input, id, archived: false });
  return planSchema.parse({
    ...plan,
    labels: [
      label,
      ...plan.labels.map((l) =>
        l.id === previous ? { ...l, archived: true } : l,
      ),
    ],
  });
}
export const weight = (e: Entry, labels: Label[] = []) =>
  grams(foodFor(e.food, labels), e.unit, e.qty);
export function subtotal(entries: Entry[], key: Key, labels: Label[] = []) {
  let sum = new Decimal(0);
  const missing = new Set<string>();
  let known = 0;
  for (const e of entries) {
    const food = foodFor(e.food, labels);
    if (food.per100[key] === undefined) {
      missing.add(food.name);
      continue;
    }
    sum = sum.add(amount(food, key, grams(food, e.unit, e.qty)));
    known++;
  }
  return { sum, missing: [...missing], known };
}
export function total(entries: Entry[], key: Key, labels: Label[] = []) {
  const result = subtotal(entries, key, labels);
  if (result.missing.length) throw Error("Incomplete food data");
  return result.sum;
}
export function displayTotal(
  r: ReturnType<typeof subtotal> & { confirmedZero?: boolean },
) {
  if (r.confirmedZero) return "0";
  if (!r.known) return "—";
  return fmt(r.sum) + (r.missing.length ? "*" : "");
}
export function report(p: Plan, days: string[], key: Key) {
  const entries = p.entries.filter((e) => days.includes(e.day));
  const done = days.filter((day) => p.complete.includes(day));
  const result = subtotal(entries, key, p.labels);
  const completed = subtotal(
    entries.filter((e) => done.includes(e.day)),
    key,
    p.labels,
  );
  const average =
    done.length && !completed.missing.length
      ? completed.sum.div(done.length)
      : null;
  return {
    ...result,
    average,
    done: done.length,
    confirmedZero: done.length > 0 && !entries.length,
  };
}

export function recipeLabel(name: string, input: Recipe, labels: Label[]): Label {
  const recipe = recipeSchema.parse(input);
  const rows = recipe.ingredients.map(i => {
    const f = foodFor(i.food, labels);
    if (!f || f.recipe || (i.method !== undefined && f.id !== 168462))
      throw new Error("Unsupported ingredient or preparation");
    return { f, g: grams(f, i.unit, i.qty), method: i.method };
  });
  const values: Label["values"] = {};
  for (const k of nutrients) {
    if (rows.some(({f}) => f.per100[k] === undefined)) continue;
    const sum = rows.reduce((total, {f, g, method}) => {
      const percent = method === undefined ? 100 : ratesFor(k)?.[method] ?? 100;
      return total.add(amount(f, k, g).mul(percent).div(100));
    }, new Decimal(0));
    values[k] = sum.div(recipe.servings).toNumber();
  }
  return labelSchema.parse({
    name, id: -1, recipe, unit: "serving", archived: false,
    brand: recipe.category, date: localDate(), source: "Ingredient estimate",
    grams: recipe.yieldGrams / recipe.servings, basis: "serving", values
  });
}

function validRecipe(l: Label, labels: Label[]) {
  if (!l.recipe) return true;
  try {
    const expected = recipeLabel(l.name, l.recipe, labels);
    return l.unit === expected.unit && l.basis === expected.basis &&
      l.grams === expected.grams && nutrients.every(k => l.values[k] === expected.values[k]);
  } catch { return false; }
}

export const dishes: Food[] = rawDishes.map(({id, name, ...r}) => {
  const f = { ...fromLabel(recipeLabel(name, r, [])), id, label: undefined };
  if (builtins.has(id)) throw new Error("Duplicate dish ID");
  builtins.set(id, f);
  return f;
});
