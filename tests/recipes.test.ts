import {test} from "node:test";
import assert from "node:assert/strict";
import {amount, dishes, empty, foodFor, planSchema, recipeLabel, updateLabel} from "../src/domain.ts";

test("dish servings and grams agree for every example",()=>{
  assert.equal(dishes.length,20);
  for(const f of dishes) {
    const r=f.recipe!;
    assert.equal(foodFor(f.id),f);
    assert.ok(Math.abs(amount(f,"energy",r.yieldGrams).toNumber() -
      amount(f,"energy",f.units[0].grams).mul(r.servings).toNumber()) < 1e-7);
  }
});
test("retention, immutable revisions and invalid imports",()=>{
  const r={category:"Test",steps:"",servings:2,yieldGrams:80,
    ingredients:[{food:168462,unit:"g",qty:100,method:4}]};
  const a=recipeLabel("Spinach",r,[]);
  assert.equal(a.values.vitc,amount(foodFor(168462),"vitc",100).mul(0.85).div(2).toNumber());
  const plan=updateLabel(empty,a);
  const b=recipeLabel("Spinach",{...r,servings:1},[]);
  const next=updateLabel(plan,b,plan.labels[0].id);
  assert.equal(next.labels[1].archived,true);
  assert.equal(next.labels[1].grams,40);
  assert.equal(next.labels[0].grams,80);
  assert.ok(planSchema.safeParse(JSON.parse(JSON.stringify(next))).success);
  next.labels[0].values.vitc=500;
  assert.ok(!planSchema.safeParse(next).success);
  assert.throws(()=>recipeLabel("Cycle",{...r,ingredients:[{food:-1,unit:"g",qty:1}]},plan.labels));
});

test("unknown ingredient data stays unknown and cooked food cannot use spinach factors",()=>{
  const r={category:"Test",steps:"",servings:1,yieldGrams:100,
    ingredients:[{food:171688,unit:"g",qty:50},{food:-1,unit:"g",qty:50}]};
  const apple=recipeLabel("Apple",{...r,ingredients:r.ingredients.slice(0,1)},[]);
  const label={...apple,recipe:undefined,values:{protein:1}};
  const result=recipeLabel("Mix",r,[label]);
  assert.equal(result.values.vitc,undefined);
  assert.ok(result.values.protein!>0);
  assert.throws(()=>recipeLabel("Unsupported",{...r,ingredients:[{food:171688,unit:"g",qty:100,method:0}]},[]));
});
