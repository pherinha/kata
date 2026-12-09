import { register, start } from "./router.js";
import "./toast.js";
import * as home from "../screens/home.js";
import * as editor from "../screens/editor.js";
import * as relicario from "../screens/relicario.js";
import * as ajustes from "../screens/ajustes.js";
import { applyTheme } from "./theme.js";

const el = (id) => document.getElementById(id);
register("home", { el: el("home"), title: "Kata: relicários", ...home });
register("editor", { el: el("editor"), title: "Kata: editor", ...editor });
register("relicario", { el: el("relicario"), title: "Kata: relicário", ...relicario });
register("ajustes", { el: el("ajustes"), title: "Kata: ajustes", ...ajustes });
applyTheme();
start();

// Android: botão Voltar fecha diálogo/sheet, volta na navegação e só então sai do app.
if (window.Capacitor?.isNativePlatform?.()) {
  import("@capacitor/app").then(({ App }) => App.addListener("backButton", () => {
    const d = document.querySelector("dialog[open]"); if (d) return (d.querySelector("#dn-cancel") || d.querySelector("#ds-close")).click();
    if (!el("sheet").hidden) return el("back").click();
    if (location.hash && !["#home", "#"].includes(location.hash)) history.back(); else App.exitApp();
  }));
}
