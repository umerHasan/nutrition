import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Search,
  Database,
  Apple,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  Check,
  Beef,
  Wheat,
  Droplet,
  Citrus as Orange,
  Droplets,
  Atom,
  Sun,
  Minus,
  Scale,
} from "lucide-react";
import { Guide, Coverage, Filter } from "./Atlas.tsx";
import {
  articles,
  symbol,
  search,
  topics,
  tracked,
  type Topic,
} from "./articles.ts";
import { Citrus } from "./Citrus.tsx";
import { browserStore as store } from "./store.ts";
import {
  foods,
  nutrients,
  keys,
  grams,
  amount,
  measures,
  localDate,
  week,
  shift,
  empty,
  planSchema,
  foodFor,
  fmt,
  portion,
  weight,
  report,
  displayTotal,
  subtotal,
  fromLabel,
  updateLabel,
  searchFoods,
  sameSizeFamily,
  type Label,
  occasions,
  type Plan,
  type Food,
  type Key,
  type Entry,
} from "./domain.ts";
import "./style.css";
import "./library.css";
import { Library, Compare, PersonalFood } from "./FoodLibrary.tsx";
const icons = {
  protein: Beef,
  carbs: Wheat,
  fat: Droplet,
  vitc: Orange,
  iron: Droplets,
  magnesium: Atom,
};
function Icon({ k }: { k: Topic }) {
  const I = icons[k as keyof typeof icons];
  if (!I)
    return (
      <span className={"badge group" + articles[k].group.split(" ")[0]}>
        {k.length <= 3 ? k.toUpperCase() : articles[k].name.slice(0, 2)}
      </span>
    );
  return (
    <span className={"badge " + k}>
      <I size={26} />
    </span>
  );
}
function pretty(
  d: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) {
  return new Date(d + "T12:00:00").toLocaleDateString("en-GB", options);
}
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="inside">
        <button className="round close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function FoodRows({
  list,
  pick,
  k,
}: {
  list: Food[];
  pick: (food: Food) => void;
  k?: Key;
}) {
  const value = (f: Food) => amount(f, k!, grams(f, f.units[0].label, 1));
  const rows = k
    ? list
        .filter((f) => f.per100[k] !== undefined && value(f).gt(0))
        .sort((a, b) => value(b).cmp(value(a)))
    : list;
  return (
    <div className="rows">
      {!rows.length && <p>No foods found. Try “apple” or “dal”.</p>}
      {rows.map((f) => {
        const label = f.units[0].label;
        return (
          <button className="row" key={f.id} onClick={() => pick(f)}>
            <span>
              <strong>
                {f.name}
                {f.label ? " · personal" : ""}
              </strong>
              <small>
                {portion(label, 1)} · ≈{fmt(grams(f, label, 1))} g
              </small>
            </span>
            {k && (
              <b>
                {fmt(value(f))} {symbol(k)}
              </b>
            )}
            <Plus size={18} />
          </button>
        );
      })}
    </div>
  );
}
function SearchBox({
  q,
  set,
  placeholder,
}: {
  q: string;
  set: (q: string) => void;
  placeholder: string;
}) {
  return (
    <label className="search">
      <Search size={19} />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Editor({
  initial,
  manage,
  archive,
  focus,
  f,
  day,
  entry,
  save,
  remove,
  back,
  error,
}: {
  initial?: { qty: string; unit: string };
  manage: () => void;
  archive: () => void;
  focus?: Key;
  f: Food;
  day: string;
  entry?: Entry;
  save: (e: Entry) => void;
  remove: () => void;
  back?: () => void;
  error: string;
}) {
  const [qty, setQty] = useState(String(entry?.qty ?? initial?.qty ?? 1));
  const [unit, setUnit] = useState(
    entry?.unit ?? initial?.unit ?? f.units[0].label,
  );
  const [date, setDate] = useState(entry?.day ?? day);
  const [meal, setMeal] = useState<Entry["meal"]>(entry?.meal ?? "Breakfast");
  const valid = Number(qty) > 0 && Number(qty) <= 1e7;
  const g = grams(f, unit, valid ? qty : 0);
  const order = focus
    ? [focus, ...nutrients.filter((k) => k !== focus)]
    : nutrients;
  const [more, setMore] = useState(false);
  const [basis, setBasis] = useState(false);
  return (
    <>
      {back && (
        <button className="link" onClick={back}>
          <ChevronLeft />
          Back
        </button>
      )}
      <h2 id="title">{f.name}</h2>
      <p>{f.description}</p>
      {f.label && !entry && (
        <div className="inline-actions">
          <button onClick={manage}>Edit food</button>
          <button onClick={archive}>Archive food</button>
        </div>
      )}
      {f.aliases.includes("proxy") && (
        <p>USDA proxy. Local varieties and brands can differ.</p>
      )}
      {nutrients.some((k) => f.per100[k] === undefined) && (
        <small>
          Unreported values show as — and make those totals incomplete.
        </small>
      )}
      <div className="pair">
        <label>
          Quantity
          <div className="step">
            <button
              aria-label="Decrease quantity"
              onClick={() => setQty(String(Math.max(0.25, Number(qty) - 1)))}
            >
              <Minus />
            </button>
            <input
              type="number"
              step="any"
              min="0"
              aria-label="Quantity"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <button
              aria-label="Increase quantity"
              onClick={() => setQty(String(Number(qty) + 1))}
            >
              <Plus />
            </button>
          </div>
        </label>
        <label>
          Measure
          <select
            aria-label="Measure"
            value={unit}
            onChange={(e) => {
              const label = e.target.value;
              const resizing = sameSizeFamily(label, unit);
              if (valid && !resizing)
                setQty(
                  g
                    .div(grams(f, label, 1))
                    .toSignificantDigits(15)
                    .toString(),
                );
              setUnit(label);
            }}
          >
            {measures(f).map((m) => (
              <option key={m.label}>{m.label}</option>
            ))}
          </select>
        </label>
      </div>
      <p aria-live="polite">
        {valid
          ? "≈ " + fmt(g) + " g edible weight"
          : "Enter a positive quantity up to 10 million."}{" "}
        · Changing size keeps the count. Unit conversions keep the weight.
      </p>
      <div className="pair">
        <label>
          Day
          <input
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Meal
          <select
            value={meal}
            onChange={(e) => setMeal(e.target.value as Entry["meal"])}
          >
            {occasions.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="between">
        <h3>{basis ? "Per 100 g" : "In this portion"}</h3>
        <button className="link" onClick={() => setBasis(!basis)}>
          <Scale size={16} />
          {basis ? "Show portion" : "Per 100 g"}
        </button>
      </div>
      <div className="values">
        {(more ? order : order.slice(0, 7)).map((k) => (
          <div key={k}>
            {articles[k].name}
            <b>
              {f.per100[k] === undefined || (!valid && !basis)
                ? "—"
                : fmt(amount(f, k, basis ? 100 : g)) + " " + symbol(k)}
            </b>
          </div>
        ))}
      </div>
      <button
        className="link"
        onClick={() => setMore(!more)}
        aria-expanded={more}
      >
        {more ? "Show less" : "All " + nutrients.length + " measures"}
      </button>
      <details>
        <summary>Source & calculation</summary>
        {f.label ? (
          <>
            <p>
              Personal label · {f.label.date} ·{" "}
              {f.label.basis === "serving" ? "per serving" : "per 100 g"}
            </p>
            <p>{f.label.source || "No source provided"}</p>
            <p>
              One {f.label.unit} weighs {f.label.grams} g. Values scale with
              edible weight.
            </p>
          </>
        ) : (
          <>
            <p>
              USDA FoodData Central · SR Legacy, April 2018. Estimated edible
              grams × nutrient per 100 g ÷ 100. Values rounded for display.
              Actual portions vary.
            </p>
            {[170556, 170562].includes(f.id) && (
              <small>
                Tablespoons are estimated as 1/16 of the USDA cup weight.
              </small>
            )}
            {f.units.map((m) => (
              <small key={m.label}>
                {m.pid === 0 ? (
                  <a
                    href="https://nutritionsource.hsph.harvard.edu/food-features/chia-seeds/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Harvard Nutrition Source ↗
                  </a>
                ) : (
                  "#" + m.pid
                )}{" "}
                · {portion(m.label, m.count)} ≈ {m.grams} g
              </small>
            ))}
            <p>
              {nutrients
                .map((k) => articles[k].name + " #" + keys[k])
                .join(" · ")}
            </p>
            <a
              href={
                "https://fdc.nal.usda.gov/food-details/" + f.id + "/nutrients"
              }
              target="_blank"
              rel="noreferrer"
            >
              USDA record {f.id} ↗
            </a>
          </>
        )}
      </details>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {entry && (
          <button aria-label="Remove entry" className="round" onClick={remove}>
            <Trash2 />
          </button>
        )}
        <button
          className="primary"
          disabled={!valid || !date}
          onClick={() =>
            save({
              food: f.id,
              day: date,
              meal,
              qty: Number(qty),
              unit,
              id: entry?.id ?? crypto.randomUUID(),
            })
          }
        >
          {entry ? "Save changes" : "Add to week"}
          <Check />
        </button>
      </div>
    </>
  );
}
function Missing({ plan, days }: { plan: Plan; days: string[] }) {
  const rows = nutrients
    .map((k) => ({ k, missing: report(plan, days, k).missing }))
    .filter((r) => r.missing.length);
  if (!rows.length) return null;
  return (
    <details>
      <summary>Incomplete data · {rows.length} measures</summary>
      <p>
        * marks a known subtotal. A dash means no recorded amount or no usable
        average. Averages are withheld if a complete day lacks this nutrient.
      </p>
      {rows.map((r) => (
        <p key={r.k}>
          <b>{articles[r.k].name}</b> · {r.missing.join(", ")}
        </p>
      ))}
    </details>
  );
}
function App() {
  const [snapshot, setSnapshot] =
    useState<Awaited<ReturnType<typeof store.load>>>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState<"Explore" | "My week">("Explore");
  const [day, setDay] = useState(localDate());
  const [tab, setTab] = useState("Nutrients");
  const [q, setQ] = useState("");
  const [picker, setPicker] = useState(false);
  const [query, setQuery] = useState("");
  const [article, read] = useState<Topic>();
  const [group, setGroup] = useState("");
  const [reportGroup, setReportGroup] = useState("");
  const [custom, customize] = useState<Label | null | undefined>();
  const [initial, setInitial] = useState<{ unit: string; qty: string }>();
  const [compare, setCompare] = useState<Food[]>();
  const [food, pick] = useState<Food>();
  const [entry, edit] = useState<Entry>();
  const [backup, setBackup] = useState(false);
  const [preview, setPreview] = useState<Plan>();
  const [message, setMessage] = useState("");
  const plan = snapshot?.plan ?? empty;
  const available = [
    ...plan.labels.filter((l) => !l.archived).map(fromLabel),
    ...foods,
  ];
  const findFood = (q: string) => searchFoods(available, q);
  useEffect(() => {
    store
      .load()
      .then((s) => {
        setSnapshot(s);
        setReady(true);
      })
      .catch(() =>
        setError(
          "Cannot read local data. Saving disabled to protect your plan. Check browser storage and reload.",
        ),
      );
  }, []);
  function close() {
    customize(undefined);
    setCompare(undefined);
    setInitial(undefined);
    pick(undefined);
    read(undefined);
    edit(undefined);
    setPicker(false);
    setBackup(false);
    setPreview(undefined);
    setQuery("");
  }
  async function save(next: Plan, date?: string) {
    if (!ready) return;
    try {
      const result = await store.commit(snapshot?.revision ?? null, next);
      setSnapshot(result);
      setError("");
      close();
      if (date) {
        setDay(date);
        setPage("My week");
      }
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.message.startsWith("Another tab")
          ? e.message
          : "Could not save. Check the entry and browser storage. Your previous data is unchanged.",
      );
    }
  }
  const days = week(day);
  const selected = plan.entries
    .filter((e) => e.day === day)
    .sort((a, b) => occasions.indexOf(a.meal) - occasions.indexOf(b.meal));
  const complete = plan.complete.includes(day);
  const ks = search(q, group);
  const matches = findFood(q);
  function show(k: Topic) {
    read(k);
  }
  return (
    <>
      <header>
        <nav>
          <button
            className="brand"
            onClick={() => {
              setPage("Explore");
              setQ("");
              setTab("Nutrients");
              setGroup("");
            }}
          >
            <img src="./leaf.svg" width="38" alt="" />
            Nourish
          </button>
          {(["Explore", "My week"] as const).map((p, i) => (
            <button
              key={p}
              aria-pressed={page === p}
              onClick={() => setPage(p)}
            >
              {i ? <CalendarDays /> : <BookOpen />}
              {p}
            </button>
          ))}
          <button
            className="data"
            aria-label="My data"
            onClick={() => {
              setBackup(true);
              setMessage("");
            }}
          >
            <Database />
            <span>My data</span>
          </button>
        </nav>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        {page === "Explore" ? (
          <>
            <section className="hero">
              <div className="copy">
                <div className="eyebrow">
                  <Sun size={17} />
                  Nutrient spotlight
                </div>
                <h1>Vitamin C</h1>
                <p>
                  How an orange can help you absorb more iron from your next
                  bowl of lentils.
                </p>
                <button className="primary" onClick={() => show("vitc")}>
                  Explore vitamin C <ArrowRight />
                </button>
              </div>
              <Citrus />
            </section>
            <section>
              <div className="between intro">
                <h2>Explore nutrition</h2>
                <SearchBox
                  q={q}
                  set={setQ}
                  placeholder="Search nutrients or foods"
                />
              </div>
              <div className="tabs">
                {["Nutrients", "Foods"].map((t, i) => (
                  <button
                    key={t}
                    aria-pressed={tab === t}
                    onClick={() => {
                      setTab(t);
                      setGroup("");
                      setQ("");
                    }}
                  >
                    {i ? <Apple /> : <Atom />}
                    {t}
                    <small>{i ? available.length : topics.length}</small>
                  </button>
                ))}
                {tab === "Nutrients" && <Filter value={group} set={setGroup} />}
              </div>
              {tab === "Nutrients" && <Coverage show={show} />}
              {tab === "Nutrients" && (
                <div className="cards">
                  {ks.map((k) => (
                    <button key={k} className="card" onClick={() => show(k)}>
                      <Icon k={k} />
                      <span>
                        <small>
                          {articles[k].group}
                          {!tracked(k) ? " · Guide" : ""}
                        </small>
                        <strong>{articles[k].name}</strong>
                        <span>{articles[k].tag}</span>
                      </span>
                      <ArrowUpRight size={19} />
                    </button>
                  ))}
                </div>
              )}
              {tab === "Foods" ? (
                <Library
                  list={available}
                  query={q}
                  pick={pick}
                  compare={setCompare}
                  create={() => customize(null)}
                />
              ) : (
                q &&
                matches.length > 0 && <FoodRows list={matches} pick={pick} />
              )}
              {q && !ks.length && !matches.length && tab === "Nutrients" && (
                <p>
                  No results in this group. Try All groups or search for “iron”.
                </p>
              )}
            </section>
          </>
        ) : (
          <>
            <div className="between">
              <h2>My week</h2>
              <button className="primary" onClick={() => setPicker(true)}>
                <Plus />
                Add food
              </button>
            </div>
            <div className="between">
              <button
                className="round"
                aria-label="Previous week"
                onClick={() => setDay(shift(day, -7))}
              >
                <ChevronLeft />
              </button>
              <div className="dates">
                {pretty(days[0])} – {pretty(days[6])}, {days[6].slice(0, 4)}{" "}
                <button onClick={() => setDay(localDate())}>Today</button>
              </div>
              <button
                className="round"
                aria-label="Next week"
                onClick={() => setDay(shift(day, 7))}
              >
                <ChevronRight />
              </button>
            </div>
            <div className="week">
              {days.map((d) => (
                <button
                  key={d}
                  aria-pressed={d === day}
                  onClick={() => setDay(d)}
                >
                  <small>{pretty(d, { weekday: "short" })}</small>
                  <strong>{+d.slice(-2)}</strong>
                  <small>
                    {plan.complete.includes(d)
                      ? "✓"
                      : plan.entries.some((e) => e.day === d)
                        ? "•••"
                        : "–"}
                  </small>
                </button>
              ))}
            </div>
            <div className="split">
              <section>
                <h3>{pretty(day, { weekday: "long" })}’s plan</h3>
                <div className="rows">
                  {selected.map((e) => (
                    <button
                      className="row"
                      key={e.id}
                      onClick={() => {
                        edit(e);
                        pick(foodFor(e.food, plan.labels));
                      }}
                    >
                      <span>
                        <small>{e.meal}</small>
                        <strong>{foodFor(e.food, plan.labels).name}</strong>
                        <small>
                          {portion(e.unit, e.qty)} ·{" "}
                          {fmt(weight(e, plan.labels))} g
                        </small>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                {!selected.length && (
                  <p>No meals planned. Add a food to see its nutrients.</p>
                )}
                <label className="complete">
                  <input
                    type="checkbox"
                    checked={complete}
                    onChange={() => {
                      if (
                        !complete &&
                        !selected.length &&
                        !confirm("Confirm a complete day with zero intake?")
                      )
                        return;
                      save({
                        ...plan,
                        complete: complete
                          ? plan.complete.filter((d) => d !== day)
                          : [...plan.complete, day],
                      });
                    }}
                  />
                  Mark day complete
                </label>
              </section>
              <section>
                <h3>Estimated intake</h3>
                <Filter value={reportGroup} set={setReportGroup} />
                {plan.entries.some(
                  (e) =>
                    days.includes(e.day) &&
                    nutrients.some(
                      (k) =>
                        foodFor(e.food, plan.labels).per100[k] === undefined,
                    ),
                ) && (
                  <p>
                    * Partial total · — unavailable. See incomplete data below.
                  </p>
                )}
                <table>
                  <thead>
                    <tr>
                      <th>Nutrient</th>
                      <th>{pretty(day)}</th>
                      <th>Week</th>
                      <th>Avg/day</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nutrients
                      .filter(
                        (k) =>
                          !reportGroup || articles[k].group === reportGroup,
                      )
                      .map((k) => {
                        const r = report(plan, days, k);
                        return (
                          <tr key={k}>
                            <td>
                              <button onClick={() => show(k)}>
                                {articles[k].name} ({symbol(k)})
                              </button>
                            </td>
                            <td>
                              {selected.length || complete
                                ? displayTotal(
                                    subtotal(selected, k, plan.labels),
                                  )
                                : "—"}
                            </td>
                            <td>{displayTotal(r)}</td>
                            <td>{r.average ? fmt(r.average) : "—"}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
                <p>
                  Week totals include all planned portions. Averages use
                  complete days only (
                  {days.filter((d) => plan.complete.includes(d)).length}/7). Tap
                  a meal for the source and calculation.
                </p>
                <Missing plan={plan} days={days} />
              </section>
            </div>
          </>
        )}
        <footer>
          USDA SR Legacy · Educational estimates only. Nutrient guides await
          independent review.
        </footer>
      </main>
      {(food ||
        article ||
        picker ||
        backup ||
        custom !== undefined ||
        compare) && (
        <Modal
          key={custom !== undefined ? "form" : (food?.id ?? "panel")}
          close={close}
        >
          {custom !== undefined ? (
            <PersonalFood
              error={error}
              current={custom ?? undefined}
              submit={(v) => {
                const next = updateLabel(plan, v, custom?.id);
                save(next).then((ok) => {
                  if (ok) {
                    setTab("Foods");
                    setQ("");
                    pick(fromLabel(next.labels[0]));
                  }
                });
              }}
            />
          ) : food ? (
            <Editor
              focus={article && tracked(article) ? article : undefined}
              initial={initial}
              f={food}
              manage={() => customize(food.label)}
              archive={() => {
                if (
                  confirm(
                    "Archive this food? Existing meals will keep their values.",
                  )
                )
                  save({
                    ...plan,
                    labels: plan.labels.map((l) =>
                      l.id === food.id ? { ...l, archived: true } : l,
                    ),
                  });
              }}
              entry={entry}
              day={day}
              back={
                article || picker || compare ? () => pick(undefined) : undefined
              }
              error={error}
              remove={() => {
                if (confirm("Remove this entry?"))
                  save({
                    ...plan,
                    entries: plan.entries.filter((e) => e.id !== entry?.id),
                    complete: plan.complete.filter((d) => d !== entry?.day),
                  });
              }}
              save={(e) =>
                save(
                  {
                    ...plan,
                    entries: [
                      ...plan.entries.filter((old) => old.id !== e.id),
                      e,
                    ],
                    complete: plan.complete.filter(
                      (d) => d !== e.day && d !== entry?.day,
                    ),
                  },
                  e.day,
                )
              }
            />
          ) : compare ? (
            <Compare
              pair={compare}
              pick={(f, unit, qty) => {
                setInitial({ unit, qty });
                pick(f);
              }}
            />
          ) : article ? (
            <>
              <Icon k={article} />
              <Guide id={article} />
              {tracked(article) &&
                available.some((f) => (f.per100[article] ?? 0) > 0) && (
                  <FoodRows list={available} pick={pick} k={article} />
                )}
            </>
          ) : picker ? (
            <>
              <h2 id="title">Add food</h2>
              <SearchBox q={query} set={setQuery} placeholder="Search foods" />
              <FoodRows list={findFood(query)} pick={pick} />
            </>
          ) : (
            <>
              <h2 id="title">My data</h2>
              <p>
                Saved only in this browser on this device. Anyone with access to
                this browser profile can read it. Clearing site data deletes
                your plan.
              </p>
              <button
                className="primary"
                disabled={!ready}
                onClick={() => {
                  const el = document.createElement("a");
                  el.href = URL.createObjectURL(
                    new Blob([JSON.stringify(plan)], {
                      type: "application/json",
                    }),
                  );
                  el.download = "nourish-" + localDate() + ".json";
                  el.click();
                  setTimeout(() => URL.revokeObjectURL(el.href), 10000);
                }}
              >
                <Download />
                Export backup
              </button>
              <h3>Restore a backup</h3>
              <input
                aria-label="Backup file"
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  setPreview(undefined);
                  setMessage("");
                  if (!file) return;
                  try {
                    if (file.size > 10000000) throw Error();
                    setPreview(planSchema.parse(JSON.parse(await file.text())));
                  } catch {
                    setMessage(
                      "Invalid or incompatible backup. No changes made.",
                    );
                  }
                }}
              />
              {preview && (
                <>
                  <p>
                    Replace your current {plan.entries.length} entries with{" "}
                    {preview.entries.length} entries and{" "}
                    {preview.complete.length} complete days? This also replaces
                    your personal foods with{" "}
                    {preview.labels.filter((l) => !l.archived).length} active
                    foods in the backup.
                  </p>
                  <button
                    className="primary"
                    disabled={!ready}
                    onClick={() =>
                      save(preview, preview.entries[0]?.day ?? day)
                    }
                  >
                    <Upload />
                    Replace plan
                  </button>
                </>
              )}
              <p role="status">{message}</p>
              {error && <p role="alert">{error}</p>}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
