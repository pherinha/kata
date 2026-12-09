// Preferências simples (tema, vibração). localStorage pode falhar (modo privado): sempre com try/catch.
export const pref = (k, d) => { try { return localStorage.getItem("kata." + k) ?? d; } catch { return d; } };
export const setPref = (k, v) => { try { localStorage.setItem("kata." + k, v); } catch { /* ignora */ } };
