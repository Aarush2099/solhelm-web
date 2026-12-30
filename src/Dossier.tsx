import { Europe, Regional } from "./Evidence";
import { useState } from "react";
type Row = Record<string, any>;
const fmt = (x: number, n = 2) => x.toFixed(n),
  delta = (x: number) => (x > 0 ? "+" : "") + fmt(x);
const colors = ["#1b365d", "#0f766e", "#b45309"];
function Rose({ rows, buses, max, angle, set }: Row) {
  const xy = (a: number, r: number) => [
    Math.sin((a * Math.PI) / 180) * r,
    -Math.cos((a * Math.PI) / 180) * r,
  ];
  const step = 360 / rows.length,
    point = rows[angle / step];
  return (
    <div className="rose">
      <svg
        viewBox="-192 -176 384 352"
        role="slider"
        aria-label="Azimuth"
        aria-valuenow={angle}
        aria-valuemin={0}
        aria-valuemax={360 - step}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            set(
              (angle +
                360 +
                (["ArrowLeft", "ArrowDown"].includes(e.key) ? -step : step)) %
                360,
            );
          }
        }}
        onPointerMove={(e) => {
          let b = e.currentTarget.getBoundingClientRect();
          set(
            (Math.round(
              (360 +
                (Math.atan2(
                  e.clientX - b.left - b.width / 2,
                  b.top + b.height / 2 - e.clientY,
                ) *
                  180) /
                  Math.PI) /
                step,
            ) %
              rows.length) *
              step,
          );
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <circle key={i} r={34 * i} fill="none" stroke="#cdd3d8" />
        ))}
        {rows.map(({ azimuth_deg: a }: Row) => {
          const [x, y] = xy(a, 158);
          return (
            <g key={a}>
              <path
                stroke="#bfc8d0"
                d={"M" + xy(a, a % 45 ? 133 : 0) + "L" + xy(a, 139)}
              />
              {a % 45 === 0 && (
                <text x={x} y={y + 4} textAnchor="middle">
                  {a}° {["N", "", "E", "", "S", "", "W", ""][a / 45]}
                </text>
              )}
            </g>
          );
        })}
        {buses.map((id: number, k: number) => (
          <polygon
            key={id}
            points={rows
              .map((r: Row) =>
                xy(r.azimuth_deg, (136 * r.bus_a_ph[id - 1]) / max),
              )
              .join(" ")}
            stroke={colors[k]}
            fill={colors[k]}
            fillOpacity=".105"
            strokeWidth="2.3"
          />
        ))}
        {[1, 2, 3, 4].map((i) => (
          <text key={i} x="5" y={-34 * i + 4} className="scale">
            {(max * i) / 4}
          </text>
        ))}
        <path
          d={"M0 0L" + xy(angle, 140)}
          stroke="#9f1239"
          strokeDasharray="4 3"
        />
        {buses.map((id: number, k: number) => {
          let [x, y] = xy(angle, (136 * point.bus_a_ph[id - 1]) / max);
          return (
            <circle
              key={id}
              cx={x}
              cy={y}
              r="4"
              stroke="white"
              fill={colors[k]}
            />
          );
        })}
      </svg>
      <aside>
        <small>AZIMUTH</small>
        <strong>{angle}°</strong>
        {buses.map((id: number, k: number) => (
          <div key={id} style={{ color: colors[k] }}>
            ━ Bus {id}
            <br />
            <b>{fmt(point.bus_a_ph[id - 1])}</b> A/ph
          </div>
        ))}
        <hr />V min　{fmt(point.v_min_pu, 4)} pu
        <br />
        {point.transformers_ge75} HV ≥ screening
        <br />
        {point.buses_lt092} buses below policy
      </aside>
    </div>
  );
}
function Ranking({ d, buses, fleet }: Row) {
  const presets = [
    Array.from(
      String(d.formula).matchAll(/0\.\d+(?= (?:C\(|fraction))/g),
      (m) => Math.round(Number(m[0]) * 100),
    ),
    [70, 20, 10],
    [30, 50, 20],
    [33, 33, 34],
  ];

  const [all, toggle] = useState(false),
    [w, set] = useState(presets[0]),
    p = d.parameters;
  const clip = (x: number) => Math.max(0, Math.min(1, x));
  const ranked = d.scorecard
    .filter(
      (x: Row) =>
        x.asset.startsWith("Bus") &&
        x.fleet === fleet &&
        x.e_vkm === p.benchmark_vkm &&
        (all || buses.includes(x.case_bus)),
    )
    .map((x: Row) => ({
      ...x,
      value:
        w[0] * clip(x.max_a_ph / p.screening_a) +
        w[1] *
          clip((p.v_warn_pu - x.v_min_pu) / (p.v_warn_pu - p.v_policy_pu)) +
        w[2] * x.breadth,
    }))
    .sort((a: Row, b: Row) => b.value - a.value);
  function change(i: number, n: number) {
    let j = (i + 1) % 3,
      k = (i + 2) % 3,
      u = w.slice();
    u[i] = n;
    u[j] = Math.round((100 - n) * (w[j] + w[k] ? w[j] / (w[j] + w[k]) : 0.5));
    u[k] = 100 - n - u[j];
    set(u);
  }
  return (
    <article>
      <div className="row">
        <h3>Substation ranking</h3>
        <button onClick={() => toggle(!all)}>
          {all ? "HV only" : "All " + d.polar[0].bus_pu.length + " buses"}
        </button>
      </div>
      <table>
        <thead>
          <tr>
            {["Rank", "Bus", "Peak A/ph", "Min pu", "Spread", "Score"].map(
              (k) => (
                <th key={k}>{k}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {ranked.map((x: Row, i: number) => (
            <tr key={x.case_bus}>
              <td>{i + 1}</td>
              <td>{x.case_bus}</td>
              <td>{fmt(x.max_a_ph)}</td>
              <td>{fmt(x.v_min_pu, 5)}</td>
              <td>{fmt(x.ratio)}×</td>
              <td>
                <i className="meter">
                  <i style={{ width: x.value + "%" }} />
                </i>
                {fmt(x.value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row">
        <h4>
          Score sensitivity <small> ? {w.join("/")} </small>
        </h4>
        <button className="link" onClick={() => set(presets[0])}>
          Reset to {presets[0].join("/")} Baseline
        </button>
      </div>
      <div className="choices">
        {presets.map((a, i) => (
          <button
            key={i}
            aria-pressed={String(w) === String(a)}
            onClick={() => set(a)}
          >
            {["Baseline", "Current-heavy", "Voltage-heavy", "Equal"][i]}{" "}
            {a.join("/")}
          </button>
        ))}
      </div>
      <div className="grid three">
        {w.map((v, i) => (
          <label key={i}>
            {["Current", "Voltage", "Breadth"][i]} <b>{v}%</b>
            <input
              aria-label={["Current", "Voltage", "Breadth"][i]}
              type="range"
              value={v}
              onChange={(e) => change(i, +e.target.value)}
            />
          </label>
        ))}
      </div>
      <details>
        <summary>
          Exposure score formula · {presets[0].join("/")} locked research
          baseline
        </summary>
        <p>
          w_I × peak_severity + w_V × voltage_deficit + w_B ×
          directional_breadth. Weights sum to 100. {d.formula} Screening{" "}
          {p.screening_a} A/ph, breadth {p.breadth_a} A/ph, warning{" "}
          {p.v_warn_pu} pu, policy {p.v_policy_pu} pu.
        </p>
      </details>
    </article>
  );
}
export function Dossier({ d }: { d: Row }) {
  const p = d.parameters,
    b = d.basis,
    m = b.mitigation,
    [, k, , t] = m,
    g = b.geology,
    s = d.stress,
    e = d.evt,
    last = e.levels.at(-1),
    a = s.worst_deg,
    E = p.benchmark_vkm;
  const [fleet, pick] = useState("Unblocked"),
    [angle, set] = useState(a),
    [dir, select] = useState(a);
  const buses = Array.from(new Set<number>(d.transformer_case_buses)).sort(
      (a, b) => a - b,
    ),
    base = d.polar.filter((r: Row) => r.e_vkm === E),
    peak = base.find(
      (r: Row) => r.fleet === "Unblocked" && r.azimuth_deg === a,
    ),
    card = b.directional.reduce((x: Row, y: Row) =>
      x.max_a_ph >= y.max_a_ph ? x : y,
    ),
    max = Math.ceil(Math.max(...base.map((x: Row) => x.peak_a_ph)) / 40) * 40;
  const stress = s.rows.filter((x: Row) => x.azimuth_deg === dir),
    tiers = stress.filter((x: Row) => x.fleet === "Unblocked"),
    staticT = s.rows.find(
      (x: Row) => x.fleet === "T3" && x.target_vkm === p.extreme_vkm,
    );
  return (
    <>
      <a className="baseline" href="#europe">
        {d.regional.badge}
      </a>
      <div id="exposure" className="grid four kpi">
        <article>
          <small>Peak directional stress</small>
          <strong>
            {fmt(peak.peak_a_ph)} <em>A/ph</em>
          </strong>
          Bus {card.case_bus} · {a}° · {E} V/km unblocked
          <br />
          <b>{fmt(card.ratio)}×</b> directional spread
        </article>
        <article>
          <small>Portfolio accumulation</small>
          <strong>
            {peak.transformers_ge75}/{d.transformer_case_buses.length}{" "}
            <em>HV transformers</em>
          </strong>
          ≥ {p.screening_a} A/ph at {a}° · {E} V/km
          <br />
          <b>{peak.buses_lt092} buses</b> below {p.v_policy_pu} pu
          simultaneously
        </article>
        <article>
          <small>Gannon mitigation delta</small>
          <strong className="good">
            {delta(t.delta_gannon_peak_a_ph)} <em>A/ph · T3</em>
          </strong>
          T3　{delta(t.delta_peak_c)} °C
          <br />
          <span className="bad">
            Naive_K3　{delta(k.delta_gannon_peak_a_ph)} A/ph ·{" "}
            {delta(k.delta_peak_c)} °C
          </span>
        </article>
        <article>
          <small>{last.years}-year |Dst| return level</small>
          <strong>
            {fmt(last.estimate_nt)} <em>nT</em>
          </strong>
          90% CI　{fmt(last.lo_nt)}–{fmt(last.hi_nt)} nT
          <br />
          <mark>
            Extrapolated beyond {e.years} catalog yrs ({e.first_year}–
            {e.last_year})
          </mark>
        </article>
      </div>
      <div className="row section">
        <h2>Directional exposure</h2>
        <div className="choices">
          {Object.keys(d.fleet_case_buses).map((f) => (
            <button key={f} aria-pressed={fleet === f} onClick={() => pick(f)}>
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="grid two">
        <article>
          <div className="row">
            <h3>Transformer current by azimuth</h3>
            <small>
              {E} V/km · {fleet}
            </small>
          </div>
          <a className="baseline" href="#europe">
            {d.regional.badge}
          </a>
          <Rose
            rows={base.filter((x: Row) => x.fleet === fleet)}
            {...{ max, buses, angle, set }}
          />
          <div className="sub">
            Clockwise from north · {360 / p.azimuth_step_deg} directions ·{" "}
            {p.azimuth_step_deg}° spacing · 1-based case buses
          </div>
        </article>
        <Ranking {...{ d, buses, fleet }} />
      </div>
      <section id="mitigation">
        <h2>Mitigation verification</h2>
        <article>
          <table>
            <thead>
              <tr>
                <th>Fleet</th>
                <th>Case buses (1-based)</th>
                <th>Static {E} V/km · A/ph</th>
                <th>Gannon · A/ph</th>
                <th>Δ A/ph</th>
                <th>Thermal Δ °C</th>
              </tr>
            </thead>
            <tbody>
              {m.map((x: Row) => (
                <tr key={x.fleet}>
                  <td>{x.fleet}</td>
                  <td>{d.fleet_case_buses[x.fleet].join(" / ") || "—"}</td>
                  <td>{fmt(x.static_peak_a_ph)}</td>
                  <td>{fmt(x.gannon_peak_a_ph)}</td>
                  <td>{delta(x.delta_gannon_peak_a_ph)}</td>
                  <td>
                    {x.delta_peak_c == null
                      ? "Unavailable — not in locked sweep"
                      : delta(x.delta_peak_c)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">
            <b>Modeling-boundary note　</b>Static T3 blocks all {buses.length}{" "}
            HV neutrals ({buses.join(", ")}) in the synthetic{" "}
            {d.transformer_case_buses.length}-transformer case24_ieee_rts.
            Removing every modeled transformer GIC path yields ≈{" "}
            {fmt(staticT.peak_a_ph)} A/ph and V_min {fmt(staticT.v_min_pu, 5)}{" "}
            pu through {p.extreme_vkm} V/km. This modeling artifact cannot
            establish physical invulnerability. In closed-loop Gannon, T3
            reached {fmt(t.gannon_peak_a_ph)} A/ph while disarmed. The Mondrian
            upper forecast was below {t.trigger_vkm} V/km.
          </p>
        </article>
      </section>
      <div className="grid two tail">
        <article>
          <h3>Catalog extremes · |Dst|</h3>
          <p>
            {e.events} eligible storms · {e.exceedances} strictly above{" "}
            {e.threshold_nt} nT · {e.first_year}–{e.last_year}
            <br />
            Peaks over threshold · GPD ξ {fmt(e.shape, 5)} · σ{" "}
            {fmt(e.scale_nt, 5)} nT
          </p>
          <table>
            <thead>
              <tr>
                <th>Years</th>
                <th>nT</th>
                <th>90% bootstrap CI</th>
                <th>Range</th>
              </tr>
            </thead>
            <tbody>
              {e.levels.map((x: Row) => (
                <tr key={x.years}>
                  <td>{x.years}</td>
                  <td>{fmt(x.estimate_nt)}</td>
                  <td>
                    {fmt(x.lo_nt)}–{fmt(x.hi_nt)}
                  </td>
                  <td>
                    <svg
                      width="118"
                      height="14"
                      viewBox={"0 0 " + (last.hi_nt + 20) + " 100"}
                    >
                      <path
                        stroke="#2563eb"
                        strokeWidth="18"
                        d={"M" + x.lo_nt + " 50H" + x.hi_nt}
                      />
                      <circle
                        cx={x.estimate_nt}
                        cy="50"
                        r="35"
                        fill="#1b365d"
                      />
                    </svg>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">
            {last.years}-yr estimate extrapolates beyond {e.years} calendar
            years of data. Catalog return-period CIs are statistically distinct
            from {d.provenance.forecast.split(" ")[1]} operational conformal
            intervals.
          </p>
        </article>
        <article>
          <div className="row">
            <h3>Physical stress matrix</h3>
            <select
              aria-label="Scenario azimuth"
              value={dir}
              onChange={(ev) => select(+ev.target.value)}
            >
              {[...new Set<number>(s.rows.map((r: Row) => r.azimuth_deg))].map(
                (n) => (
                  <option key={n} value={n}>
                    {n}° {n === a ? "Worst-case" : n ? "E" : "N"}
                  </option>
                ),
              )}
            </select>
          </div>
          <p>Minimum voltage (pu) · static fleets · field in V/km</p>
          <table>
            <thead>
              <tr>
                <th>Tier</th>
                {m.map((x: Row) => (
                  <th key={x.fleet}>{x.fleet}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tiers.map((x: Row, i: number) => (
                <tr key={i}>
                  <td>
                    {["Gannon", "NERC", "Quebec-class", "Carrington-class"][i]}{" "}
                    {fmt(x.target_vkm, i ? 2 : 4)}
                  </td>
                  {stress
                    .filter((y: Row) => y.target_vkm === x.target_vkm)
                    .map((y: Row) => (
                      <td key={y.fleet}>
                        {y.v_min_pu == null ? (
                          <mark>NR Non-Converged</mark>
                        ) : (
                          fmt(y.v_min_pu, 5)
                        )}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Numerical Newton–Raphson solver failure does not establish a
            physical failure. Pandapower has no CPF module. Quebec and
            Carrington tiers are illustrative scalings.
          </p>
        </article>
      </div>
      <Regional r={d.regional} />
      <h2>Parametric basis risk</h2>
      <div className="grid three">
        <article>
          <h3>Direction</h3>
          <p>
            Bus {card.case_bus} spans {fmt(card.ratio)}× at {E} V/km. At{" "}
            {b.gannon.utc.slice(11, 16)}Z under identical |E|,{" "}
            {buses
              .map(
                (i) =>
                  "bus " +
                  i +
                  " reached " +
                  fmt(b.gannon.case_bus_a_ph[i]) +
                  " A/ph",
              )
              .join(", ")}
            .
          </p>
        </article>
        <article>
          <h3>Current redistribution</h3>
          <p>
            With identical external |E(t)|,{" "}
            {[k, t]
              .map(
                (x) =>
                  x.fleet +
                  " changed the peak by " +
                  delta(x.delta_gannon_peak_a_ph) +
                  " A/ph (" +
                  delta(x.delta_peak_c) +
                  " °C)",
              )
              .join(" while ")}
            .
          </p>
        </article>
        <article>
          <h3>Subsurface geology</h3>
          <p>
            Uniform 1e-4 S/m gives {g.uniform_vkm} V/km versus {g.quebec_vkm}{" "}
            V/km for converged {g.taps}-tap Quebec 1D, with an unblocked peak of{" "}
            {fmt(g.quebec_full.do_nothing_peak_ieff)} A/ph.
          </p>
        </article>
      </div>
      <Europe d={d} />
      <article className="row downloads">
        Oasis LMF-inspired illustrative schema{" "}
        {["exposure", "hazard_footprint"].map((f) => (
          <a key={f} download href={"/data/exports/oasis_style_" + f + ".csv"}>
            ↓　{f.replace("_", " ")} CSV
          </a>
        ))}
        <button onClick={() => window.print()}>Export PDF Dossier</button>
      </article>
    </>
  );
}
