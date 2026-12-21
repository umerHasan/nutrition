import { useState } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  History,
  Repeat2,
  Undo2,
  Redo2,
} from "lucide-react";
import { articles, symbol } from "./articles.ts";
import {
  displayTotal,
  fmt,
  foodFor,
  nutrients,
  portion,
  report,
  shift,
  subtotal,
  week,
  weight,
  type Key,
  type Entry,
  type Plan,
} from "./domain.ts";
import {
  contributions,
  copyItems,
  copyPlan,
  daily,
  peak,
  repeat,
  repeatDates,
  toggleSkip,
  view,
  type CopyScope,
  type Mode,
} from "./planner.ts";
import "./week.css";

type Save = (plan: Plan, day?: string) => Promise<boolean | undefined>;
const short = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const modes: Mode[] = ["Planned", "Eaten"];

function CopyPanel({
  plan,
  day,
  save,
}: {
  plan: Plan;
  day: string;
  save: Save;
}) {
  const meals = [
    ...new Set(
      plan.entries
        .filter((e) => e.day === day)
        .map((e) => e.occasion ?? e.meal),
    ),
  ];
  const [scope, setScope] = useState<CopyScope>("Day");
  const [to, setTo] = useState(shift(day, 1));
  const [meal, selectMeal] = useState(meals[0] ?? "");
  const items = to ? copyItems(plan, day, to, scope, meal) : [];
  return (
    <div className="weekpanel">
      <h3>Copy planned meals</h3>
      <div className="choice">
        {(["Meal", "Day", "Week"] as const).map((s) => (
          <button
            key={s}
            aria-pressed={scope === s}
            onClick={() => {
              setScope(s);
              setTo(shift(day, s === "Week" ? 7 : 1));
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="inlinefields">
        {scope === "Meal" && (
          <label>
            Meal
            <select value={meal} onChange={(e) => selectMeal(e.target.value)}>
              {meals.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          {scope === "Week" ? "To week containing" : "Copy to date"}
          <input
            type="date"
            value={to}
            min="1900-01-01"
            max="9999-12-24"
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </div>
      <p>
        {items.length} new portions
        {to && scope === "Week" ? " for the week of " + short(week(to)[0]) : ""}
        . Matching portions already there are kept once. Eaten records stay
        unchanged.
      </p>
      <button
        className="primary"
        disabled={!items.length}
        onClick={() =>
          save(
            copyPlan(plan, items),
            scope === "Week" ? week(to)[week(day).indexOf(day)] : to,
          )
        }
      >
        Apply copy
      </button>
    </div>
  );
}
export function WeekTools({
  plan,
  day,
  save,
  mode,
  setMode,
  go,
  undo,
  redo,
}: {
  plan: Plan;
  day: string;
  save: Save;
  mode: Mode;
  setMode: (mode: Mode) => void;
  go: (day: string) => void;
  undo?: () => void;
  redo?: () => void;
}) {
  const [panel, open] = useState("");
  const toggle = (s: string) => open(panel === s ? "" : s);
  const dates = [
    ...new Set(
      [...plan.entries, ...plan.eaten]
        .map((e) => e.day)
        .concat(plan.complete, plan.eatenComplete),
    ),
  ];
  const weeks = [...new Set(dates.map((d) => week(d)[0]))].sort().reverse();
  return (
    <>
      <div className="weektools">
        <div className="choice">
          {modes.map((m) => (
            <button
              key={m}
              aria-pressed={m === mode}
              onClick={() => {
                setMode(m);
                open("");
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="tools">
          {mode === "Planned" && (
            <button
              onClick={() => toggle("copy")}
              aria-expanded={panel === "copy"}
            >
              <Copy />
              Copy
            </button>
          )}
          <button
            onClick={() => toggle("history")}
            aria-expanded={panel === "history"}
          >
            <History />
            History
          </button>
          <button
            aria-label="Undo"
            disabled={!undo}
            title="Undo last change"
            onClick={undo}
          >
            <Undo2 />
          </button>
          <button
            aria-label="Redo"
            disabled={!redo}
            title="Redo last change"
            onClick={redo}
          >
            <Redo2 />
          </button>
        </div>
      </div>
      {panel === "copy" && mode === "Planned" && (
        <CopyPanel day={day} plan={plan} save={save} />
      )}
      {panel === "history" && (
        <div className="weekpanel">
          <h3>Week history</h3>
          <label>
            Jump to date{" "}
            <input
              type="date"
              aria-label="Jump to date"
              min="1900-01-01"
              max="9999-12-24"
              value={day}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  go(e.target.value);
              }}
            />
          </label>
          <p>
            Weeks stay in your saved plan. Undo and redo cover the last 20
            changes in this session.
          </p>
          {weeks.length === 0 && <p>No weeks saved yet.</p>}
          <div className="historylist">
            {weeks.map((start) => {
              const range = week(start);
              return (
                <button
                  key={start}
                  onClick={() => {
                    go(start);
                    open("");
                  }}
                >
                  <CalendarDays />
                  <span>
                    {short(start)} – {short(range[6])} {range[6].slice(0, 4)}
                    <small>
                      {plan.entries.filter((e) => range.includes(e.day)).length}{" "}
                      planned ·{" "}
                      {plan.eaten.filter((e) => range.includes(e.day)).length}{" "}
                      eaten
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
function RepeatPanel({
  plan,
  item,
  save,
}: {
  plan: Plan;
  item: Entry;
  save: Save;
}) {
  const index = week(item.day).indexOf(item.day);
  const [days, set] = useState([index]);
  const [weeks, duration] = useState(2);
  const dates = repeatDates(item.day, days, weeks).filter(
    (day) =>
      !item.series ||
      !plan.entries.some((e) => e.series === item.series && e.day === day),
  );
  return (
    <div className="repeatbox">
      <strong>Repeat after {short(item.day)}</strong>
      <div className="pills">
        {weekdays.map((w, i) => (
          <button
            aria-label={w}
            key={w}
            aria-pressed={days.includes(i)}
            onClick={() =>
              set(days.includes(i) ? days.filter((n) => n !== i) : [...days, i])
            }
          >
            {w[0]}
          </button>
        ))}
      </div>
      <label>
        Duration
        <select value={weeks} onChange={(e) => duration(+e.target.value)}>
          {[1, 2, 3, 4, 6, 8, 12].map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "This week only" : n + " weeks including this one"}
            </option>
          ))}
        </select>
      </label>
      <p>
        {dates.length
          ? "Add " +
            dates.length +
            " portions from " +
            short(dates[0]) +
            " to " +
            short(dates.at(-1)!) +
            "."
          : "Choose later weekdays or extend the duration."}
      </p>
      <button
        className="primary"
        disabled={!dates.length}
        onClick={() => save(repeat(plan, item, dates))}
      >
        Save repeats
      </button>
    </div>
  );
}
export function Meals({
  plan,
  mode,
  selected,
  save,
  edit,
  log,
  swap,
}: {
  plan: Plan;
  mode: Mode;
  selected: Entry[];
  save: Save;
  edit: (e: Entry) => void;
  log: (e: Entry) => void;
  swap: (e: Entry) => void;
}) {
  const [repeating, set] = useState("");
  return (
    <div className="rows">
      {selected.map((e) => {
        const f = foodFor(e.food, plan.labels);
        const actual = plan.eaten.find((a) => a.planId === e.id);
        const skipped = plan.skipped.includes(e.id);
        return (
          <div className="mealblock" key={e.id}>
            <button className="row" onClick={() => edit(e)}>
              <span>
                <small>
                  {e.occasion ?? e.meal}
                  {e.series ? " · Repeats" : ""}
                  {skipped ? " · Skipped" : ""}
                  {e.planId ? " · From plan" : ""}
                </small>
                <strong>{f.name}</strong>
                <small>
                  {portion(e.unit, e.qty)} · {fmt(weight(e, plan.labels))} g
                </small>
              </span>
              <ChevronRight />
            </button>
            <div className="mealops">
              {mode === "Planned" && (
                <>
                  <button onClick={() => log(actual ?? e)}>
                    <Check />
                    {actual ? "Edit eaten" : "Log eaten"}
                  </button>
                  {!actual && (
                    <button onClick={() => save(toggleSkip(plan, e.id))}>
                      {skipped ? "Unskip" : "Skip"}
                    </button>
                  )}
                  <button
                    aria-expanded={repeating === e.id}
                    onClick={() => set(repeating === e.id ? "" : e.id)}
                  >
                    <Repeat2 />
                    Repeat
                  </button>
                </>
              )}
              <button onClick={() => swap(e)}>
                <ArrowLeftRight />
                Swap
              </button>
            </div>
            {actual && (
              <small>
                Eaten · {foodFor(actual.food, plan.labels).name} ·{" "}
                {portion(actual.unit, actual.qty)} · {short(actual.day)}
              </small>
            )}
            {repeating === e.id && (
              <RepeatPanel plan={plan} item={e} save={save} />
            )}
          </div>
        );
      })}
    </div>
  );
}
export function SwapPreview({
  plan,
  old,
  draft,
}: {
  plan: Plan;
  old: Entry;
  draft: Entry;
}) {
  const [all, more] = useState(false);
  const keys: Key[] = all
    ? nutrients
    : ["energy", "protein", "carbs", "fat", "fiber", "sodium"];
  return (
    <div className="swapbox">
      <h3>Swap preview</h3>
      <p>
        Replacing {portion(old.unit, old.qty)} of{" "}
        {foodFor(old.food, plan.labels).name}. Change the new portion above to
        compare.
      </p>
      <table>
        <thead>
          <tr>
            <th>Nutrient</th>
            <th>Before</th>
            <th>After</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => {
            const a = subtotal([old], k, plan.labels),
              b = subtotal([draft], k, plan.labels);
            const delta = b.sum.sub(a.sum);
            return (
              <tr key={k}>
                <td>
                  {articles[k].name} ({symbol(k)})
                </td>
                <td>{displayTotal(a)}</td>
                <td>{displayTotal(b)}</td>
                <td>
                  {a.known && b.known
                    ? (delta.isPositive() && !delta.isZero() ? "+" : "") +
                      fmt(delta)
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button className="link" onClick={() => more(!all)}>
        {all ? "Show fewer changes" : "Show all changes"}
      </button>
    </div>
  );
}
export function Insights({
  k, select,
  plan,
  day,
  mode,
  go,
}: {
  plan: Plan;
  day: string;
  mode: Mode;
  go: (date: string) => void;
  k: Key;
  select: (key: Key) => void;
}) {
  const range = week(day);
  const planned = range.map((d) => daily(plan, d, k));
  const consumed = view(plan, "Eaten");
  const eaten = range.map((d) => daily(consumed, d, k));
  const selected = mode === "Planned" ? planned : eaten;
  const top = peak(selected);
  const max = Math.max(1e-12, ...[...planned, ...eaten].map((d) => d.n ?? 0));
  const units = symbol(k);
  const sources = contributions(view(plan, mode), day, k);
  const bar = (x: ReturnType<typeof daily>, m: Mode) => (
    <span
      className={
        "bar " +
        m +
        (x.partial ? " uncertain" : "") +
        (x.n === 0 ? " recorded-zero" : "")
      }
      style={{
        height:
          x.n === null
            ? "0"
            : x.n === 0
              ? "2px"
              : Math.max(2, (x.n * 100) / max) + "%",
      }}
    />
  );
  return (
    <section className="insights">
      <div className="charttitle">
        <h3>Week at a glance</h3>
        <select
          aria-label="Chart nutrient"
          value={k}
          onChange={(e) => select(e.target.value as Key)}
        >
          {nutrients.map((n) => (
            <option key={n} value={n}>
              {articles[n].name} ({symbol(n)})
            </option>
          ))}
        </select>
      </div>
      <div className="legend">
        {modes.map((m) => {
          const r = report(view(plan, m), range, k);
          return (
            <span key={m}>
              <i className={m} />
              {m}{" "}
              <b>
                {displayTotal(r)} {units}
              </b>
            </span>
          );
        })}
      </div>
      <div
        className="barchart"
        role="group"
        aria-label={articles[k].name + " by day"}
      >
        {range.map((d, i) => {
          const label =
            short(d) +
            ", planned " +
            planned[i].value +
            ", eaten " +
            eaten[i].value +
            " " +
            units;
          return (
            <button
              key={d}
              onClick={() => go(d)}
              aria-pressed={day === d}
              aria-label={label}
              title={label}
            >
              <span className="bars">
                {bar(planned[i], "Planned")}
                {bar(eaten[i], "Eaten")}
              </span>
              <small>{weekdays[i]}</small>
              <b>{selected[i].value}</b>
            </button>
          );
        })}
      </div>
      <small>
        {top
          ? "Highest " +
            mode.toLowerCase() +
            " amount shown · " +
            short(top.day) +
            " · " +
            top.value +
            " " +
            units
          : "No " + mode.toLowerCase() + " values yet."}{" "}
        {selected.some((d) => d.partial) &&
          "Incomplete records can change this comparison."}
      </small>
      <div className="daycompare">
        <strong>
          {short(day)} · {articles[k].name}
        </strong>
        <span>
          Planned {planned[range.indexOf(day)].value} · Eaten{" "}
          {eaten[range.indexOf(day)].value} {units}
        </span>
      </div>
      {sources.length > 0 && (
        <details>
          <summary>
            {mode} contributions · {sources.length}
          </summary>
          {sources.map((s) => (
            <div className="contrib" key={s.id}>
              <span>
                {s.name}
                <small>{s.meal}</small>
              </span>
              <b>
                {s.value} {units}
              </b>
            </div>
          ))}
        </details>
      )}
      <small>
        Choose a day to inspect it. * Partial amount · — no value. Skips stay in
        the original plan.
      </small>
      <small>
        {range.filter((d) => plan.complete.includes(d)).length}/7 planned days
        complete · {range.filter((d) => plan.eatenComplete.includes(d)).length}
        /7 eaten days complete
      </small>
    </section>
  );
}
