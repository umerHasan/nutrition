import { z } from "zod";
import { planSchema, type Plan } from "./domain.ts";
const snapshot = z.strictObject({ revision: z.uuid(), plan: planSchema });
type Snapshot = z.infer<typeof snapshot>;
type Revision = string | null;
export interface PersonalStore {
  load(): Promise<Snapshot | null>;
  commit(expected: Revision, plan: Plan): Promise<Snapshot>;
  clear(expected: Revision): Promise<void>;
}
type KV = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export const key = "nourish.personal.v1";
export function adapter(
  storage: () => KV,
  lock = <T>(job: () => Promise<T>) => job(),
): PersonalStore {
  async function load() {
    const raw = storage().getItem(key);
    return raw === null ? null : snapshot.parse(JSON.parse(raw));
  }
  async function check(expected: Revision) {
    if (((await load())?.revision ?? null) !== expected)
      throw Error("Another tab changed your plan. Reload before editing.");
  }
  return {
    load,
    commit: (expected, plan) =>
      lock(async () => {
        await check(expected);
        const next = snapshot.parse({ revision: crypto.randomUUID(), plan });
        storage().setItem(key, JSON.stringify(next));
        return next;
      }),
    clear: (expected) =>
      lock(async () => {
        await check(expected);
        storage().removeItem(key);
      }),
  };
}
export function memory() {
  const map = new Map<string, string>();
  return adapter(() => ({
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  }));
}
export const browserStore = adapter(
  () => localStorage,
  async (job) =>
    navigator.locks ? await navigator.locks.request(key, job) : await job(),
);
