import { Brief } from "./Evidence";
import { useEffect, useState, lazy, Suspense } from "react";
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
  return {
    default: ({ guided }: { guided: boolean }) => (
      <mod.default guided={guided} r={data} d={d} />
    ),
  };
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
const stops = ["exposure", "mitigation", "europe", "replay"];
function App() {
  const [step, tour] = useState(-1);
  const [brief, show] = useState(false);
  const captions = [
    "Compare simultaneous exceedances with the rose. Rotate the pointer to vary the field angle.",
    "Compare Naive_K3 and T3. Neutral placement redistributes current. Read the static modeling boundary.",
    "Compare shield and basin peaks under identical forcing. Local topology and grounding still matter.",
    "Gannon at peak field. Switch between policies or press Play. The map uses the primary schedule.",
  ];
  function go(i: number) {
    tour(i);
    show(false);
    set(i === 3 ? 1 : 0);
  }
  useEffect(() => {
    if (step < 0) return;
    let frame = 0;
    function focus() {
      const el = document.getElementById(stops[step]);
      if (el)
        el.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        });
      else frame = requestAnimationFrame(focus);
    }
    focus();
    const timer = setTimeout(
      () => (step === 3 ? tour(-1) : go(step + 1)),
      15000,
    );
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [step]);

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
              <button
                key={n}
                aria-pressed={tab === i}
                onClick={() => {
                  tour(-1);
                  show(false);
                  set(i);
                }}
              >
                {n}
              </button>
            ))}
          </nav>
          <button onClick={() => (step < 0 ? go(0) : tour(-1))}>
            {step < 0 ? "Guided Tour (60s)" : "End tour"}
          </button>
          <button
            onClick={() => {
              tour(-1);
              set(0);
              show(!brief);
            }}
          >
            {brief ? "Close brief" : "Executive Brief"}
          </button>
        </div>
      </header>
      {step >= 0 && (
        <div className="tour row">
          <b>
            {step + 1} / {stops.length}
          </b>
          <span>{captions[step]}</span>
          <button disabled={!step} onClick={() => go(step - 1)}>
            Previous
          </button>
          <button onClick={() => (step === 3 ? tour(-1) : go(step + 1))}>
            {step === 3 ? "Finish" : "Next"}
          </button>
          <button onClick={() => tour(-1)}>Exit</button>
        </div>
      )}
      <main className={"wrap stop" + step + (brief ? " reading" : "")}>
        {brief && (
          <button className="printBtn primary" onClick={() => window.print()}>
            Print executive brief
          </button>
        )}
        <div className="interactive">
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
              <Replay guided={step === 3} />
            </Suspense>
          ) : (
            <Methods d={d} />
          )}
          <footer>
            Solhelm　 /　 {d.disclaimer}　 ·　 DOI {v.doi}
          </footer>
        </div>
        <Brief d={d} />
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
Promise.all([
  get("underwriting_dossier"),
  get("provenance_metrics"),
  get("eu_transferability"),
  get("regional_benchmarks"),
])
  .then(([x, evidence, eu, regional]) => {
    d = { ...x, evidence, eu, regional };
    root.render(<App />);
  })
  .catch(() => root.render(<p>Research data unavailable. Reload to retry.</p>));
