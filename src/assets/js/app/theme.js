import { pref, setPref } from "./prefs.js";
// Tema: "auto" (segue o aparelho), "light" ou "dark". As cores vêm de tokens.css (data-theme no <html>).
export const getTheme = () => pref("theme", "auto");
export function applyTheme() {
  const r = document.documentElement, t = getTheme();
  if (t === "light" || t === "dark") r.dataset.theme = t; else delete r.dataset.theme;
  const meta = document.querySelector("meta[name=theme-color]");
  if (meta) meta.content = getComputedStyle(r).getPropertyValue("--paper").trim();
  document.dispatchEvent(new Event("kata:theme"));
}
export function setTheme(t) { setPref("theme", t); applyTheme(); }
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (getTheme() === "auto") applyTheme(); });
