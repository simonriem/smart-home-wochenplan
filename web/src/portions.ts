/*
 * Portionen umrechnen: Die Zutaten der Kochbuch-Seite sind freie Texte wie
 * "200 g Champignons", "&frac12; TL Pfeffer" oder "1-2 Zehen Knoblauch".
 * Die Mengenangabe am Anfang wird erkannt und mit dem Faktor multipliziert,
 * alles andere bleibt unverändert. Zutaten ohne Menge ("Salz und Pfeffer") bleiben wie sie sind.
 */

const ENTITIES: Record<string, string> = {
  "&frac12;": "½", "&frac14;": "¼", "&frac34;": "¾", "&frac13;": "⅓", "&frac23;": "⅔", "&frac18;": "⅛",
  "&amp;": "&", "&nbsp;": " ", "&quot;": '"', "&#39;": "'", "&apos;": "'",
}

const GLYPHS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 }

/** Häufige HTML-Entities (z. B. &frac12;) in echte Zeichen umwandeln. */
export function decodeEntities(text: string): string {
  return text.replace(/&[a-z0-9#]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m)
}

/** Erste Zahl aus der Portionsangabe ("4", "4 Portionen", "2-3") – sonst null. */
export function parseServings(servings: string | null | undefined): number | null {
  if (!servings) return null
  const m = servings.match(/\d+(?:[.,]\d+)?/)
  if (!m) return null
  const n = parseFloat(m[0].replace(",", "."))
  return n > 0 ? n : null
}

// Eine Zahl: "1 ½", "1½", "½", "1/2", "1,5", "1.5", "200"
const NUM = String.raw`(?:\d+\s*[½¼¾⅓⅔⅛]|[½¼¾⅓⅔⅛]|\d+\s*/\s*\d+|\d+(?:[.,]\d+)?)`
const LEADING = new RegExp(String.raw`^(\s*)(${NUM})(?:\s*[-–]\s*(${NUM}))?`)

function toNumber(raw: string): number {
  const s = raw.replace(/\s+/g, "")
  const glyph = s.match(/^(\d*)([½¼¾⅓⅔⅛])$/)
  if (glyph) return (glyph[1] ? parseInt(glyph[1], 10) : 0) + GLYPHS[glyph[2]]
  const frac = s.match(/^(\d+)\/(\d+)$/)
  if (frac) return parseInt(frac[1], 10) / parseInt(frac[2], 10)
  return parseFloat(s.replace(",", "."))
}

const FRACTIONS: [number, string][] = [[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]]

/** Zahl lesbar formatieren: unter 10 mit Brüchen (½, ¼ …), darüber gerundet. */
export function formatAmount(value: number): string {
  if (value >= 100) return String(Math.round(value / 5) * 5)
  if (value >= 10) return String(Math.round(value))
  const whole = Math.floor(value)
  const rest = value - whole
  if (rest < 0.125) return String(whole || "¼")
  if (rest > 0.875) return String(whole + 1)
  let best = FRACTIONS[0]
  for (const f of FRACTIONS) if (Math.abs(f[0] - rest) < Math.abs(best[0] - rest)) best = f
  return whole ? `${whole} ${best[1]}` : best[1]
}

/** Gewichte und Volumen eher als Dezimalzahl ("7,5 g", "0,5 l") statt mit Bruch. */
function formatMetric(value: number): string {
  if (value >= 10) return formatAmount(value)
  const r = Math.round(value * 10) / 10
  return String(r || 0.1).replace(".", ",")
}
const METRIC = /^\s*(?:g|kg|ml|cl|l)\b/i

/** Zutat mit dem Faktor umrechnen. Faktor 1 gibt den Text nur entschlüsselt zurück. */
export function scaleIngredient(text: string, factor: number): string {
  const clean = decodeEntities(text)
  if (factor === 1) return clean
  const m = clean.match(LEADING)
  if (!m) return clean
  const [all, space, a, b] = m
  const fmt = METRIC.test(clean.slice(all.length)) ? formatMetric : formatAmount
  const scaled = fmt(toNumber(a) * factor) + (b ? "–" + fmt(toNumber(b) * factor) : "")
  return space + scaled + clean.slice(all.length)
}
