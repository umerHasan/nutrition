import { useState } from "react";
import { articles, symbol } from "./articles.ts";
import { fmt, shift, subtotal, week, type Plan } from "./domain.ts";
import {
  above,
  actives,
  limits,
  productSchema,
  record,
  revise,
  supplements,
  type Product,
  type Dose,
  type Active,
} from "./products.ts";

const guides = [
  [
    "MVMS",
    "Multivitamins",
    "People use these to fill gaps in a limited diet. Formulas vary, so compare the actual label with your other products.",
    "Vitamin K can interfere with warfarin. Check with your prescriber before changing intake.",
    "",
  ],
  [
    "Magnesium",
    "Magnesium",
    "Magnesium supports nerve and muscle function. Read the elemental magnesium line. The mass of magnesium glycinate includes more than magnesium.",
    "Large supplemental amounts can cause diarrhea. Magnesium can reduce absorption of some antibiotics. The US adult upper limit is 350 mg a day from supplements and medicines combined.",
    "magnesium",
  ],
  [
    "VitaminD",
    "Vitamin D",
    "Vitamin D helps absorb calcium. Supplements can help meet needs when intake is limited. D2 and D3 labels may show IU. Divide IU by 40 for micrograms of vitamin D.",
    "Excess can raise blood calcium. Discuss thiazide diuretics with a clinician. The US adult upper limit is 100 µg a day from all intake sources.",
    "d",
  ],
  [
    "Iron",
    "Iron",
    "Iron helps carry oxygen. Iron deficiency can lead to anemia. Fatigue alone cannot establish a need for iron. Enter the elemental amount.",
    "Iron can reduce absorption of levothyroxine. Keep iron away from children. The US adult upper limit is 45 mg a day across all intake sources.",
    "iron",
  ],
  [
    "VitaminB12",
    "Vitamin B12",
    "People avoiding animal foods may rely on fortified foods or supplements for B12. It supports blood cells and nerves.",
    "Metformin can reduce B12 absorption. Discuss testing with a clinician if concerned.",
    "b12",
  ],
] as const;
const source = (id: string) =>
  "https://ods.od.nih.gov/factsheets/" + id + "-Consumer/";
