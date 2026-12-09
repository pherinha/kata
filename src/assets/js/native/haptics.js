// Toque tátil: Capacitor Haptics no app, vibração curta no web (onde existir).
import { pref } from "../app/prefs.js";
export async function haptic(kind = "light") {
  if (pref("haptics", "on") === "off") return;
  try {
    if (window.Capacitor?.isNativePlatform?.()) {
      const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
      if (kind === "success") return Haptics.notification({ type: NotificationType.Success });
      if (kind === "error") return Haptics.notification({ type: NotificationType.Error });
      return Haptics.impact({ style: kind === "medium" ? ImpactStyle.Medium : ImpactStyle.Light });
    }
    navigator.vibrate?.(kind === "light" ? 8 : 20);
  } catch { /* sem háptico: ignora */ }
}
