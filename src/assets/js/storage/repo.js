// Repositório de relicários (pacotes) e figurinhas. Independente de plataforma: recebe um adaptador KV
// { get, set, del, keys(prefix) } (IndexedDB no web; Filesystem no app, na parte 3B) e os limites do WhatsApp.
const err = (code) => Object.assign(new Error(code), { code });
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const KINDS = ["sticker:", "blob:", "thumb:"];

export function createRepo(db, { limits, now = () => Date.now() }) {
  const MIN = limits.pack.minStickers, MAX = limits.pack.maxStickers;
  const clean = (n) => { n = String(n ?? "").trim().replace(/\s+/g, " "); if (!n) throw err("NAME_EMPTY"); if (n.length > 40) throw err("NAME_LONG"); return n; };
  const getPack = (id) => db.get("pack:" + id);
  const save = async (p) => { p.updatedAt = now(); await db.set("pack:" + p.id, p); return p; };
  const put = async (s) => { await db.set("sticker:" + s.st.id, s.st); await db.set("blob:" + s.st.id, s.blob); await db.set("thumb:" + s.st.id, s.thumb); };
  const load = async (id) => ({ st: await db.get("sticker:" + id), blob: await db.get("blob:" + id), thumb: await db.get("thumb:" + id) });
  const drop = (id) => Promise.all(KINDS.map((k) => db.del(k + id)));
  return {
    getPack,
    status: (p) => ({ count: p.order.length, ready: p.order.length >= MIN, missing: Math.max(0, MIN - p.order.length), full: p.order.length >= MAX }),
    async listPacks() { const ps = await Promise.all((await db.keys("pack:")).map((k) => db.get(k))); return ps.filter(Boolean).sort((a, b) => b.updatedAt - a.updatedAt); },
    async createPack(name) {
      const id = uid();
      return save({ id, identifier: "kata_" + id.replace(/-/g, "").slice(0, 16), name: clean(name), publisher: "Kata", order: [], trayStickerId: null, createdAt: now(), schemaVersion: 1 });
    },
    async renamePack(id, name) { const p = await getPack(id); p.name = clean(name); return save(p); },
    // Apagar devolve um snapshot em memória; restorePack(snapshot) desfaz.
    async deletePack(id) { const pack = await getPack(id), stickers = []; for (const s of pack.order) stickers.push(await load(s)); for (const s of pack.order) await drop(s); await db.del("pack:" + id); return { pack, stickers }; },
    async restorePack({ pack, stickers }) { for (const s of stickers) await put(s); await db.set("pack:" + pack.id, pack); },
    async addSticker(packId, { blob, thumb, emojis, bytes, quality }) {
      const p = await getPack(packId); if (!p) throw err("NO_PACK"); if (p.order.length >= MAX) throw err("PACK_FULL");
      const st = { id: uid(), packId, emojis, bytes, quality, width: limits.sticker.width, height: limits.sticker.height, createdAt: now() };
      await put({ st, blob, thumb }); p.order.push(st.id); p.trayStickerId ||= st.id; await save(p); return st;
    },
    async listStickers(packId) { const p = await getPack(packId); return (await Promise.all(p.order.map((id) => db.get("sticker:" + id)))).filter(Boolean); },
    blob: (id) => db.get("blob:" + id), thumb: (id) => db.get("thumb:" + id),
    async removeSticker(id) {
      const s = await load(id), p = await getPack(s.st.packId), idx = p.order.indexOf(id), wasTray = p.trayStickerId === id;
      p.order.splice(idx, 1); if (wasTray) p.trayStickerId = p.order[0] ?? null; await drop(id); await save(p); return { ...s, idx, wasTray };
    },
    async restoreSticker({ st, blob, thumb, idx, wasTray }) {
      const p = await getPack(st.packId); if (!p) throw err("NO_PACK"); await put({ st, blob, thumb });
      p.order.splice(Math.min(idx, p.order.length), 0, st.id); if (wasTray) p.trayStickerId = st.id; await save(p);
    },
    async moveSticker(packId, id, delta) {
      const p = await getPack(packId), i = p.order.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= p.order.length) return p;
      [p.order[i], p.order[j]] = [p.order[j], p.order[i]]; return save(p);
    },
    async setTray(packId, id) { const p = await getPack(packId); if (!p.order.includes(id)) throw err("NOT_IN_PACK"); p.trayStickerId = id; return save(p); },
    getDraft: () => db.get("draft:editor"), clearDraft: () => db.del("draft:editor"), setDraft: (d) => db.set("draft:editor", d),
  };
}