type Common = {
  plan: Plan;
  day: string;
  mode: Dose["mode"];
  save: (
    p: Plan,
    day?: string,
    mode?: Dose["mode"],
  ) => Promise<boolean | undefined>;
};
export function Shelf({ plan, q }: { plan: Plan; q: string }) {
  const matches = (s: string) =>
    s.toLowerCase().includes(q.trim().toLowerCase());
  const products = (plan.products ?? []).filter(
    (p) =>
      !p.archived &&
      matches(
        [
          p.name,
          p.brand,
          ...p.components.map((c) => articles[c.key].name),
        ].join(" "),
      ),
  );
  return (
    <>
      <div className="between">
        <h2>My supplements</h2>
        <a className="primary" href="#/product/new">
          New product
        </a>
      </div>
      <p>
        Copy the active amounts from your own label. Your products stay in this
        browser.
      </p>
      {products.map((p) => (
        <a className="ingredient" key={p.id} href={"#/product/" + p.id}>
          <strong>{p.name}</strong>
          {p.brand} · {p.components.length} ingredients
        </a>
      ))}
      <h2>Supplement guides</h2>
      <div className="cards">
        {guides
          .filter((row) => matches(row.join(" ")))
          .map(([id, name, intro]) => (
            <a key={id} className="card supcard" href={"#/guide/" + id}>
              <strong>{name}</strong>
              {intro}
            </a>
          ))}
      </div>
    </>
  );
}
export function Monograph({ id }: { id: string }) {
  const g = guides.find((row) => row[0] === id);
  if (!g) return <h1>Guide unavailable</h1>;
  return (
    <>
      <h1>{g[1]}</h1>
      <h2>Why people take it</h2>
      <p>{g[2]}</p>
      <h2>Interactions and cautions</h2>
      <p>{g[3]}</p>
      <p>
        This covers selected interactions only. Review your medicines and
        supplements with a pharmacist.
      </p>
      {g[4] && (
        <p>
          <a href={"#/nutrient/" + g[4]}>
            Explore food sources and nutrient needs
          </a>
        </p>
      )}
      <a href={source(id)}>NIH Office of Dietary Supplements · {g[1]} ↗</a>
      <p>Checked 21 December 2026 · Independent review pending</p>
    </>
  );
}
function Form({
  plan,
  base,
  save,
  open,
}: { base?: Product; open: (id: string) => void } & Common) {
  const [p, set] = useState<Product>(
    () =>
      base ?? {
        id: crypto.randomUUID(),
        name: "",
        brand: "",
        unit: "tablet",
        serving: 1,
        notes: "",
        reason: "",
        source: "",
        archived: false,
        components: [{ key: "magnesium", form: "", amount: null }],
      },
  );
  const [issue, warn] = useState("");
  function patch(
    index: number,
    change: Partial<Product["components"][number]>,
  ) {
    set({
      ...p,
      components: p.components.map((c, i) =>
        i === index ? { ...c, ...change } : c,
      ),
    });
  }
  return (
    <form
      className="supform"
      onSubmit={async (e) => {
        e.preventDefault();
        const parsed = productSchema.safeParse({
          ...p,
          id: crypto.randomUUID(),
          archived: false,
        });
        if (!parsed.success)
          return warn(
            "Check the name, serving and amounts. Enter each ingredient once.",
          );
        const product = parsed.data;
        if (await save(revise(plan, product, base?.id))) open(product.id);
      }}
    >
      <h1>{base ? "Revise product" : "New product"}</h1>
      {base && <p>Existing logs retain the previous label.</p>}
      <label>
        Product name
        <input
          required
          maxLength={100}
          value={p.name}
          onChange={(e) => set({ ...p, name: e.target.value })}
        />
      </label>
      <label>
        Brand
        <input
          maxLength={100}
          value={p.brand}
          onChange={(e) => set({ ...p, brand: e.target.value })}
        />
      </label>
      <div className="recipefields">
        <label>
          Units per label serving
          <input
            type="number"
            step="any"
            required
            min="0.0001"
            max={1000}
            value={p.serving || ""}
            onChange={(e) => set({ ...p, serving: Number(e.target.value) })}
          />
        </label>
        <label>
          Unit
          <select
            value={p.unit}
            onChange={(e) =>
              set({ ...p, unit: e.target.value as Product["unit"] })
            }
          >
            {productSchema.shape.unit.options.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <h2>Active ingredients per serving</h2>
      <p>
        Use the exact units shown here. For minerals enter the elemental amount.
        Leave the amount blank for unknown quantities, proprietary blends or
        incompatible forms. Only use K1 for vitamin K and DFE for folate.
      </p>
      {p.components.map((c, i) => (
        <section className="batch" key={i}>
          <label>
            Ingredient {i + 1}
            <select
              value={c.key}
              onChange={(e) =>
                patch(i, {
                  key: e.target.value as Active,
                  amount: null,
                  form: "",
                })
              }
            >
              {actives.map((k) => (
                <option
                  key={k}
                  value={k}
                  disabled={p.components.some((x) => x !== c && x.key === k)}
                >
                  {articles[k].name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Form or compound weight
            <input
              maxLength={120}
              placeholder="Unknown"
              value={c.form}
              onChange={(e) => patch(i, { form: e.target.value })}
            />
          </label>
          <label>
            {articles[c.key].name} ({symbol(c.key)})
            <input
              type="number"
              step="any"
              min="0.000001"
              placeholder="Unknown"
              value={c.amount ?? ""}
              onChange={(e) =>
                patch(i, {
                  amount: e.target.value === "" ? null : Number(e.target.value),
                })
              }
            />
          </label>
          {p.components.length > 1 && (
            <button
              type="button"
              onClick={() =>
                set({ ...p, components: p.components.filter((x) => x !== c) })
              }
            >
              Remove ingredient
            </button>
          )}
        </section>
      ))}
      <button
        type="button"
        disabled={p.components.length === actives.length}
        onClick={() => {
          const key = actives.find(
            (k) => !p.components.some((c) => c.key === k),
          )!;
          set({
            ...p,
            components: [...p.components, { key, form: "", amount: null }],
          });
        }}
      >
        Add ingredient
      </button>
      {(["reason", "source", "notes"] as const).map((k) => (
        <label key={k}>
          {
            {
              reason: "Reason for use",
              source: "Label source or date",
              notes: "Notes and untracked ingredients",
            }[k]
          }
          <input
            maxLength={300}
            value={p[k]}
            onChange={(e) => set({ ...p, [k]: e.target.value })}
          />
        </label>
      ))}
      {issue && <p role="alert">{issue}</p>}
      <button className="primary">Save product</button>
    </form>
  );
}
export function ProductPage(
  props: Common & { id: string; kind: string; open: (id: string) => void },
) {
  const { id, kind, plan, save } = props;
  const old =
    kind === "dose" ? plan.doses?.find((d) => d.id === id) : undefined;
  const p = plan.products?.find((p) => p.id === (old?.product ?? id));
  const [day, date] = useState(old?.day ?? props.day),
    [mode, select] = useState(old?.mode ?? props.mode);
  const [qty, amount] = useState(String(old?.qty ?? "")),
    [occasion, when] = useState(old?.occasion ?? "");
  const [count, repeat] = useState(1);
  if (
    (kind === "product" && id === "new") ||
    (kind === "revise" && p && !p.archived)
  )
    return <Form {...props} base={p} />;
  if (!p || (kind === "dose" && !old)) return <h1>Product unavailable</h1>;
  return (
    <div className="supform">
      <h1>{p.name}</h1>
      <p>
        {p.brand} · {p.serving} × {p.unit} per serving
      </p>
      {p.components.map((c) => (
        <div className="ingredient" key={c.key}>
          <a href={"#/nutrient/" + c.key}>{articles[c.key].name}</a>
          {c.form || "Form unknown"} ·{" "}
          {c.amount === null
            ? "Unknown amount"
            : fmt(c.amount) + " " + symbol(c.key)}
        </div>
      ))}
      <p>{p.reason}</p>
      <p>{p.notes}</p>
      <small>{p.source || "Personal label"}</small>
      {!p.archived && (
        <p>
          <a href={"#/revise/" + p.id}>Revise label</a>
        </p>
      )}
      <h2>{old ? "Edit dose" : "Add to my week"}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const items = Array.from(
            { length: mode === "Planned" && !old ? count : 1 },
            (_, i) => ({
              id: old?.id ?? crypto.randomUUID(),
              day: shift(day, i),
              qty: Number(qty),
              mode,
              occasion,
              product: p.id,
            }),
          );
          save(record(plan, items), day, mode);
        }}
      >
        <label>
          Report
          <select
            disabled={!!old}
            value={mode}
            onChange={(e) => select(e.target.value as Dose["mode"])}
          >
            <option>Planned</option>
            <option value="Eaten">Eaten · taken</option>
          </select>
        </label>
        <label>
          Dose date
          <input
            required
            type="date"
            min="1900-01-01"
            max="9999-12-01"
            value={day}
            onChange={(e) => date(e.target.value)}
          />
        </label>
        <label>
          Units ({p.unit})
          <input
            required
            type="number"
            step="any"
            min="0.000001"
            max={1e6}
            value={qty}
            onChange={(e) => amount(e.target.value)}
          />
        </label>
        <label>
          Time or occasion
          <input
            maxLength={80}
            value={occasion}
            onChange={(e) => when(e.target.value)}
          />
        </label>
        {mode === "Planned" && !old && (
          <label>
            Consecutive days
            <select
              value={count}
              onChange={(e) => repeat(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 14, 28].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
        {Number(qty) > 0 && (
          <p>{fmt(Number(qty) / p.serving)} label servings per day</p>
        )}
        <button className="primary">{old ? "Save dose" : "Add dose"}</button>
        {old && (
          <button
            type="button"
            onClick={() => save(record(plan, [], old.id), old.day, old.mode)}
          >
            Remove dose
          </button>
        )}
      </form>
    </div>
  );
}

export function SupplementReport({ plan, mode, day }: Common) {
  const [weekly, set] = useState(false);
  const days = week(day),
    range = weekly ? days : [day];
  const doses = (plan.doses ?? []).filter(
    (d) => d.mode === mode && days.includes(d.day),
  );
  const meals = mode === "Planned" ? plan.entries : plan.eaten;
  const keys = actives.filter(
    (k) =>
      supplements(plan, days, mode, k).names.length ||
      (k in limits && meals.some((e) => days.includes(e.day))),
  );
  const flags = days.flatMap((date) =>
    keys.flatMap((k) => {
      const s = supplements(plan, [date], mode, k),
        food = subtotal(
          meals.filter((e) => e.day === date),
          k,
          plan.labels,
        );
      const name = date + " · " + articles[k].name;
      const high = above(k, food.sum, s.sum);
      return [
        ...(s.names.length > 1
          ? [name + " overlap · " + s.names.join(" + ")]
          : []),
        ...(s.unknown.length
          ? [name + " unknown amount · " + s.unknown.join(", ")]
          : []),
        ...(high
          ? [
              name +
                " above adult limit · " +
                fmt(k === "magnesium" ? s.sum : s.sum.add(food.sum)) +
                " " +
                symbol(k) +
                " recorded",
            ]
          : []),
      ];
    }),
  );
  return (
    <section className="batch suppanel">
      <div className="between">
        <h2>Supplements · {mode}</h2>
        <a href="#/supplements">Open supplements</a>
      </div>
      {doses
        .filter((d) => d.day === day)
        .map((d) => {
          const p = plan.products!.find((p) => p.id === d.product)!;
          return (
            <a className="ingredient" key={d.id} href={"#/dose/" + d.id}>
              <strong>{p.name}</strong>
              {d.qty} × {p.unit} · {d.occasion} · Edit
            </a>
          );
        })}
      {flags.length > 0 && (
        <div className="warnings">
          <strong>Review this week</strong>
          {flags.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
      )}
      {(doses.length > 0 || flags.length > 0) && (
        <>
          <h3>Recorded amounts</h3>
          <div className="choice">
            <button aria-pressed={!weekly} onClick={() => set(false)}>
              {day}
            </button>
            <button aria-pressed={weekly} onClick={() => set(true)}>
              Week total
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                <th>Food</th>
                <th>Products</th>
                <th>Combined</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => {
                const f = subtotal(
                  meals.filter((e) => range.includes(e.day)),
                  k,
                  plan.labels,
                );
                const s = supplements(plan, range, mode, k);
                return (
                  <tr key={k}>
                    <td>
                      {articles[k].name} ({symbol(k)})
                    </td>
                    <td>
                      {f.known
                        ? fmt(f.sum) + (f.missing.length ? "*" : "")
                        : "—"}
                    </td>
                    <td>
                      {s.known
                        ? fmt(s.sum) + (s.unknown.length ? "*" : "")
                        : "—"}
                    </td>
                    <td>
                      {s.known || f.known
                        ? fmt(s.sum.add(f.sum)) +
                          (s.unknown.length || f.missing.length ? "*" : "")
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p>
            — No known value · * Partial sum. Only entered ingredients count.
            Forms and unlisted ingredients may be unknown. Other charts and meal
            totals cover food alone.
          </p>
          <p>
            US daily upper limits for adults 19+ ·{" "}
            <a href="#/guide/Magnesium">Magnesium 350 mg</a> from supplements
            and medicines (medicines untracked),{" "}
            <a href="#/guide/Iron">iron 45 mg</a> and{" "}
            <a href="#/guide/VitaminD">vitamin D 100 µg</a> from all sources.
            Only these three are checked. A flag prompts review and cannot
            diagnose toxicity. No automatic drug screening.
          </p>
        </>
      )}
    </section>
  );
}
