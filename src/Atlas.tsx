import { methods, ratesFor } from "./retention.ts";
import { useState } from "react";
import {
  articles,
  daily,
  driUrl,
  groups,
  review,
  retention,
  symbol,
  topics,
  tracked,
  type Topic,
} from "./articles.ts";
import {
  amount,
  fmt,
  foods,
  foodFor,
  keys,
  nutrients,
  type Key,
} from "./domain.ts";
import { ArrowUpRight, BookOpen, ChartNoAxesColumn } from "lucide-react";

export function Filter({
  value,
  set,
}: {
  value: string;
  set: (s: string) => void;
}) {
  return (
    <select
      className="filter"
      aria-label="Nutrient group"
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">All groups</option>
      {groups.map((g) => (
        <option key={g} value={g}>
          {g === "Other" ? g : g + "s"}
        </option>
      ))}
    </select>
  );
}
export function Coverage({ show }: { show: (k: Topic) => void }) {
  return (
    <details className="coverage">
      <summary>
        Coverage · {nutrients.length} of {topics.length} in planner
      </summary>
      <p>
        Food data shows how many of the {foods.length} USDA records include each
        value. A dash means the data or a matching reference is unavailable. No
        personal thresholds or alerts are active.
      </p>
      <p>
        {review.status} · All guides await independent review. Source check{" "}
        {review.accessed}.
      </p>
      <table>
        <thead>
          <tr>
            <th>Guide</th>
            <th>Food data</th>
            <th>Adult table</th>
            <th>Evidence</th>
          </tr>
        </thead>
        <tbody>
          {topics.map((k) => (
            <tr key={k}>
              <td>
                <button onClick={() => show(k)}>{articles[k].name}</button>
              </td>
              <td>
                {tracked(k)
                  ? foods.filter((f) => f.per100[k] !== undefined).length +
                    "/" +
                    foods.length
                  : "—"}
              </td>
              <td>{daily(k)?.type ?? "—"}</td>
              <td>
                <a href={articles[k].url} target="_blank" rel="noreferrer">
                  Source ↗
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
function Daily({ id }: { id: Topic }) {
  const d = daily(id);
  if (!d)
    return (
      <details id="section-3">
        <summary>Daily reference</summary>
        <p>
          {id === "fat"
            ? "The adult macronutrient distribution range is 20–35% of energy from fat. This is a percentage of energy, not a fixed number of grams."
            : "No matching daily table in this edition. This does not imply that more is better or that any amount is safe."}
        </p>
        {id === "fat" && (
          <a href={driUrl("macronutrients")} target="_blank" rel="noreferrer">
            Health Canada · Table 2 ↗
          </a>
        )}
      </details>
    );
  return (
    <details id="section-3">
      <summary>Adult reference · {d.type}</summary>
      <p>
        US and Canada · {d.unit} per day for generally healthy adults. Excludes
        pregnancy and lactation.
      </p>
      <table>
        <thead>
          <tr>
            <th>Age</th>
            <th>Male</th>
            <th>Female</th>
          </tr>
        </thead>
        <tbody>
          {["19–30", "31–50", "51–70", "71+"].map((band, i) => (
            <tr key={band}>
              <td>{band}</td>
              <td>{d.daily[i]}</td>
              <td>{d.daily[i + 4]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {d.type === "AI"
          ? "Adequate intake (AI) is used when evidence is insufficient to set an RDA. Intake below it cannot establish inadequacy."
          : "The recommended dietary allowance (RDA) is a planning reference. A lower intake does not diagnose deficiency."}{" "}
        This is not an upper limit.
      </p>
      <p>{articles[id].handling}</p>
      <a href={driUrl(d.source)} target="_blank" rel="noreferrer">
        Health Canada · {d.source} · Table {d.table} ↗
      </a>
    </details>
  );
}
function Retained({ id }: { id: Key }) {
  const rates = ratesFor(id);
  const [index, setIndex] = useState(2);
  if (!rates) return null;
  return (
    <div className="method">
      <h3>How much stays in the greens?</h3>
      <label>
        Cooking method
        <select
          aria-label="Cooking method"
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        >
          {methods.map(([code, label], i) => (
            <option key={code} value={i}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p aria-live="polite">
        <b>≈{rates[index]}% retained</b> in the whole batch. This USDA estimate
        for leafy greens is separate from the measured food comparison above. It
        does not change your plan.
      </p>
      <small>
        Release 6 · code {methods[index][0]}
        {id === "b9" ? " · food folate only" : ""}
      </small>
    </div>
  );
}
function Spinach({ id }: { id: Key }) {
  const [cup, set] = useState(true);
  const pair = [foodFor(168462), foodFor(168463)];
  const values = pair.map((f) => amount(f, id, cup ? f.units[0].grams : 100));
  const max = Math.max(...values.map((v) => v.toNumber()));
  if (!max)
    return (
      <p>
        No informative spinach comparison for this measure. No retention factor
        has been applied.
      </p>
    );
  return (
    <div className="compare">
      <h3>Spinach, two ways</h3>
      <div className="tabs">
        {["One cup", "Equal weight"].map((s, i) => (
          <button
            key={s}
            aria-pressed={i === 0 ? cup : !cup}
            onClick={() => set(i === 0)}
          >
            {s}
          </button>
        ))}
      </div>
      {pair.map((f, i) => (
        <div key={f.id}>
          <div className="between">
            <span>
              {i ? "Boiled, drained" : "Raw"} · {cup ? f.units[0].grams : 100} g
            </span>
            <b>
              {fmt(values[i])} {symbol(id)}
            </b>
          </div>
          <div className="track">
            <div style={{ width: (values[i].toNumber() * 100) / max + "%" }} />
          </div>
        </div>
      ))}
      <p>
        Cooked leaves pack more tightly. Compare equal weights to see how much
        the portion matters. These are separate samples. Their difference cannot
        tell us how much a single batch lost.
      </p>
      <small>USDA SR Legacy · 168462 and 168463 · nutrient #{keys[id]}</small>
      <Retained id={id} />
    </div>
  );
}
function Ref({ url, label }: { url: string; label: string }) {
  return (
    <a className="ref" href={url} target="_blank" rel="noreferrer">
      {label} <ArrowUpRight size={14} />
    </a>
  );
}
export function Guide({ id }: { id: Topic }) {
  const a = articles[id];
  const provider = a.url.includes("ods.")
    ? "NIH ODS"
    : a.url.includes("medlineplus")
      ? "MedlinePlus"
      : a.url.includes("who.int")
        ? "WHO"
        : a.url.includes("cdc.gov")
          ? "CDC"
          : "FDA";
  const cited = (section: keyof typeof a.sources) => (
    <Ref
      url={a.sources[section].url}
      label={provider + " · " + a.sources[section].section}
    />
  );
  return (
    <>
      <h1 id="title">{a.name}</h1>
      <small className="scope">
        {tracked(id) ? (
          <>
            <ChartNoAxesColumn size={16} /> In planner · {symbol(id)}
          </>
        ) : (
          <>
            <BookOpen size={16} /> Reference only
          </>
        )}
      </small>
      <div className="indexlinks">
        {["Handling","Cooking","Health","Daily needs",...(tracked(id)?["Sources"]:[])].map((label,index)=>
          <button key={label} onClick={()=>{
            const target = document.getElementById("section-"+index);
            if (target instanceof HTMLDetailsElement) target.open=true;
            if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView();}
          }}>{label}</button>)}
      </div>
      <p>{a.body}</p>
      {cited("body")}
      <h3>At the table</h3>
      <p>{a.foods}</p>
      {cited("foods")}
      <section className="chapter" id="section-0">
        <h2>How the body handles it</h2>
        <p>{a.handling}</p>
        {cited("handling")}
      </section>
      <section className="chapter" id="section-1">
        <h2>Cooking & preparation</h2>
        <p>
          {(
            {
              vitc: "Vitamin C is sensitive to heat and can pass into cooking water. A shorter steaming time can help limit losses.",
              b1: "Heating and draining can reduce thiamin. If the liquid becomes part of a soup, some dissolved thiamin stays in the meal.",
              b2: "Riboflavin is light-sensitive. Protect milk from prolonged light exposure. Some riboflavin can pass into water during boiling.",
              b7: "Cooking egg white changes avidin, a protein that binds biotin and limits its absorption.",
              fat: "Account for oil absorbed during cooking and fat drained away. Neither is captured by changing the weight of the raw ingredient.",
              water:
                "Boiling rice adds water to the grains. Evaporation reduces water in a sauce. The final weight matters when dividing a recipe.",
              carbs:
                "A cup of cooked rice includes absorbed water. Use cooked portions when weighing rice after cooking.",
              protein:
                "Cooking changes moisture and portion weight. A higher protein concentration per gram does not mean protein was added.",
              sodium:
                "Added salt and discarded cooking water both affect the final amount. These spinach records have no added salt.",
            } as Partial<Record<Topic, string>>
          )[id] ??
            (a.group === "Mineral"
              ? "Some minerals can transfer to cooking liquid. Keeping the broth changes the amount eaten. Use a matching preparation record when available."
              : "A reliable cooking adjustment needs a matching food, method and measured yield. No general adjustment is used for this topic.")}
        </p>
        {["vitc", "b1", "b2", "b7"].includes(id) && cited("foods")}
        {tracked(id) && <Spinach id={id} />}
        <Ref url={retention} label="USDA · Retention methods, release 6" />
      </section>
      <section className="chapter" id="section-2">
        <h2>Low intake, excess & health</h2>
        <h3>Low intake</h3>
        <p>{a.low}</p>
        {cited("low")}
        <h3>Excess & cautions</h3>
        <p>{a.high}</p>
        {cited("high")}
        <p>
          A food log alone cannot diagnose a deficiency or toxicity. An upper
          limit may apply only to specific forms or sources.
        </p>
      </section>
      <Daily id={id} />
      <small>
        {review.status} · Sources checked {review.accessed}. Independent review
        pending.
      </small>
      {tracked(id) ? (
        <>
          <h3 id="section-4">Food sources</h3>
          <p>
            {foods.some((f) => (f.per100[id] ?? 0) > 0)
              ? "Ranked by the portion shown. Select a food to plan it."
              : "No positive values among the current foods. The full diet may include other sources."}
          </p>
        </>
      ) : (
        <p>
          There are no complete, matching portion records for this topic in this
          edition. It is excluded from weekly totals.
        </p>
      )}
    </>
  );
}
