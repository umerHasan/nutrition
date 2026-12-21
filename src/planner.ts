import {
  foodFor,
  shift,
  week,
  subtotal,
  displayTotal,
  fmt,
  type Plan,
  type Entry,
  type Key,
} from "./domain.ts";

export type Mode = "Planned" | "Eaten";
export function view(p: Plan, mode: Mode): Plan {
  return mode === "Planned"
    ? p
    : { ...p, entries: p.eaten, complete: p.eatenComplete };
}
export function toggleComplete(p: Plan, mode: Mode, day: string) {
  const key = mode === "Eaten" ? "eatenComplete" : "complete";
  const dates = p[key];
  return {
    ...p,
    [key]: dates.includes(day)
      ? dates.filter((d) => d !== day)
      : [...dates, day],
  };
}
export function toggleSkip(p: Plan, id: string) {
  if (p.eaten.some((e) => e.planId === id)) return p;
  return {
    ...p,
    skipped: p.skipped.includes(id)
      ? p.skipped.filter((x) => x !== id)
      : [...p.skipped, id],
  };
}
export function futureOf(p: Plan, e: Entry) {
  return p.entries.filter(
    (row) =>
      row.id === e.id ||
      (e.series && e.series === row.series && row.day > e.day),
  );
}
export function put(p: Plan, mode: Mode, item: Entry, future = false): Plan {
  const before = view(p, mode).entries.find((e) => e.id === item.id);
  const touched = new Set([item.day, before?.day]);
  if (mode === "Eaten") {
    const link = before?.planId ?? item.planId;
    // A planned entry can have only one actual portion, even on re-confirmation.
    const existing = link ? p.eaten.find((e) => e.planId === link) : before;
    if (existing) touched.add(existing.day);
    const actual = {
      ...item,
      series: undefined,
      planId: link,
      id: existing?.id ?? item.id,
    };
    return {
      ...p,
      eaten: [...p.eaten.filter((e) => e.id !== actual.id), actual],
      eatenComplete: p.eatenComplete.filter((d) => !touched.has(d)),
      skipped: p.skipped.filter((id) => id !== link),
    };
  }
  let entries = p.entries;
  if (!before) entries = [...entries, item];
  else {
    const series = before.series;
    const moved = before.day !== item.day;
    entries = entries.map((e) => {
      if (e.id === before.id)
        return { ...item, series: moved ? undefined : series };
      if (
        !future ||
        moved ||
        !series ||
        series !== e.series ||
        e.day <= before.day
      )
        return e;
      touched.add(e.day);
      return { ...item, series, id: e.id, day: e.day };
    });
  }
  return { ...p, entries, complete: p.complete.filter((d) => !touched.has(d)) };
}
export function removeItem(
  p: Plan,
  mode: Mode,
  item: Entry,
  future = false,
): Plan {
  if (mode === "Eaten")
    return {
      ...p,
      eaten: p.eaten.filter((e) => e.id !== item.id),
      eatenComplete: p.eatenComplete.filter((d) => d !== item.day),
    };
  const removed = future ? futureOf(p, item) : [item];
  const ids = new Set(removed.map((e) => e.id));
  const touched = new Set(removed.map((e) => e.day));
  return {
    ...p,
    entries: p.entries.filter((e) => !ids.has(e.id)),
    complete: p.complete.filter((d) => !touched.has(d)),
    skipped: p.skipped.filter((id) => !ids.has(id)),
    eaten: p.eaten.map((e) =>
      e.planId && ids.has(e.planId) ? { ...e, planId: undefined } : e,
    ),
  };
}
export function repeatDates(start: string, weekdays: number[], weeks: number) {
  // Monday is index 0. The original occurrence is already present.
  const monday = week(start)[0];
  return Array.from({ length: 7 * weeks }, (_, i) => shift(monday, i)).filter(
    (d, i) => d > start && weekdays.includes(i % 7),
  );
}
function append(p: Plan, items: Entry[]) {
  const days = new Set(items.map((e) => e.day));
  return {
    ...p,
    entries: [...p.entries, ...items],
    complete: p.complete.filter((d) => !days.has(d)),
  };
}
export function repeat(p: Plan, item: Entry, dates: string[]) {
  const series = item.series ?? crypto.randomUUID();
  const taken = new Set(
    p.entries.filter((e) => e.series === series).map((e) => e.day),
  );
  const added = [...new Set(dates)]
    .filter((d) => d > item.day && !taken.has(d))
    .map((day) => ({ ...item, series, day, id: crypto.randomUUID() }));
  if (!added.length) return p;
  return append(
    {
      ...p,
      entries: p.entries.map((e) =>
        e.id === item.id ? { ...item, series } : e,
      ),
    },
    added,
  );
}
export type CopyScope = "Meal" | "Day" | "Week";
export function copyItems(
  p: Plan,
  day: string,
  to: string,
  scope: CopyScope,
  meal: string,
) {
  const from = scope === "Week" ? week(day) : [day];
  const target = scope === "Week" ? week(to) : [to];
  if (from[0] === target[0]) return [];
  // Match existing portions one-to-one so retrying a copy is idempotent.
  const key = (e: Entry) =>
    JSON.stringify([e.day, e.meal, e.occasion, e.food, e.unit, e.qty]);
  const counts = new Map<string, number>();
  for (const e of p.entries) counts.set(key(e), (counts.get(key(e)) ?? 0) + 1);
  const out: Entry[] = [];
  for (const e of p.entries) {
    const i = from.indexOf(e.day);
    if (i < 0 || (scope === "Meal" && (e.occasion ?? e.meal) !== meal))
      continue;
    const next = { ...e, series: undefined, day: target[i] };
    const n = counts.get(key(next)) ?? 0;
    if (n) counts.set(key(next), n - 1);
    else out.push(next);
  }
  return out;
}
export function copyPlan(p: Plan, items: Entry[]) {
  return append(
    p,
    items.map((e) => ({ ...e, id: crypto.randomUUID() })),
  );
}
export function daily(p: Plan, day: string, k: Key) {
  const entries = p.entries.filter((e) => e.day === day);
  const complete = p.complete.includes(day);
  const result = subtotal(entries, k, p.labels);
  const zero = complete && !entries.length;
  const value = zero ? "0" : displayTotal(result);
  return {
    day,
    complete,
    entries,
    value,
    partial: !!result.missing.length,
    n: result.known || zero ? result.sum.toNumber() : null,
  };
}
export function peak(days: ReturnType<typeof daily>[]) {
  return days.reduce<ReturnType<typeof daily> | undefined>(
    (best, d) => (d.n !== null && (!best || d.n > best.n!) ? d : best),
    undefined,
  );
}
export function contributions(p: Plan, day: string, k: Key) {
  return p.entries
    .filter((e) => e.day === day)
    .map((e) => {
      const s = subtotal([e], k, p.labels);
      return {
        id: e.id,
        name: foodFor(e.food, p.labels).name,
        meal: e.occasion ?? e.meal,
        value: s.known ? fmt(s.sum) : "—",
        n: s.known ? s.sum.toNumber() : -1,
      };
    })
    .sort((a, b) => b.n - a.n);
}
