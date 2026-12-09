// Criação de DOM sem innerHTML (nomes de relicários são texto do usuário).
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "disabled") e.disabled = !!v;
    else if (v != null && v !== false) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false)); return e;
}
export const clear = (n) => n.replaceChildren();
