import { test } from "node:test";
import assert from "node:assert/strict";
import {
  foods,
  foodFor,
  foodGroup,
  searchFoods,
  grams,
  amount,
  subtotal,
  displayTotal,
  report,
  planSchema,
  empty,
  updateLabel,
  fromLabel,
  labelSchema,
  sameSizeFamily,
  nutrients,
  type Entry,
} from "../src/domain.ts";
import { memory } from "../src/store.ts";
const date = "2026-12-21";
const label = labelSchema.parse({
  id: -1,
  name: "Test cracker",
  brand: "Kitchen",
  source: "Back panel",
  date,
  unit: "packet",
  grams: 25,
  basis: "serving",
  values: { protein: 5, sodium: 0 },
  archived: false,
});
const e: Entry = {
  id: crypto.randomUUID(),
  day: date,
  food: -1,
  meal: "Snack",
  unit: "packet",
  qty: 2,
};
test("USDA pantry, commercial bread and counted portions", () => {
  const gram = (id: number, q = 1) => {
    const f = foodFor(id);
    return grams(f, f.units[0].label, q).toNumber();
  };
  assert.equal(gram(171844), 68);
  assert.equal(gram(170572, 18), 28.35);
  assert.equal(gram(170554, 2), 28);
  assert.equal(gram(170556, 16), foodFor(170556).units[1].grams);
  assert.equal(gram(170567, 23), 28.35);
  assert.equal(gram(174683, 10), 49);
  assert.equal(gram(170923), 2.1);
  assert.equal(gram(173757), 164);
  assert.equal(gram(171477, 0.5), 86);
  assert.ok(sameSizeFamily("medium tomato", "small tomato"));
  assert.ok(!sameSizeFamily("medium tomato", "cup chopped"));
  assert.ok(
    foods.every(
      (f) =>
        foodGroup(f) &&
        f.units.length &&
        f.units.every((m) => m.grams > 0 && m.count > 0),
    ),
  );
  assert.equal(
    foods.filter((f) => nutrients.some((k) => f.per100[k] === undefined))
      .length,
    41,
  );
});
test("Urdu, English and Roman Urdu names resolve together", () => {
  for (const q of ["besan", "بیسن", "chickpea flour"])
    assert.equal(searchFoods(foods, q)[0].id, 174288);
  assert.equal(searchFoods(foods, "palak", "Vegetables").length, 2);
  assert.equal(searchFoods(foods, "roti", "Fruit").length, 0);
});
test("incomplete nutrient values stay distinct from zero in totals and averages", () => {
  const roti = { ...e, food: 171844, unit: "chapati", qty: 1 };
  const apple = {
    ...e,
    id: crypto.randomUUID(),
    food: 171688,
    unit: "medium apple",
    qty: 1,
  };
  const p = { ...empty, entries: [roti, apple], complete: [date] };
  assert.equal(displayTotal(subtotal([roti], "vitc")), "—");
  const r = report(p, [date], "vitc");
  assert.equal(displayTotal(r), "8.37*");
  assert.deepEqual(r.missing, ["Plain chapati"]);
  assert.equal(r.average, null);
  assert.equal(report(p, [date], "protein").average?.toNumber(), 8.1232);
  const next = updateLabel(empty, label);
  assert.equal(displayTotal(subtotal([e], "sodium", next.labels)), "0");
  assert.equal(displayTotal(subtotal([e], "iron", next.labels)), "—");
});
test("per-serving and per-100-g labels, immutable revisions, restore and archive", async () => {
  const first = { ...updateLabel(empty, label), entries: [e] };
  const second = updateLabel(
    first,
    { ...label, basis: "100g", values: { protein: 8 } },
    -1,
  );
  assert.equal(second.labels[1].archived, true);
  assert.equal(
    amount(fromLabel(second.labels[0]), "protein", 25).toNumber(),
    2,
  );
  const db = memory();
  await db.commit(null, planSchema.parse(JSON.parse(JSON.stringify(second))));
  const restored = (await db.load())!.plan;
  assert.equal(report(restored, [date], "protein").sum.toNumber(), 10);
  assert.equal(restored.labels[1].source, "Back panel");
});
test("legacy migration and malformed custom references", () => {
  const original = {
    version: 1,
    catalog: "sr-2018-v1",
    entries: [],
    complete: [],
  };
  assert.deepEqual(planSchema.parse(original), empty);
  assert.throws(() => planSchema.parse({ ...empty, entries: [e] }));
  assert.throws(() => planSchema.parse({ ...empty, labels: [label, label] }));
  for (const patch of [
    { grams: 0 },
    { values: {} },
    { values: { iron: -1 } },
    { values: { untracked: 7 } },
    { unit: "g" },
    { id: 171688 },
  ]) {
    assert.throws(() => labelSchema.parse({ ...label, ...patch }));
  }
});
