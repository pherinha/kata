import { createStore, get, set, del, keys } from "idb-keyval";
export function idbAdapter() {
  const s = createStore("kata-db", "kv");
  return { get: (k) => get(k, s), set: (k, v) => set(k, v, s), del: (k) => del(k, s), keys: async (p) => (await keys(s)).filter((k) => String(k).startsWith(p)) };
}
