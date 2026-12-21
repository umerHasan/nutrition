import { test } from "node:test";
import assert from "node:assert/strict";
import {
  articles,
  topics,
  search,
  review,
  driUrl,
  retention,
  daily,
  symbol,
  tracked,
} from "../src/articles.ts";
import ref from "../src/reference.json" with { type: "json" };
import {
  foodFor,
  foods,
  amount,
  grams,
  keys,
  nutrients,
  planSchema,
  total,
} from "../src/domain.ts";
import { createHash } from "node:crypto";

test("all editorial sections have trusted source links and review gates stay closed", () => {
  const hosts = [
    "www.canada.ca",
    "www.ars.usda.gov",
    "ods.od.nih.gov",
    "medlineplus.gov",
    "www.who.int",
    "www.fda.gov",
    "www.cdc.gov",
  ];
  const check = (s: string) => {
    const url = new URL(s);
    assert.ok(
      hosts.includes(url.hostname) &&
        url.protocol === "https:" &&
        url.pathname.length > 5,
    );
  };
  check(retention);
  assert.equal(topics.length, 50);
  assert.equal(review.personalComparisons, false);
  assert.equal(review.reviewer, null);
  for (const k of topics) {
    const a = articles[k];
    for (const key of ["body", "foods", "low", "high", "handling"] as const) {
      assert.ok(a[key].length >= 30, k + " " + key);
      assert.ok(a.sources[key].section);
      check(a.sources[key].url);
    }
  }
  assert.deepEqual(topics.filter(tracked).sort(), [...nutrients].sort());
  assert.equal(new Set(Object.values(keys)).size, 39);
});
test("adult reference packs have eight values each and match reference bands", () => {
  for (const [key, row] of Object.entries(ref)) {
    assert.ok(topics.some((k) => k === key));
    assert.ok(
      row.daily.length === 8 &&
        row.daily.every((v) => v > 0 && Number.isFinite(v)),
    );
    assert.ok(["RDA", "AI"].includes(row.type));
    assert.ok(row.column > 0 && row.table >= 1 && row.unit.length > 0);
    assert.match(row.sha256, /^[a-f0-9]{64}$/);
    assert.equal(new URL(driUrl(row.source)).host, "www.canada.ca");
  }
  assert.deepEqual(daily("iron")?.daily, [8, 8, 8, 8, 18, 18, 8, 8]);
  assert.deepEqual(
    daily("magnesium")?.daily,
    [400, 420, 420, 420, 310, 320, 320, 320],
  );
  assert.equal(daily("b7")?.type, "AI");
  assert.equal(daily("copper")?.unit, "µg");
  assert.equal(symbol("copper"), "mg");
  assert.equal(symbol("a"), "µg RAE");
  assert.equal(symbol("b9"), "µg DFE");
  assert.equal(daily("sugar"), undefined);
  assert.equal(tracked("iodine"), false);
});
test("reference search matches aliases, foods and conditions", () => {
  assert.ok(search("cobalamin", "Vitamin").includes("b12"));
  assert.ok(search("scurvy", "Vitamin").includes("vitc"));
  assert.deepEqual(search("scurvy", "Mineral"), []);
  assert.ok(search("iodized", "").includes("iodine"));
});
test("cooked spinach and raw spinach have separate USDA portion values", () => {
  const raw = foodFor(168462),
    cooked = foodFor(168463);
  assert.equal(amount(raw, "vitc", grams(raw, "cup", 1)).toNumber(), 8.43);
  assert.equal(
    amount(cooked, "vitc", grams(cooked, "cup", 1)).toNumber(),
    17.64,
  );
  assert.equal(amount(cooked, "vitc", 100).toNumber(), 9.8);
});
test("M1 food IDs, measures, amounts and backup entries stay compatible", () => {
  const original = foods.slice(0, 12).map((f) => ({
    ...f,
    per100: Object.fromEntries(Object.entries(f.per100).slice(0, 6)),
  }));
  assert.equal(
    createHash("sha256").update(JSON.stringify(original)).digest("hex"),
    "06e298667955062ff26b1b9f45e346aa6fa8e80c7f838f4dedc7b204b0d85b36",
  );
  const p = planSchema.parse({
    version: 1,
    catalog: "sr-2018-v1",
    complete: [],
    entries: [
      {
        id: crypto.randomUUID(),
        food: 171688,
        day: "2026-12-21",
        meal: "Snack",
        unit: "medium apple",
        qty: 1,
      },
    ],
  });
  assert.equal(total(p.entries, "vitc").toNumber(), 8.372);
  assert.equal(total(p.entries, "energy").toNumber(), 94.64);
});
import { methods, ratesFor } from "../src/retention.ts";
test("greens estimates use matching USDA codes only", () => {
  assert.deepEqual(
    methods.map((m) => m[0]),
    [3001, 3004, 3005, 3006, 3015],
  );
  assert.equal(ratesFor("vitc")?.[2], 55);
  assert.equal(ratesFor("potassium")?.[3], 100);
  assert.equal(ratesFor("d"), undefined);
  for (const k of nutrients)
    for (const x of ratesFor(k) ?? []) assert.ok(x >= 0 && x <= 100);
});
