import { test } from "node:test";
import assert from "node:assert/strict";
import {
  empty,
  report,
  displayTotal,
  week,
  planSchema,
  type Entry,
} from "../src/domain.ts";
import {
  put,
  repeat,
  repeatDates,
  copyItems,
  copyPlan,
  view,
  removeItem,
  toggleComplete,
  toggleSkip,
  peak,
  contributions,
  daily,
} from "../src/planner.ts";

const date = "2026-12-28";
const apple: Entry = {
  day: date,
  qty: 1,
  unit: "medium apple",
  food: 171688,
  meal: "Breakfast",
  id: crypto.randomUUID(),
};
const p = put(empty, "Planned", apple);
const actual: Entry = {
  ...apple,
  qty: 0.5,
  id: crypto.randomUUID(),
  planId: apple.id,
};
const dates = week(date);
test("link and revise actual portions without mutating plans or duplicating logs", () => {
  const complete = toggleComplete(p, "Planned", date);
  const logged = put(complete, "Eaten", actual);
  const revised = put(toggleComplete(logged, "Eaten", date), "Eaten", {
    ...actual,
    id: crypto.randomUUID(),
    qty: 2,
  });
  assert.deepEqual(revised.complete, [date]);
  assert.equal(revised.eaten.length, 1);
  assert.deepEqual(revised.eatenComplete, []);
  assert.equal(report(revised, dates, "energy").sum.toNumber(), 94.64);
  assert.equal(
    report(view(revised, "Eaten"), dates, "energy").sum.toNumber(),
    189.28,
  );
  assert.equal(revised.eaten[0].id, actual.id);
  assert.doesNotThrow(() => planSchema.parse(revised));
});
test("skip preserves original plan, logging removes skip and deletion preserves intake", () => {
  const skip = toggleSkip(p, apple.id);
  assert.deepEqual(skip.skipped, [apple.id]);
  const logged = put(skip, "Eaten", actual);
  assert.equal(logged.skipped.length, 0);
  const deleted = removeItem(logged, "Planned", apple);
  assert.equal(deleted.eaten[0].planId, undefined);
  assert.equal(deleted.eaten[0].qty, 0.5);
  assert.equal(deleted.entries.length, 0);
});
test("weekly repeats cross years and preserve original with single or future changes", () => {
  const future = repeatDates(date, [0, 2], 2);
  assert.deepEqual(future, ["2026-12-30", "2027-01-04", "2027-01-06"]);
  const next = repeat(p, apple, [...future, ...future]);
  assert.equal(next.entries.length, 4);
  assert.equal(repeat(next, next.entries[0], future).entries.length, 4);
  const one = put(next, "Planned", { ...next.entries[1], qty: 2 });
  assert.deepEqual(
    one.entries.map((e) => e.qty),
    [1, 2, 1, 1],
  );
  const many = put(next, "Planned", { ...next.entries[1], qty: 3 }, true);
  assert.deepEqual(
    many.entries.map((e) => e.qty),
    [1, 3, 3, 3],
  );
  const moved = put(
    many,
    "Planned",
    { ...many.entries[1], day: dates[1] },
    true,
  );
  assert.equal(moved.entries[1].series, undefined);
  assert.equal(
    removeItem(many, "Planned", many.entries[1], true).entries.length,
    1,
  );
});
test("meal, day and week copy preserve multiplicity and never copy eaten records", () => {
  const all = put(
    put(put(p, "Planned", { ...apple, id: crypto.randomUUID() }), "Planned", {
      ...apple,
      id: crypto.randomUUID(),
      meal: "Snack",
      day: dates[2],
    }),
    "Eaten",
    actual,
  );
  for (const scope of ["Day", "Meal", "Week"] as const) {
    const args = [date, "2027-01-04", scope, "Breakfast"] as const;
    const items = copyItems(all, ...args);
    assert.equal(items.length, scope === "Week" ? 3 : 2);
    const copied = copyPlan(all, items);
    assert.equal(copyItems(copied, ...args).length, 0);
    assert.equal(copied.eaten.length, 1);
    assert.equal(copied.entries.length, 3 + items.length);
    planSchema.parse(copied);
  }
});
test("chart differentiates blank, zero, partial and peak", () => {
  const roti: Entry = {
    ...apple,
    id: crypto.randomUUID(),
    food: 171844,
    unit: "chapati",
  };
  const next = put(put(p, "Planned", roti), "Planned", {
    ...apple,
    day: dates[1],
    qty: 3,
    id: crypto.randomUUID(),
  });
  const data = dates.map((day) =>
    daily(toggleComplete(next, "Planned", dates[3]), day, "vitc"),
  );
  assert.equal(data[0].value, "8.37*");
  assert.equal(peak(data)?.day, dates[1]);
  assert.equal(data[2].n, null);
  assert.equal(data[3].n, 0);
  assert.deepEqual(
    contributions(next, date, "vitc").map((s) => s.value),
    ["8.37", "—"],
  );
});
test("v2 import remains planned only and v3 rejects duplicate or orphan confirmations", () => {
  const legacy = planSchema.parse({
    version: 2,
    catalog: p.catalog,
    complete: [date],
    entries: [apple],
    labels: [],
  });
  assert.equal(legacy.eaten.length, 0);
  assert.equal(legacy.complete.length, 1);
  assert.throws(() =>
    planSchema.parse({
      ...p,
      eaten: [actual, { ...actual, id: crypto.randomUUID() }],
    }),
  );
  assert.throws(() =>
    planSchema.parse({ ...p, eaten: [actual], skipped: [apple.id] }),
  );
  assert.throws(() => planSchema.parse({ ...empty, eaten: [actual] }));
});

test("confirmed zero and unknown week have different totals", () => {
  const blank = report(empty, dates, "iron");
  const zero = report(toggleComplete(empty, "Planned", date), dates, "iron");
  assert.equal(displayTotal(blank), "—");
  assert.equal(displayTotal(zero), "0");
  assert.equal(zero.average?.toNumber(), 0);
});
