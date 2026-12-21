import { useState, type FormEvent } from "react";
import {
  Apple,
  Bean,
  Beef,
  Carrot,
  ChevronRight,
  Coffee,
  Egg,
  Funnel,
  Milk,
  Nut,
  Plus,
  Scale,
  Shell,
  Sprout,
  Wheat,
  NotebookPen,
} from "lucide-react";
import { articles, symbol } from "./articles.ts";
import {
  categories,
  foodGroup,
  grams,
  amount,
  fmt,
  portion,
  labelSchema,
  localDate,
  measures,
  nutrients,
  searchFoods,
  type Key,
  type Food,
  type Label,
} from "./domain.ts";

const icons: Record<string, typeof Apple> = {
  Fruit: Apple,
  Vegetables: Carrot,
  "Nuts & seeds": Nut,
  "Pulses & soy": Bean,
  "Grains & breads": Wheat,
  "Meat & seafood": Beef,
  Drinks: Coffee,
  "Dairy & eggs": Egg,
  "My foods": NotebookPen,
  "Oils & fats": Milk,
  "Spices & pantry": Sprout,
};
export function Library({
  group, setGroup, chosen, choose,
  list,
  query,
  pick,
  create,
  compare,
}: {
  list: Food[];
  query: string;
  pick: (f: Food) => void;
  create: () => void;
  compare: (pair: Food[]) => void;
  group: string;
  setGroup: (g: string) => void;
  chosen: number[];
  choose: (ids: number[]) => void;
}) {
  const selected = chosen
    .map((id) => list.find((f) => f.id === id))
    .filter((f): f is Food => !!f);
  const rows = searchFoods(list, query, group);
  return (
    <>
      <div className="libbar">
        <label>
          <Funnel size={17} />
          <select
            aria-label="Food group"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="">All foods</option>
            {["My foods", ...categories].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <button className="primary" onClick={create}>
          <Plus />
          New food
        </button>
      </div>
      <div className="comparebar">
        <span>
          {selected.length
            ? selected.map((f) => f.name).join(" + ")
            : "Select two foods using the scale icons."}
        </span>
        {selected.length > 0 && (
          <button onClick={() => choose([])}>Clear</button>
        )}
        <button
          disabled={selected.length !== 2}
          onClick={() => compare(selected)}
        >
          <Scale />
          Compare ({selected.length}/2)
        </button>
      </div>
      <p className="hint">
        {rows.length} results · Edible weight estimates. USDA records may differ
        from local varieties, brands and homemade portions.
      </p>
      <div className="foodgrid">
        {rows.map((f) => {
          const g = foodGroup(f);
          const Icon = icons[g] ?? Shell;
          const label = f.units[0].label;
          const weight = grams(f, label, 1);
          const active = selected.includes(f);
          return (
            <div className="foodcard" key={f.id}>
              <button className="openfood" onClick={() => pick(f)}>
                <span className={"badge tint" + (categories.indexOf(g) % 5)}>
                  <Icon />
                </span>
                <span>
                  <small>
                    {g}
                    {f.label?.brand ? " · " + f.label.brand : ""}
                  </small>
                  <strong>{f.name}</strong>
                  <small>
                    {portion(label, 1)} · {fmt(weight)} g
                  </small>
                  {f.per100.energy !== undefined && (
                    <small>{fmt(amount(f, "energy", weight))} kcal</small>
                  )}
                </span>
              </button>
              <button
                className="scale"
                aria-label={"Compare " + f.name}
                aria-pressed={active}
                disabled={!active && selected.length >= 2}
                onClick={() =>
                  choose([
                    ...selected.filter((x) => x !== f).map((x) => x.id),
                    ...(active ? [] : [f.id]),
                  ])
                }
              >
                <Scale />
              </button>
            </div>
          );
        })}
      </div>
      {!rows.length && (
        <p>
          No matches. Try another spelling, change the group or add a food from
          its label.
        </p>
      )}
    </>
  );
}

export function Compare({
  pair,
  pick,
}: {
  pair: Food[];
  pick: (f: Food, unit: string, qty: string) => void;
}) {
  const [units, setUnits] = useState(pair.map((f) => f.units[0].label));
  const [qty, setQty] = useState(["1", "1"]);
  const [equal, setEqual] = useState(false);
  const weights = pair.map((f, i) =>
    equal
      ? 100
      : Number(qty[i]) > 0 && Number(qty[i]) <= 1e7
        ? grams(f, units[i], qty[i])
        : null,
  );
  return (
    <>
      <h1 id="title">Compare foods</h1>
      <div className="tabs">
        {["My portions", "Per 100 g"].map((t, i) => (
          <button
            key={t}
            aria-pressed={equal === !!i}
            onClick={() => setEqual(!!i)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="pair comparepair">
        {pair.map((f, i) => (
          <div key={f.id}>
            <strong>{f.name}</strong>
            {!equal && (
              <>
                <input
                  type="number"
                  min="0"
                  max="10000000"
                  step="any"
                  aria-label={f.name + " quantity"}
                  value={qty[i]}
                  onChange={(e) =>
                    setQty(qty.map((v, j) => (j === i ? e.target.value : v)))
                  }
                />
                <select
                  aria-label={f.name + " portion"}
                  value={units[i]}
                  onChange={(e) =>
                    setUnits(
                      units.map((v, j) => (j === i ? e.target.value : v)),
                    )
                  }
                >
                  {measures(f).map((m) => (
                    <option key={m.label}>{m.label}</option>
                  ))}
                </select>
              </>
            )}
            <small>
              {weights[i] ? fmt(weights[i]!) + " g" : "Enter a positive amount"}
            </small>
            <button
              className="link"
              disabled={!weights[i]}
              onClick={() =>
                pick(f, equal ? "g" : units[i], equal ? "100" : qty[i])
              }
            >
              Open food <ChevronRight />
            </button>
          </div>
        ))}
      </div>
      <p>
        Each column uses the portion above. A dash means there is no recorded
        value or valid amount.
      </p>
      <table className="comparison">
        <thead>
          <tr>
            <th>Nutrient</th>
            {pair.map((f) => (
              <th key={f.id}>{f.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {nutrients.map((k) => (
            <tr key={k}>
              <td>
                {articles[k].name} ({symbol(k)})
              </td>
              {pair.map((f, i) => (
                <td key={f.id}>
                  {weights[i] && f.per100[k] !== undefined
                    ? fmt(amount(f, k, weights[i]!))
                    : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function PersonalFood({
  current,
  submit,
  error,
}: {
  current?: Label;
  submit: (v: Label) => void;
  error: string;
}) {
  const [basis, setBasis] = useState(current?.basis ?? "serving");
  const [issue, warn] = useState("");
  const basic: Key[] = [
    "energy",
    "protein",
    "carbs",
    "fat",
    "fiber",
    "sugar",
    "sodium",
  ];
  function field(k: Key) {
    return (
      <label key={k}>
        {articles[k].name} ({symbol(k)})
        <input
          aria-label={articles[k].name + " (" + symbol(k) + ")"}
          name={k}
          type="number"
          min="0"
          max="1000000000"
          step="any"
          placeholder="Unknown"
          defaultValue={current?.values[k]}
        />
      </label>
    );
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(
      nutrients
        .filter((k) => form.get(k) !== "")
        .map((k) => [k, Number(form.get(k))]),
    );
    const parsed = labelSchema.safeParse({
      name: form.get("name"),
      unit: form.get("unit"),
      brand: form.get("brand"),
      date: form.get("date"),
      source: form.get("source"),
      basis,
      grams: Number(form.get("grams")),
      values,
      id: -1,
      archived: false,
    });
    if (!parsed.success) {
      warn(
        "Enter a name, a serving name such as slice or packet, its weight, and at least one nutrient.",
      );
      return;
    }
    submit(parsed.data);
  }
  return (
    <form onSubmit={save} className="personal">
      <h1 id="title">{current ? "Edit food" : "New food"}</h1>
      <p>
        Copy the label in the units shown. Leave unlisted values blank. Enter 0
        only for a reported zero.
      </p>
      <label>
        Food name
        <input
          name="name"
          maxLength={80}
          required
          placeholder="e.g. Whole grain crackers"
          defaultValue={current?.name}
        />
      </label>
      <div className="pair">
        <label>
          Brand (optional)
          <input name="brand" maxLength={80} defaultValue={current?.brand} />
        </label>
        <label>
          Label date
          <input
            name="date"
            required
            type="date"
            defaultValue={current?.date ?? localDate()}
          />
        </label>
        <label>
          One serving
          <input
            name="unit"
            maxLength={80}
            placeholder="slice, cup, packet…"
            required
            defaultValue={current?.unit}
          />
        </label>
        <label>
          Serving weight (g)
          <input
            name="grams"
            min=".001"
            max="100000"
            step="any"
            type="number"
            required
            defaultValue={current?.grams}
          />
        </label>
      </div>
      <label>
        Source (optional)
        <input
          name="source"
          maxLength={500}
          placeholder="Packaging or reference"
          defaultValue={current?.source}
        />
      </label>
      <label>
        Amounts on label
        <select
          value={basis}
          onChange={(e) => setBasis(e.target.value as Label["basis"])}
        >
          <option value="serving">Per serving</option>
          <option value="100g">Per 100 g</option>
        </select>
      </label>
      <h3>{basis === "serving" ? "Per serving" : "Per 100 g"}</h3>
      <div className="pair">{basic.map(field)}</div>
      <details>
        <summary>More nutrients</summary>
        <div className="pair">
          {nutrients.filter((k) => !basic.includes(k)).map(field)}
        </div>
      </details>
      {current && (
        <p>
          Changes apply to future entries. Existing meals keep their original
          values.
        </p>
      )}
      {(issue || error) && <p role="alert">{issue || error}</p>}
      <button className="primary" type="submit">
        Save food
      </button>
    </form>
  );
}
