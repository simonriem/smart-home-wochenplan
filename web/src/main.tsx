import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./theme" // vor App: liest ?theme=, bevor App die Adresse aufräumt
import App from "./App"
import { MuellKarte } from "./MuellKarte"

// ?view=muell: nur der Müll-Block (zum Einbetten in Home Assistant), ohne Schlüssel und Wochenplan
const VIEW = new URLSearchParams(location.search).get("view")

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {VIEW === "muell" ? <MuellKarte /> : <App />}
  </StrictMode>,
)

// Service Worker: macht die Seite als App installierbar (Chrome: "App installieren")
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}))
}
