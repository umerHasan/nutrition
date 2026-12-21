import {Shelf,Monograph,ProductPage,SupplementReport} from "./Supplements.tsx";
import { Insights, Meals, WeekTools, SwapPreview } from "./Week.tsx";
import {
  view,
  toggleComplete,
  put,
  removeItem,
  futureOf,
  type Mode,
} from "./planner.ts";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useLayoutEffect } from "react";
import { Builder, RecipeInfo } from "./Recipes.tsx";
import { dishes } from "./domain.ts";
import { retention } from "./articles.ts";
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
type Context = {
  edit?: string; log?: string; swap?: string; mode?: Mode; focus?: Key;
  initial?: { unit: string; qty: string };
};
function currentRoute() {
  return { path: location.hash.slice(2) || "nutrients",
    context: (history.state?.context ?? {}) as Context };
}
function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  function go(path: string, context: Context = {}, replace = false) {
    history.replaceState({...history.state, y: window.scrollY}, "");
    const state = {context, inside: !replace || history.state?.inside, y:0};
    history[replace ? "replaceState" : "pushState"](state, "", "#/" + path);
    setRoute(currentRoute());
  }
  useEffect(() => {
    history.scrollRestoration = "manual";
    const sync = () => setRoute(currentRoute());
    function follow(e: MouseEvent) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element && e.target.closest('a[href^="#/"]');
      if (link) { e.preventDefault(); go(link.getAttribute("href")!.slice(2)); }
    }
    document.addEventListener("click", follow);
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      document.removeEventListener("click", follow);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  useLayoutEffect(()=>{
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      document.title = heading.textContent + " · Nourish";
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    } else document.title = "Nourish";
    window.scrollTo(0, history.state?.y ?? 0);
  }, [route]);
  return {...route,go};
}
function jump(id:string) {
  const section = document.getElementById(id);
  if (section instanceof HTMLDetailsElement) section.open = true;
  section?.scrollIntoView({block:"start"});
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
  plan,
  mode,
  logging,
  swap,
  initial,
  manage,
  archive,
  focus,
  f,
  day,
  entry,
  save,
  remove,

  error,
}: {
  initial?: { qty: string; unit: string };
  plan: Plan;
  mode: Mode;
  logging?: Entry;
  swap?: Entry;
  manage: () => void;
  archive: () => void;
  focus?: Key;
  f: Food;
  day: string;
  entry?: Entry;
  save: (e: Entry, mode: Mode, future: boolean) => void;
  remove: (future: boolean) => void;

  error: string;
}) {
  const [target, setTarget] = useState<Mode>(logging ? "Eaten" : mode);
  const [future, setFuture] = useState(false);
  const [occasion, setOccasion] = useState(
    entry?.occasion ?? logging?.occasion ?? swap?.occasion ?? "",
  );
  const [qty, setQty] = useState(
    String(entry?.qty ?? logging?.qty ?? initial?.qty ?? 1),
  );
  const [unit, setUnit] = useState(
    entry?.unit ?? logging?.unit ?? initial?.unit ?? f.units[0].label,
  );
  const [date, setDate] = useState(
    entry?.day ?? logging?.day ?? swap?.day ?? day,
  );
  const [meal, setMeal] = useState<Entry["meal"]>(
    entry?.meal ?? logging?.meal ?? swap?.meal ?? "Breakfast",
  );
  const valid = Number(qty) > 0 && Number(qty) <= 1e7;
  const g = grams(f, unit, valid ? qty : 0);
  const order = focus
    ? [focus, ...nutrients.filter((k) => k !== focus)]
    : nutrients;
  const [more, setMore] = useState(false);
  const [basis, setBasis] = useState(false);
  const original = entry ?? swap;
  const series =
    original?.series &&
    date === original.day &&
    futureOf(plan, original).length > 1;
  const draft: Entry = {
    id: original?.id ?? "",
    food: f.id,
    day: date,
    meal,
    qty: Number(qty),
    unit,
    occasion: meal === "Other" ? occasion.trim() || undefined : undefined,
    planId: logging?.id ?? original?.planId,
  };

  return (
    <>
      <h1 id="title">{f.name}</h1>
      <p>{f.description}</p>
      <div className="indexlinks">
        <button onClick={()=>jump("portion")}>Portion</button>
        <button onClick={()=>jump("nutrition")}>Nutrition</button>
        <button onClick={()=>jump("source")}>Sources</button>
      </div>
      {f.recipe && <RecipeInfo food={f} labels={plan.labels}/>}
      <h3 id="portion">Your portion</h3>
      {logging && (
        <p>Log the amount you ate. The planned portion stays unchanged.</p>
      )}
      {!original && !logging && (
        <div className="choice">
          {(["Planned", "Eaten"] as const).map((m) => (
            <button
              key={m}
              aria-pressed={target === m}
              onClick={() => setTarget(m)}
            >
              {m}
            </button>
          ))}
        </div>
      )}
      {f.label && !f.label.archived && !entry && !logging && !swap && (
        <div className="inline-actions">
          {!f.recipe && <button onClick={manage}>Edit food</button>}
          <button onClick={archive}>{f.recipe ? "Archive dish" : "Archive food"}</button>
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
      {meal === "Other" && (
        <label className="occasion">
          Occasion
          <input
            maxLength={60}
            placeholder="e.g. Afternoon tea"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
          />
        </label>
      )}
      {series && (
        <label className="occasion">
          Apply changes to
          <select
            value={future ? "future" : "one"}
            onChange={(e) => setFuture(e.target.value === "future")}
          >
            <option value="one">This occurrence only</option>
            <option value="future">This and following occurrences</option>
          </select>
        </label>
      )}
      {original?.series && date !== original.day && (
        <p>Moving this item separates it from future repeats.</p>
      )}
      {swap && valid && <SwapPreview plan={plan} old={swap} draft={draft} />}
      <div className="between" id="nutrition">
        <h3>{basis ? "Per 100 g" : "In this portion"}</h3>
        <button className="link" onClick={() => setBasis(!basis)}>
          <Scale size={16} />
          {basis ? "Show portion" : "Per 100 g"}
        </button>
      </div>
      <div className="values">
        {(more ? order : order.slice(0, 7)).map((k) => (
          <div key={k}>
            <a href={"#/nutrient/"+k}>{articles[k].name}</a>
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
      <details id="source">
        <summary>Source & calculation</summary>
        {f.recipe ? <p>Open each ingredient above for its source. Batch totals are divided by servings or scaled by finished weight. Missing values stay unknown. Only selected raw spinach methods adjust supported nutrients using <a href={retention}>USDA retention factors, release 6</a>. Other cooking losses and changes in water content are unadjusted.</p> : f.label ? (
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
          <button
            aria-label="Remove entry"
            className="round"
            onClick={() => remove(!!series && future)}
          >
            <Trash2 />
          </button>
        )}
        <button
          className="primary"
          disabled={!valid || !date}
          onClick={() =>
            save(
              { ...draft, id: original?.id ?? crypto.randomUUID() },
              target,
              !!series && future,
            )
          }
        >
          {swap
            ? "Apply swap"
            : entry
              ? "Save changes"
              : target === "Eaten"
                ? "Save eaten"
                : "Add to week"}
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
  const {path,context,go} = useRoute();
  const [kind,id,second] = path.split("/");
  const detail = !["week","nutrients","foods","dishes","supplements"].includes(kind);
  const page = kind==="week" || context.mode ? "My week" : "Explore";
  const [lastTab, setTab] = useState("Nutrients");
  const tab = kind==="supplements"?"Supplements":kind==="foods" ? "Foods" : kind==="dishes" ? "Dishes" : "Nutrients";
  useEffect(()=>{if(!detail && kind!=="week") setTab(tab)},[detail,kind,tab]);
  const [zero, askZero] = useState("");
  const [confirmation, confirmAction] = useState("");
  useEffect(()=>{confirmAction("");askZero("")},[path]);
  useEffect(()=>{
    if (confirmation) document.getElementById("confirm")?.focus();
  },[confirmation]);
  const [day, setDay] = useState(localDate());

  const [q, setQ] = useState("");
  const picker = kind === "picker";
  const [query, setQuery] = useState("");
  const article = kind === "nutrient" ? topics.find(k=>k===id) : undefined;
  const [group, setGroup] = useState("");
  const [chart, setChart] = useState<Key>("energy");
  const [foodGroup, filterFoods] = useState("");
  const [chosen, choose] = useState<number[]>([]);
  const [reportGroup, setReportGroup] = useState("");

  const [preview, setPreview] = useState<Plan>();
  const [message, setMessage] = useState("");
  const plan = snapshot?.plan ?? empty;
  const [mode, setMode] = useState<Mode>("Planned");
  const editingMode = context.mode;
  const entry = view(plan, editingMode ?? mode).entries.find(e=>e.id===context.edit);
  const logging = plan.entries.find(e=>e.id===context.log);
  const swap = view(plan,editingMode ?? mode).entries.find(e=>e.id===context.swap);
  type Checkpoint = { plan: Plan; day: string; mode: Mode };
  const [undos, setUndos] = useState<Checkpoint[]>([]);
  const [redos, setRedos] = useState<Checkpoint[]>([]);
  const active = view(plan, mode);

  const personal = plan.labels.map(fromLabel);
  const activeFoods = personal.filter(f=>!f.label?.archived);
  const available = [...activeFoods.filter(f=>!f.recipe), ...foods];
  const recipes = [...activeFoods.filter(f=>f.recipe), ...dishes];
  const record = (value:string) => [...personal,...foods,...dishes].find(f=>String(f.id)===value);
  const selectedRecord = record(id);
  const food = kind === (selectedRecord?.recipe ? "dish":"food") ? selectedRecord : undefined;
  const custom = kind === "label" ? id === "new" ? null : !selectedRecord?.recipe ? selectedRecord?.label : undefined : undefined;
  const other = record(second);
  const compare = kind==="compare" && selectedRecord && other ? [selectedRecord,other] : undefined;
  const findFood = (q: string) => searchFoods([...available,...recipes], q);
  function pick(f:Food, ctx:Context = picker ? context : article && tracked(article) ? {focus:article} : {}) {
    go((f.recipe?"dish/":"food/")+f.id,ctx);
  }
  function openPicker(old?:Entry) {
    setQuery("");
    go("picker",{swap:old?.id,mode});
  }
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
  const supplementPage=["product","revise","dose","guide"].includes(kind);
  function back() {
    if(history.state?.inside) history.back();
    else go(supplementPage?"supplements":kind==="recipe" || kind==="dish" ? "dishes" : kind==="food" || kind==="label" || kind==="compare" ? "foods" : picker ? "week" : "nutrients",{},true);
  }
  async function save(
    next: Plan,
    date?: string,
    target = mode,
    direction: "edit" | "undo" | "redo" = "edit",
  ) {
    if (!ready) return;
    try {
      const result = await store.commit(snapshot?.revision ?? null, next);
      const point = { plan, day, mode };
      if (direction === "undo") {
        setUndos(undos.slice(0, -1));
        setRedos([...redos, point]);
      } else {
        setUndos([...undos.slice(-19), point]);
        setRedos(direction === "redo" ? redos.slice(0, -1) : []);
      }
      setMode(target);
      setSnapshot(result);
      setError("");
      if (date) {
        setDay(date);
        if (kind!=="week") go("week",{},true);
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
  function travel(stack: Checkpoint[], dir: "undo" | "redo") {
    const last = stack.at(-1);
    if (last) save(last.plan, last.day, last.mode, dir);
  }
  const days = week(day);
  const selected = active.entries
    .filter((e) => e.day === day)
    .sort((a, b) => occasions.indexOf(a.meal) - occasions.indexOf(b.meal));
  const complete = active.complete.includes(day);
  const ks = search(q, group);
  const matches = searchFoods(available,q);
  function show(k: Topic) {
    go("nutrient/"+k);
  }
  return (
    <>
      <header>
        <nav>
          <button
            className="brand"
            onClick={() => {
              go("nutrients");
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
              onClick={() => go(p==="Explore" ? lastTab.toLowerCase() : "week")}
            >
              {i ? <CalendarDays /> : <BookOpen />}
              {p}
            </button>
          ))}
          <button
            className="data"
            aria-label="My data"
            onClick={() => {
              go("data"); setPreview(undefined);
              setMessage("");
            }}
          >
            <Database />
            <span>My data</span>
          </button>
        </nav>
      </header>
      {!detail && <main>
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
                  placeholder={tab==="Supplements"?"Search supplements":tab==="Dishes"?"Search dishes":"Search nutrients or foods"}
                />
              </div>
              <div className="tabs">
                {["Nutrients", "Foods","Dishes","Supplements"].map((t, i) => (
                  <button
                    key={t}
                    aria-pressed={tab === t}
                    onClick={() => {
                      go(t.toLowerCase());
                      setGroup("");
                      setQ("");
                    }}
                  >
                    {i ? <Apple /> : <Atom />}
                    {t}
                    <small>{i===3 ? null : i===2 ? recipes.length : i ? available.length : topics.length}</small>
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
              {tab==="Supplements"?<Shelf plan={plan} q={q}/>:tab==="Dishes" ? <>
                <div className="between"><h2>Recipe collection</h2><button className="primary" onClick={()=>go("recipe/new")}>New recipe</button></div>
                <p>Browse by dish, adjust a batch or plan a serving. Finished weights are estimates.</p>
                <FoodRows list={searchFoods(recipes,q)} pick={pick}/>
              </> : tab === "Foods" ? (
                <Library
                  group={foodGroup} setGroup={filterFoods} chosen={chosen} choose={choose}
                  list={available}
                  query={q}
                  pick={pick}
                  compare={pair=>go("compare/"+pair.map(f=>f.id).join("/"))}
                  create={() => go("label/new")}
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
              <h1 className="weekTitle">My week</h1>
              <button className="primary" onClick={() => openPicker()}>
                <Plus />
                Add food
              </button>
            </div>
            <WeekTools
              key={snapshot?.revision ?? "empty"}
              plan={plan}
              day={day}
              mode={mode}
              go={setDay}
              setMode={setMode}
              save={save}
              undo={undos.length ? () => travel(undos, "undo") : undefined}
              redo={redos.length ? () => travel(redos, "redo") : undefined}
            />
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
                    {active.complete.includes(d)
                      ? "✓"
                      : plan.doses?.some(x=>x.day===d&&x.mode===mode)||active.entries.some((e) => e.day === d)
                        ? "•••"
                        : "–"}
                  </small>
                </button>
              ))}
            </div>
            <SupplementReport day={day} mode={mode} plan={plan} save={save}/>
<div className="split planner">
              <section className="mealpanel">
                <h3>
                  {pretty(day, { weekday: "long" })} · {mode}
                </h3>
                <Meals
                  key={snapshot?.revision + day + mode}
                  mode={mode}
                  selected={selected}
                  plan={plan}
                  save={save}
                  edit={e=>pick(foodFor(e.food,plan.labels),{edit:e.id,mode})}
                  log={e=>pick(foodFor(e.food,plan.labels),e.planId?{edit:e.id,mode:"Eaten"}:{log:e.id,mode})}
                  swap={openPicker}
                />
                {!selected.length && (
                  <p>
                    {mode === "Planned"
                      ? "No meals planned. Add a food to start."
                      : "No food logged. Add food here or choose Log eaten on a planned meal."}
                  </p>
                )}
                <label className="complete">
                  <input
                    type="checkbox"
                    checked={complete}
                    onChange={() => {
                      if(!complete && !selected.length) return askZero(day+mode);
                      save(toggleComplete(plan, mode, day));
                    }}
                  />
                  Mark day complete
                </label>
                {zero===day+mode && !selected.length && <div className="batch">
                  Mark this day complete with zero food intake?
                  <button onClick={()=>{askZero("");save(toggleComplete(plan,mode,day))}}>Confirm zero intake</button>
                  <button onClick={()=>askZero("")}>Cancel</button>
                </div>}
              </section>
              <Insights k={chart} select={setChart} plan={plan} day={day} mode={mode} go={setDay} />
              <section className="estimates">
                <h3>{mode} food intake</h3>
                <Filter value={reportGroup} set={setReportGroup} />
                {active.entries.some(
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
                        const r = report(active, days, k);
                        return (
                          <tr key={k}>
                            <td>
                              <button onClick={() => show(k)}>
                                {articles[k].name} ({symbol(k)})
                              </button>
                            </td>
                            <td>
                              {complete && !selected.length
                                ? "0"
                                : selected.length || complete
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
                  Week totals include all {mode.toLowerCase()} portions.
                  Averages use complete days only (
                  {days.filter((d) => active.complete.includes(d)).length}/7).
                  Tap a meal for the source and calculation.
                </p>
                <Missing plan={active} days={days} />
              </section>
            </div>
          </>
        )}
        <footer>
          USDA SR Legacy · Educational estimates only. Nutrient guides await
          independent review.
        </footer>
      </main>}
      {detail && (
        <main className="inside reference" key={path}>
          <div className="trail">
            <button aria-label="Back" onClick={back}><ChevronLeft/> Back</button>
            <a href={supplementPage?"#/supplements":article?"#/nutrients":food?.recipe || kind==="recipe"?"#/dishes":picker?"#/week":"#/foods"}>
              {supplementPage?"Supplements":article?"Nutrient guide":food?.recipe || kind==="recipe"?"Dishes":picker?"My week":"Food library"}
            </a>
          </div>
          {!ready && !error ? <p>Loading…</p> : kind==="guide"?<Monograph id={id}/>:supplementPage?<>
 <ProductPage kind={kind} id={id} plan={plan} day={day} mode={mode} save={save} open={v=>{setQ("");go("product/"+v,{},true)}}/>
 {error&&<p role="alert">{error}</p>}</>:kind==="recipe" && (id==="new" || selectedRecord?.recipe) ? <>
            <Builder base={selectedRecord} pantry={available} labels={plan.labels} submit={v=>{
              const next = updateLabel(plan,v,selectedRecord?.label?.archived ? undefined : selectedRecord?.label?.id);
              save(next).then(ok=>{if(ok){setTab("Dishes");setQ("");go("dish/"+next.labels[0].id,{},true)}});
            }}/>
            {error && <p role="alert">{error}</p>}
          </> : custom !== undefined ? (
            <PersonalFood
              error={error}
              current={custom ?? undefined}
              submit={(v) => {
                const next = updateLabel(plan, v, custom?.id);
                save(next).then((ok) => {
                  if (ok) {
                    setTab("Foods");
                    setQ("");
                    go("food/"+next.labels[0].id,{},true);
                  }
                });
              }}
            />
          ) : food ? (
            <>
            <Editor
              plan={plan}
              mode={editingMode ?? (page === "Explore" ? "Planned" : mode)}
              logging={logging}
              swap={swap}
              focus={context.focus}
              initial={context.initial}
              f={food}
              manage={() => go("label/"+food.id)}
              archive={() => confirmAction("archive")}
              entry={entry}
              day={day}

              error={error}
              remove={future => confirmAction(future ? "series":"remove")}
              save={(e, target, future) =>
                save(put(plan, target, e, future), e.day, target)
              }
            />
            {confirmation && <section className="batch" tabIndex={-1} id="confirm">
              <p>{confirmation==="archive" ? "Archive this item? Existing meals keep their values." : confirmation==="series" ? "Remove this and all following occurrences?" : "Remove this entry?"}</p>
              <button onClick={()=>{
                if(confirmation==="archive") {
                  save({...plan,labels:plan.labels.map(l=>l.id===food.id?{...l,archived:true}:l)}).then(ok=>{if(ok) go(food.recipe?"dishes":"foods",{},true)});
                } else if(entry) save(removeItem(plan,editingMode ?? mode,entry,confirmation==="series"),day,editingMode ?? mode);
              }}>Confirm</button>
              <button onClick={()=>confirmAction("")}>Cancel</button>
            </section>}
            </>
          ) : compare ? (
            <Compare
              pair={compare}
              pick={(f, unit, qty) => {
                pick(f,{initial:{unit,qty}});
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
              <h1 id="title">
                {swap
                  ? "Swap " + foodFor(swap.food, plan.labels).name
                  : "Add food"}
              </h1>
              <SearchBox q={query} set={setQuery} placeholder="Search foods" />
              <FoodRows list={findFood(query)} pick={pick} />
            </>
          ) : kind==="data" ? (
            <>
              <h1 id="title">My data</h1>
              <p>
                {plan.entries.length} planned portions · {plan.eaten.length}{" "}
                eaten portions · {plan.labels.filter((l) => !l.archived).length}{" "}
                personal items · {plan.products?.length??0} product labels · {plan.doses?.length??0} doses
              </p>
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
                    Replace your current records with {preview.entries.length}{" "}
                    planned and {preview.eaten.length} eaten entries? This also
                    replaces your personal foods with{" "}
                    {preview.labels.filter((l) => !l.archived).length} active
                    foods in the backup.
                  </p>
                  <button
                    className="primary"
                    disabled={!ready}
                    onClick={() =>
                      save(
                        preview,
                        preview.entries[0]?.day ?? preview.eaten[0]?.day ?? preview.doses?.[0]?.day ?? day,
                        preview.entries.length ? "Planned" : preview.eaten.length?"Eaten":preview.doses?.[0]?.mode??"Planned",
                      )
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
          ) : <><h1>Page unavailable</h1><p>Check the link. Personal items are only available in the browser where they were saved or restored.</p></>}
        </main>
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
