import { test } from "node:test";
import assert from "node:assert/strict";
import { Decimal } from "decimal.js";
import { empty, planSchema } from "../src/domain.ts";
import {
  above,
  productSchema,
  record,
  revise,
  supplements,
  type Dose,
} from "../src/products.ts";
const day = "2026-12-21";
const product = productSchema.parse({
  name: "Multi",
  brand: "",
  reason: "",
  notes: "",
  source: "",
  id: crypto.randomUUID(),
  unit: "tablet",
  serving: 2,
  archived: false,
  components: [
    { key: "magnesium", form: "citrate", amount: 200 },
    { key: "iron", form: "unknown", amount: null },
  ],
});
const dose: Dose = {
  id: crypto.randomUUID(),
  product: product.id,
  day,
  mode: "Planned",
  qty: 1,
  occasion: "Breakfast",
};
const p = record(revise(empty, product), [dose]);
test("per-unit scaling, report separation and unknown blend", () => {
  const mg = supplements(p, [day], "Planned", "magnesium");
  assert.equal(mg.sum.toNumber(), 100);
  assert.equal(supplements(p, [day], "Eaten", "magnesium").known, 0);
  assert.equal(supplements(p, [day], "Planned", "iron").unknown.length, 1);
  assert.equal(above("magnesium", new Decimal(300), mg.sum), false);
  assert.equal(above("magnesium", new Decimal(0), new Decimal(351)), true);
  assert.equal(above("d", new Decimal(10), new Decimal(91)), true);
  assert.equal(above("iron", new Decimal(20), new Decimal(25)), false);
});
test("versioned labels, product overlaps, backup validation and dose removal", () => {
  const newer = { ...product, id: crypto.randomUUID(), serving: 1 };
  const next = revise(p, newer, product.id);
  assert.equal(
    supplements(next, [day], "Planned", "magnesium").sum.toNumber(),
    100,
  );
  const both = record(next, [
    { ...dose, id: crypto.randomUUID(), product: newer.id },
  ]);
  const restored = planSchema.parse(JSON.parse(JSON.stringify(both)));
  const result = supplements(restored, [day], "Planned", "magnesium");
  assert.equal(result.names.length, 2);
  assert.equal(result.sum.toNumber(), 300);
  assert.equal(record(restored, [], dose.id).doses?.length, 1);
  assert.throws(() => planSchema.parse({ ...p, products: [] }));
  assert.throws(() => planSchema.parse({ ...p, doses: [dose, dose] }));
  assert.throws(() =>
    productSchema.parse({
      ...product,
      components: [...product.components, ...product.components],
    }),
  );
});
