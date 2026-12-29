import { useState, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/newsreader/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
import { Dossier } from "./Dossier";
import { Methods } from "./Methods";
const Replay = lazy(async () => {
  const [mod, data] = await Promise.all([
    import("./Replay"),
    get("storm_replays"),
  ]);
  return { default: () => <mod.default r={data} d={d} /> };
});
async function get(name: string) {
  let res = await fetch("/data/" + name + ".json");
  if (!res.ok) throw Error(name);
  return res.json();
}
let d: any;
function Seal() {
  return (
    <svg width="39" height="39" viewBox="-22 -22 44 44" aria-hidden="true">
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + i * 11.25 + ")"}
          stroke="currentColor"
          strokeWidth="1.7"
          d={"M0 -9V-" + (i % 4 ? 17 : 21)}
        />
      ))}
      <circle r="5" fill="currentColor" />
    </svg>
  );
}
function App() {
  const [tab, set] = useState(0),
    v = d.provenance;
  return (
    <>
      <div className="notice">
        SOLHELM {v.secondary}　 —　 RESEARCH PROTOTYPE　 —　 Illustrative risk
        extension on synthetic case24_ieee_rts. Not actuarial pricing or
        operational grid control.
      </div>
      <header>
        <div className="wrap row">
          <div className="brand">
            <Seal />
            Solhelm
          </div>
          <nav>
            {["Risk Dossier", "Storm Replay", "Methodology"].map((n, i) => (
              <button key={n} aria-pressed={tab === i} onClick={() => set(i)}>
                {n}
              </button>
            ))}
          </nav>
          <a href={"https://doi.org/" + v.doi}>Research archive ↗</a>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <div>
            <small>
              GEOMAGNETIC RISK　 /　{" "}
              {
                [
                  "EXPOSURE ANALYSIS",
                  "HISTORICAL SIMULATION",
                  "RESEARCH RECORD",
                ][tab]
              }
            </small>
            <h1>
              {
                [
                  "Underwriting Risk Dossier",
                  "Storm Replay & Conformal Validation",
                  "Methodology, Validation & Provenance",
                ][tab]
              }
            </h1>
          </div>
          {tab === 0 ? (
            <button className="primary" onClick={() => window.print()}>
              ↓　Export PDF Dossier
            </button>
          ) : (
            <small>LOCKED RELEASE　{v.secondary}</small>
          )}
        </div>
        {tab === 0 ? (
          <Dossier d={d} />
        ) : tab === 1 ? (
          <Suspense fallback="Loading minute series…">
            <Replay />
          </Suspense>
        ) : (
          <Methods d={d} />
        )}
        <footer>
          Solhelm　 /　 {d.disclaimer}　 ·　 DOI {v.doi}
        </footer>
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
get("underwriting_dossier")
  .then((x) => {
    d = x;
    root.render(<App />);
  })
  .catch(() => root.render(<p>Research data unavailable. Reload to retry.</p>));
