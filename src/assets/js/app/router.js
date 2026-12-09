// Router de hash: #home | #editor | #relicario/<id>. Cada tela: { el, title, mount?(param), unmount? }.
const screens = new Map(); let current = null;
export function register(name, screen) { screen.el.tabIndex = -1; screens.set(name, screen); }
export function go(hash) { location.hash = hash; }
const parse = () => { const [n, p = ""] = location.hash.slice(1).split("/"); return screens.has(n) ? [n, p] : ["home", ""]; };
function show() {
  const [name, param] = parse(), key = `${name}/${param}`; if (key === current) return;
  if (current) screens.get(current.split("/")[0]).unmount?.();
  for (const [n, s] of screens) s.el.hidden = n !== name;
  current = key; const s = screens.get(name); document.title = s.title; s.mount?.(param); s.el.focus({ preventScroll: true });
}
export function start() { addEventListener("hashchange", show); show(); }
