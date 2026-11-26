import { afterEach, describe, expect, it } from "vitest"
import { keepScreenAwake, restoreScreenSettings } from "./fully"

const store: Record<string, string> = {}
const settings: Record<string, string> = { timeToScreensaverV2: "60", timeToScreenOffV2: "300" }
const g = globalThis as Record<string, unknown>
g.localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v }, removeItem: (k: string) => { delete store[k] } }
g.window = Object.assign(globalThis, { addEventListener() {}, removeEventListener() {} })
let stopped = 0
g.fully = { getStringSetting: (k: string) => settings[k], setStringSetting: (k: string, v: string) => { settings[k] = v }, stopScreensaver: () => { stopped++ } }

afterEach(() => { for (const k in store) delete store[k] })

describe("keepScreenAwake", () => {
  it("schaltet ab und stellt wieder her", () => {
    const undo = keepScreenAwake()
    expect(settings).toEqual({ timeToScreensaverV2: "0", timeToScreenOffV2: "0" })
    expect(stopped).toBe(1)
    undo()
    expect(settings).toEqual({ timeToScreensaverV2: "60", timeToScreenOffV2: "300" })
  })
  it("Absturz: nächster Start stellt her, zweites Sichern überschreibt nicht", () => {
    keepScreenAwake()
    keepScreenAwake() // würde sonst "0" sichern
    restoreScreenSettings()
    expect(settings.timeToScreensaverV2).toBe("60")
  })
})
