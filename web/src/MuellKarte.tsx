import { useEffect, useState } from "react"
import { MUELL_INFO, naechsteAbholungen, tageLabel, wannLabel } from "./muell"
import { darkCss } from "./theme"

/*
 * Nur der Müll-Block, zum Einbetten in Home Assistant (Webseiten-Karte): ?view=muell
 * Gleicher Look wie in der Ruhe-Ansicht, zusätzlich "in 3 Tagen". Braucht keinen Schlüssel,
 * die Termine liegen in der Seite selbst. Hintergrund ist durchsichtig, die Karte füllt den Rahmen.
 */

const CSS = `
html,body,#root{background:transparent!important;margin:0;height:100%}
.mk{height:100%;box-sizing:border-box;padding:6px;color:#2b2622;font-family:wo-face,ui-sans-serif,system-ui,sans-serif;
  --muted:#8a8178;--soft:#5e554c;--card:rgba(255,255,255,.85);--line:rgba(43,38,34,.08);user-select:none}
.mk *{box-sizing:border-box}
.mk-card{height:100%;background:var(--card);border-radius:24px;padding:18px 22px;display:flex;flex-direction:column;
  box-shadow:0 14px 34px -24px rgba(60,40,20,.35)}
.mk-h{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0 0 6px}
.mk-alert{margin:4px 0 8px;padding:9px 14px;border-radius:14px;background:#2b2622;color:#f4efe8;font-size:15px;font-weight:600}
.mk-bins{list-style:none;margin:0;padding:0;flex:1;display:flex;flex-direction:column;justify-content:space-around}
.mk-bins li{display:flex;align-items:center;gap:14px;padding:8px 0;border-bottom:1px solid var(--line);font-size:18px}
.mk-bins li:last-child{border-bottom:0}
.mk-bin{flex:none;width:17px;height:21px;border-radius:3px 3px 5px 5px;position:relative}
.mk-bin::before{content:"";position:absolute;left:-2px;right:-2px;top:-4px;height:3px;border-radius:2px;background:inherit}
.mk-name{flex:1}
.mk-when{text-align:right;line-height:1.15}
.mk-date{font-weight:600;font-variant-numeric:tabular-nums}
.mk-in{font-size:13px;color:var(--muted)}
.mk-bins li.soon{font-weight:600}
.mk-bins li.soon .mk-date{padding:3px 11px;border-radius:99px;background:#2b2622;color:#f4efe8}
.mk-empty{font-size:16px;color:var(--soft)}
` + darkCss(`
.mk{color:#f1e6d8;--muted:#a8998a;--soft:#cbbcab;--card:rgba(255,236,214,.07);--line:rgba(255,236,214,.08)}
.mk-alert,.mk-bins li.soon .mk-date{background:#e9b07a;color:#241b15}
`)

export function MuellKarte() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 5 * 60_000)
    return () => window.clearInterval(t)
  }, [])

  const bins = naechsteAbholungen(now)
  const morgen = bins.filter((b) => b.inDays === 1).map((b) => MUELL_INFO[b.type].name)

  return (
    <div className="mk">
      <style>{"@font-face{font-family:wo-face;src:url(./outfit.woff2) format('woff2');font-weight:100 900;font-display:swap}" + CSS}</style>
      <section className="mk-card">
        <p className="mk-h">Müll</p>
        {morgen.length ? <div className="mk-alert">Heute Abend rausstellen: {morgen.join(", ")}</div> : null}
        {bins.length ? (
          <ul className="mk-bins">
            {bins.map((b) => (
              <li key={b.type} className={b.inDays <= 1 ? "soon" : undefined}>
                <span className="mk-bin" style={{ background: MUELL_INFO[b.type].color }} />
                <span className="mk-name">{MUELL_INFO[b.type].name}</span>
                <span className="mk-when">
                  <span className="mk-date">{wannLabel(b)}</span>
                  {b.inDays > 1 ? <><br /><span className="mk-in">{tageLabel(b)}</span></> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mk-empty">Keine Termine mehr gespeichert – neue Abfuhrtermine einlesen (Müllmax)</div>
        )}
      </section>
    </div>
  )
}
