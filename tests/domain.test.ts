import { test } from "node:test";
import assert from "node:assert/strict";
import {
  foods,
  nutrients,
  grams,
  amount,
  empty,
  planSchema,
  report,
  week,
  type Entry,
} from "../src/domain.ts";
import { articles } from "../src/articles.ts";
import { adapter, memory } from "../src/store.ts";
const [apple, nut, spice] = foods;
test("catalog integrity and unique sources", () => {
  assert.equal(new Set(foods.map((f) => f.id)).size, 194);
  for (const f of foods) {
    assert.ok(f.description && f.units.length);
    for (const m of f.units)
      assert.ok(
        (m.pid > 0 || (f.id === 170554 && m.label === "tbsp")) &&
          m.grams > 0 &&
          m.count > 0,
      );
    for (const k of nutrients) {
      assert.ok(articles[k].url.startsWith("https://"));
      if (f.per100[k] !== undefined)
        assert.ok(Number.isFinite(f.per100[k]) && f.per100[k] >= 0);
    }
  }
});
test("everyday portions preserve their denominators", () => {
  assert.equal(grams(apple, "medium apple", 0.5).toNumber(), 91);
  assert.equal(grams(nut, "walnut half", 14).toNumber(), 28.35);
  assert.equal(grams(nut, "whole kernel", 7).toNumber(), 28.35);
  assert.equal(grams(spice, "tsp", 0.25).toNumber(), 0.65);
  assert.ok(grams(spice, "tsp", 3).eq(grams(spice, "tbsp", 1)));
  assert.equal(amount(apple, "vitc", 91).toNumber(), 4.186);
});
const e: Entry = {
  id: crypto.randomUUID(),
  food: apple.id,
  day: "2026-12-31",
  qty: 1,
  meal: "Lunch",
  unit: "medium apple",
};
test("complete days only for averages, all days for totals across year boundary", () => {
  const days = week(e.day);
  assert.equal(days[6], "2027-01-03");
  const p = {
    ...empty,
    entries: [e, { ...e, day: days[6], qty: 2, id: crypto.randomUUID() }],
  };
  assert.equal(report(p, days, "vitc").average, null);
  const r = report({ ...p, complete: [e.day] }, days, "vitc");
  assert.equal(r.sum.toNumber(), 25.116);
  assert.equal(r.average?.toNumber(), 8.372);
});
test("reject incompatible or corrupt backups", () => {
  for (const x of [
    { qty: 0 },
    { unit: "cup" },
    { food: 555 },
    { day: "2026-02-30" },
  ])
    assert.throws(() =>
      planSchema.parse({ ...empty, entries: [{ ...e, ...x }] }),
    );
  assert.throws(() => planSchema.parse({ ...empty, entries: [e, e] }));
  assert.throws(() => planSchema.parse({ ...empty, version: 3 }));
});
test("store round trip, conflicts and clear", async () => {
  const m = memory();
  const saved = await m.commit(null, { ...empty, entries: [e] });
  await assert.rejects(m.commit(null, empty));
  assert.deepEqual(await m.load(), saved);
  await m.clear(saved.revision);
  assert.equal(await m.load(), null);
});
test("storage exceptions are surfaced", async () => {
  const store = adapter(() => ({
    getItem: () => null,
    setItem() {
      throw Error("quota");
    },
    removeItem() {},
  }));
  await assert.rejects(store.commit(null, empty), /quota/);
});
