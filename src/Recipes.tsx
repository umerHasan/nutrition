import { useState } from "react";
import {
  foodFor, fmt, grams, portion, measures, recipeLabel, searchFoods, nutrients,
  type Food, type Label, type Recipe,
} from "./domain.ts";
import { methods } from "./retention.ts";

export function RecipeInfo({ food, labels }: { food: Food; labels: Label[] }) {
  const r = food.recipe!;
  return <section className="batch">
    <strong>{r.servings} {r.servings === 1 ? "serving" : "servings"} · {fmt(r.yieldGrams)} g finished</strong>
    <p>One serving weighs about {fmt(r.yieldGrams / r.servings)} g. {food.label ? "Your recipe." : "Example recipe with an estimated yield."}</p>
    <a href={"#/recipe/" + food.id}>{food.label && !food.label.archived ? "Edit recipe" : "Make my own version"}</a>
    <h3>Ingredients for the batch</h3>
    {r.ingredients.map((i, n) => {
      const f = foodFor(i.food, labels);
      return <div className="ingredient" key={n}>
        <a href={"#/food/" + f.id}>{f.name}</a>
        <span>{portion(i.unit,i.qty)} {i.unit !== "g" && " · " + fmt(grams(f,i.unit,i.qty)) + " g"}
          {i.method !== undefined && " · " + methods[i.method][1]}</span>
      </div>;
    })}
    {r.steps && <><h3>Preparation</h3><p style={{whiteSpace:"pre-line"}}>{r.steps}</p></>}
  </section>;
}

const blank: Recipe = { category:"My recipe", steps:"", servings:1, yieldGrams:0, ingredients:[] };

export function Builder({ base, labels, pantry, submit }: {
  base?: Food; labels: Label[]; pantry: Food[]; submit: (v: Label) => void;
}) {
  const [r, set] = useState(base?.recipe ?? blank);
  const [name, rename] = useState(base?.name ?? "");
  const [query, search] = useState("");
  const [selection, select] = useState("");
  const choices = searchFoods(pantry, query);
  const chosen = choices.find(f => String(f.id) === selection) ?? choices[0];
  const rows = r.ingredients;
  function change(n: number, patch: Partial<Recipe["ingredients"][number]>) {
    set({...r, ingredients:rows.map((i,j)=>j===n ? {...i,...patch} : i)});
  }
  let result: Label | undefined;
  try { result = recipeLabel(name.trim() || "Draft", r, labels); }
  catch { /* Incomplete inputs cannot produce a label. */ }
  const editing = base?.label && !base.label.archived;
  return <>
    <h1 id="title">{editing ? "Edit recipe" : "New recipe"}</h1>
    {editing && <p>Saving creates a revision. Existing meals keep the original recipe.</p>}
    <label>Recipe name<input value={name} maxLength={80} onChange={e=>rename(e.target.value)} /></label>
    <h3>Ingredients</h3>
    {rows.map((i,n)=>{
      const f = foodFor(i.food,labels);
      return <section key={n} className="batch">
        <strong>{f.name} · {fmt(grams(f,i.unit,i.qty))} g</strong>
        <div className="recipefields">
          <label>Amount<input type="number" min="0" step="any" value={i.qty || ""} onChange={e=>change(n,{qty:Number(e.target.value)})}/></label>
          <label>Unit<select value={i.unit} onChange={e=>change(n,{unit:e.target.value})}>
            {measures(f).map(m=><option key={m.label}>{m.label}</option>)}
          </select></label>
          <button onClick={()=>set({...r,ingredients:rows.filter((_,j)=>n!==j)})}>Remove</button>
        </div>
        {i.food === 168462 && <label>Spinach preparation<select value={i.method ?? ""} onChange={e=>change(n,{method:e.target.value===""?undefined:Number(e.target.value)})}>
          <option value="">No adjustment</option>
          {methods.map(([code,title],j)=><option key={code} value={j}>{title} · USDA {code}</option>)}
        </select></label>}
      </section>;
    })}
    <label>Find ingredients<input type="search" value={query} onChange={e=>{search(e.target.value);select("")}} /></label>
    <div className="recipefields">
      <label>Ingredient<select value={chosen?.id ?? ""} onChange={e=>select(e.target.value)}>
        {!chosen && <option value="">No matches</option>}
        {choices.map(f=><option key={f.id} value={f.id}>{f.name} · {f.units[0].label}</option>)}
      </select></label>
      <button disabled={!chosen || rows.length>=80} onClick={()=>{
        set({...r,ingredients:[...rows,{food:chosen.id,qty:1,unit:chosen.units[0].label}]});
        search("");select("");
      }}>Add ingredient</button>
    </div>
    <h3>Divide the finished dish</h3>
    <p>Weigh the prepared batch without its container. Include any cooking liquid you keep. Use cooked records for cooked ingredients when available.</p>
    <div className="recipefields">
      <label>Finished weight (g)<input type="number" min="0" step="any" value={r.yieldGrams || ""} onChange={e=>set({...r,yieldGrams:Number(e.target.value)})}/></label>
      <label>Servings<input type="number" min="1" value={r.servings || ""} onChange={e=>set({...r,servings:Number(e.target.value)})}/></label>
      <button disabled={!result || r.servings>500 || r.yieldGrams>50000} onClick={()=>set({...r,servings:r.servings*2,yieldGrams:r.yieldGrams*2,ingredients:rows.map(i=>({...i,qty:i.qty*2}))})}>Double batch</button>
    </div>
    <label>Preparation<textarea rows={4} maxLength={4000} value={r.steps} onChange={e=>set({...r,steps:e.target.value})}/></label>
    <section aria-live="polite" className="batch">
      {result ? <>
        <strong>Per serving · {fmt(result.grams)} g</strong>
        <p>{(["energy","protein","carbs","fat"] as const).map(k=>k+" "+(result.values[k]===undefined?"—":fmt(result.values[k]!)+(k==="energy"?" kcal":" g"))).join(" · ")}</p>
        <small>{Object.keys(result.values).length} of {nutrients.length} measures available across all ingredients.</small>
      </> : "Add ingredients with positive amounts, a finished weight and whole servings. Ingredients must share at least one nutrient value."}
    </section>
    <button className="primary" disabled={!result || !name.trim()} onClick={()=>result && submit(result)}>Save recipe</button>
  </>;
}
