/*
 * Fully Kiosk: Bildschirmschoner und Bildschirm-aus während des Kochmodus pausieren.
 * Funktioniert nur, wenn in Fully "Erweiterte Web-Einstellungen → JavaScript-Schnittstelle aktivieren" (PLUS) an ist.
 * Ohne Fully (normaler Browser) passiert nichts.
 *
 * Die ursprünglichen Zeiten werden in localStorage gemerkt. Stürzt die Seite im Kochmodus ab,
 * stellt der nächste Start sie wieder her.
 */

type Fully = {
  getStringSetting: (key: string) => string
  setStringSetting: (key: string, value: string) => void
  stopScreensaver?: () => void
  setScreenBrightness?: (level: number) => void
}

const KEYS = ["timeToScreensaverV2", "timeToScreenOffV2"] as const
const STORE = "wo-fully-saved"

function fully(): Fully | null {
  const f = (window as unknown as { fully?: Fully }).fully
  return f && typeof f.setStringSetting === "function" ? f : null
}

/** Bildschirmschoner aus, volle Helligkeit. Gibt eine Funktion zurück, die alles wiederherstellt. */
export function keepScreenAwake(): () => void {
  const f = fully()
  if (!f) return () => {}
  try {
    // Nur sichern, wenn nicht schon eine Sicherung offen ist (z. B. nach Absturz).
    if (!localStorage.getItem(STORE)) {
      const saved: Record<string, string> = {}
      for (const k of KEYS) saved[k] = f.getStringSetting(k) ?? ""
      localStorage.setItem(STORE, JSON.stringify(saved))
    }
    for (const k of KEYS) f.setStringSetting(k, "0") // 0 = nie
    f.stopScreensaver?.()
    f.setScreenBrightness?.(-1) // -1 = normale Helligkeit aus den Einstellungen
  } catch { /* Fully-Schnittstelle nicht verfügbar */ }
  window.addEventListener("pagehide", restoreScreenSettings)
  return () => {
    window.removeEventListener("pagehide", restoreScreenSettings)
    restoreScreenSettings()
  }
}

/** Gesicherte Zeiten zurückschreiben (auch beim Start aufrufen, falls eine Sicherung übrig ist). */
export function restoreScreenSettings(): void {
  const f = fully()
  if (!f) return
  try {
    const raw = localStorage.getItem(STORE)
    if (!raw) return
    const saved = JSON.parse(raw) as Record<string, string>
    for (const [k, v] of Object.entries(saved)) if (v !== "") f.setStringSetting(k, v)
    localStorage.removeItem(STORE)
  } catch { /* ignorieren */ }
}
