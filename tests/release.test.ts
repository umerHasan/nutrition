import {test} from "node:test";
import assert from "node:assert/strict";
import {adapter,UnreadableRecord} from "../src/store.ts";
import {empty,foods,nutrients,grams,amount} from "../src/domain.ts";

test("all ordinary measures scale to their original edible batch",()=>{
 let measures=0, values=0;
 for(const f of foods){
  assert.equal(new Set(f.units.map(u=>u.label)).size,f.units.length);
  for(const u of f.units){
   assert.ok(grams(f,u.label,u.count).eq(u.grams),f.name);
   measures++;
  }
  for(const k of nutrients){
   if(f.per100[k]===undefined)continue;
   assert.ok(amount(f,k,100).isFinite()&&amount(f,k,100).gte(0),f.name+" "+k);
   values++;
  }
 }
 assert.deepEqual([foods.length,measures,values],[194,332,7313]);
});

test("recover only unchanged invalid data and enforce revision checks on deletion",async()=>{
 let raw:string|null="broken";
 const db=adapter(()=>({getItem:()=>raw,setItem:(_,value)=>{raw=value},removeItem:()=>{raw=null}}));
 await assert.rejects(db.load(),UnreadableRecord);
 await assert.rejects(db.recover("broken",{...empty,complete:["invalid"]}));
 assert.equal(raw,"broken");
 raw="changed";
 await assert.rejects(db.recover("broken",empty),/Another tab/);
 const restored=await db.recover("changed",empty);
 await assert.rejects(db.recover(raw,empty),/Another tab/);
 await assert.rejects(db.clear(null),/Another tab/);
 assert.deepEqual(await db.load(),restored);
 await db.clear(restored.revision);
 assert.equal(await db.load(),null);
});
