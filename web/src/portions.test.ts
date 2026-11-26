import { describe, expect, it } from "vitest"
import { decodeEntities, formatAmount, parseServings, scaleIngredient } from "./portions"

describe("parseServings", () => {
  it("liest die erste Zahl", () => {
    expect(parseServings("4")).toBe(4)
    expect(parseServings("4 Portionen")).toBe(4)
    expect(parseServings("2-3")).toBe(2)
    expect(parseServings("")).toBeNull()
    expect(parseServings(null)).toBeNull()
    expect(parseServings("eine Form")).toBeNull()
  })
})

describe("formatAmount", () => {
  it("Brüche unter 10, darüber gerundet", () => {
    expect(formatAmount(0.5)).toBe("½")
    expect(formatAmount(1.5)).toBe("1 ½")
    expect(formatAmount(0.75)).toBe("¾")
    expect(formatAmount(2 / 3)).toBe("⅔")
    expect(formatAmount(3)).toBe("3")
    expect(formatAmount(12.4)).toBe("12")
    expect(formatAmount(237)).toBe("235")
    expect(formatAmount(0.05)).toBe("¼")
  })
})

describe("scaleIngredient", () => {
  it("verdoppelt und halbiert", () => {
    expect(scaleIngredient("200 g Champignons, weiße", 2)).toBe("400 g Champignons, weiße")
    expect(scaleIngredient("2 Hähnchenbrustfilet(s)", 0.5)).toBe("1 Hähnchenbrustfilet(s)")
    expect(scaleIngredient("1 Bio-Zitrone(n)", 0.5)).toBe("½ Bio-Zitrone(n)")
    expect(scaleIngredient("4 EL Olivenöl", 1.5)).toBe("6 EL Olivenöl")
  })
  it("Gewichte als Dezimalzahl", () => {
    expect(scaleIngredient("15 g Petersilie (frisch)", 0.5)).toBe("7,5 g Petersilie (frisch)")
    expect(scaleIngredient("1 l Milch", 0.5)).toBe("0,5 l Milch")
  })
  it("Brüche, Entities und Spannen", () => {
    expect(scaleIngredient("&frac12; TL Pfeffer", 2)).toBe("1 TL Pfeffer")
    expect(scaleIngredient("½ TL Kardamom", 3)).toBe("1 ½ TL Kardamom")
    expect(scaleIngredient("1/2 Zwiebel", 2)).toBe("1 Zwiebel")
    expect(scaleIngredient("1,5 kg Kartoffeln", 2)).toBe("3 kg Kartoffeln")
    expect(scaleIngredient("1-2 Zehen Knoblauch", 2)).toBe("2–4 Zehen Knoblauch")
  })
  it("ohne Menge unverändert", () => {
    expect(scaleIngredient("Salz und Pfeffer", 2)).toBe("Salz und Pfeffer")
    expect(scaleIngredient("&frac12; TL Pfeffer", 1)).toBe("½ TL Pfeffer")
  })
  it("decodeEntities", () => {
    expect(decodeEntities("Salz &amp; Pfeffer")).toBe("Salz & Pfeffer")
  })
})
